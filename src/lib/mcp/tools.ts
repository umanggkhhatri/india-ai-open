import { queryOne, queryMany, run, batchRun } from "@/lib/db";
import { validateAddToCart, sanitizeRestaurantData, checkBudgetWarning } from "@/lib/guardrails";
import { generateId, haversineDistance, estimateDeliveryEta } from "@/lib/utils";
import type { User } from "@/lib/auth";

// ─── Search Restaurants ────────────────────────────────────────────────────────

export async function searchRestaurants(
  user: User,
  args: {
    city?: string;
    cuisine?: string;
    veg_only?: boolean;
    min_rating?: number;
    price_band?: number;
    search?: string;
  },
) {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  const city = args.city ?? user.city;
  if (city) {
    conditions.push("r.city = ?");
    params.push(city);
  }
  if (args.cuisine) {
    conditions.push("r.cuisine = ?");
    params.push(args.cuisine);
  }
  if (args.price_band) {
    conditions.push("r.price_band = ?");
    params.push(args.price_band);
  }
  if (args.min_rating) {
    conditions.push("r.rating >= ?");
    params.push(args.min_rating);
  }
  if (args.search) {
    conditions.push("(r.name LIKE ? OR r.cuisine LIKE ?)");
    params.push(`%${args.search}%`, `%${args.search}%`);
  }

  let query = "SELECT DISTINCT r.* FROM restaurants r";
  if (args.veg_only) {
    query += " INNER JOIN dishes d ON d.restaurant_id = r.id AND d.veg_type = 'veg'";
  }
  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(" AND ")}`;
  }
  query += " ORDER BY r.rating DESC LIMIT 20";

  const rows = await queryMany<Record<string, unknown>>(query, params);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    city: r.city,
    cuisine: r.cuisine,
    rating: r.rating,
    price_band: r.price_band,
    is_open: Boolean(r.is_open),
    description: r.description ? sanitizeRestaurantData(r.description as string) : null,
  }));
}

// ─── Get Menu ──────────────────────────────────────────────────────────────────

export async function getMenu(
  user: User,
  args: {
    restaurant_id: string;
    veg_only?: boolean;
    max_price?: number;
    min_rating?: number;
    jain_only?: boolean;
    max_spice?: number;
    exclude_allergens?: string[];
  },
) {
  const restaurant = await queryOne<Record<string, unknown>>(
    "SELECT * FROM restaurants WHERE id = ?",
    [args.restaurant_id],
  );

  if (!restaurant) {
    return { error: "Restaurant not found" };
  }

  const conditions: string[] = ["restaurant_id = ?"];
  const params: (string | number)[] = [args.restaurant_id];

  if (args.veg_only) {
    conditions.push("veg_type = 'veg'");
  }
  if (args.max_price) {
    conditions.push("price <= ?");
    params.push(args.max_price);
  }
  if (args.min_rating) {
    conditions.push("rating >= ?");
    params.push(args.min_rating);
  }
  if (args.jain_only) {
    conditions.push("jain_friendly = 1");
  }
  if (args.max_spice) {
    conditions.push("spice_level <= ?");
    params.push(args.max_spice);
  }

  const query = `SELECT * FROM dishes WHERE ${conditions.join(" AND ")} ORDER BY rating DESC`;
  const rows = await queryMany<Record<string, unknown>>(query, params);

  let dishes = rows.map((d) => {
    const allergens = d.allergens ? JSON.parse(d.allergens as string) : [];
    return {
      id: d.id,
      name: d.name,
      veg_type: d.veg_type,
      jain_friendly: Boolean(d.jain_friendly),
      spice_level: d.spice_level,
      allergens,
      price: d.price,
      prep_minutes: d.prep_minutes,
      rating: d.rating,
    };
  });

  if (args.exclude_allergens && args.exclude_allergens.length > 0) {
    const excluded = new Set(args.exclude_allergens.map((a) => a.toLowerCase()));
    dishes = dishes.filter(
      (d) => !d.allergens.some((a: string) => excluded.has(a.toLowerCase())),
    );
  }

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      is_open: Boolean(restaurant.is_open),
    },
    dishes,
  };
}

// ─── Add to Cart ───────────────────────────────────────────────────────────────

export async function addToCart(
  user: User,
  args: { dish_id: string; quantity?: number },
) {
  const quantity = args.quantity ?? 1;

  const dish = await queryOne<Record<string, unknown>>(
    "SELECT * FROM dishes WHERE id = ?",
    [args.dish_id],
  );

  if (!dish) {
    return { success: false, error: "Dish not found" };
  }

  const restaurant = await queryOne<Record<string, unknown>>(
    "SELECT * FROM restaurants WHERE id = ?",
    [dish.restaurant_id as string],
  );

  if (!restaurant || !restaurant.is_open) {
    return { success: false, error: "Restaurant is currently closed" };
  }

  const dishForValidation = {
    id: dish.id as string,
    restaurant_id: dish.restaurant_id as string,
    name: dish.name as string,
    veg_type: dish.veg_type as "veg" | "nonveg" | "egg",
    jain_friendly: Boolean(dish.jain_friendly),
    spice_level: dish.spice_level as number,
    allergens: dish.allergens ? JSON.parse(dish.allergens as string) : [],
    price: dish.price as number,
    prep_minutes: dish.prep_minutes as number,
    rating: dish.rating as number,
  };

  const validation = validateAddToCart(user, dishForValidation);
  if (!validation.allowed) {
    return { success: false, error: validation.reason };
  }

  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM cart_items WHERE user_id = ? AND dish_id = ?",
    [user.id, args.dish_id],
  );

  if (existing) {
    await run("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?", [
      quantity,
      existing.id as string,
    ]);
  } else {
    await run(
      "INSERT INTO cart_items (id, user_id, dish_id, quantity) VALUES (?, ?, ?, ?)",
      [generateId(), user.id, args.dish_id, quantity],
    );
  }

  return {
    success: true,
    dish_name: dish.name,
    quantity,
    unit_price: dish.price,
  };
}

// ─── View Cart ─────────────────────────────────────────────────────────────────

export async function viewCart(user: User, _args: Record<string, never>) {
  const items = await queryMany<Record<string, unknown>>(
    `SELECT ci.id, ci.dish_id, ci.quantity, d.name, d.price, d.veg_type,
            d.restaurant_id, r.name AS restaurant_name
     FROM cart_items ci
     JOIN dishes d ON d.id = ci.dish_id
     JOIN restaurants r ON r.id = d.restaurant_id
     WHERE ci.user_id = ?`,
    [user.id],
  );

  let total = 0;
  const cartItems = items.map((item) => {
    const subtotal = Number(item.price) * Number(item.quantity);
    total += subtotal;
    return {
      dish_id: item.dish_id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      subtotal,
      restaurant_name: item.restaurant_name,
      veg_type: item.veg_type,
    };
  });

  return { items: cartItems, total, item_count: cartItems.length };
}

// ─── Preview Order ─────────────────────────────────────────────────────────────

export async function previewOrder(user: User, _args: Record<string, never>) {
  const cartItems = await queryMany<Record<string, unknown>>(
    `SELECT ci.dish_id, ci.quantity, d.name, d.price, d.prep_minutes,
            d.restaurant_id, r.lat AS r_lat, r.lng AS r_lng
     FROM cart_items ci
     JOIN dishes d ON d.id = ci.dish_id
     JOIN restaurants r ON r.id = d.restaurant_id
     WHERE ci.user_id = ?`,
    [user.id],
  );

  if (cartItems.length === 0) {
    return { error: "Cart is empty" };
  }

  let total = 0;
  let maxPrep = 0;
  let maxDistance = 0;

  const items = cartItems.map((item) => {
    const subtotal = Number(item.price) * Number(item.quantity);
    total += subtotal;

    const prep = Number(item.prep_minutes);
    if (prep > maxPrep) maxPrep = prep;

    const dist = haversineDistance(
      user.lat,
      user.lng,
      Number(item.r_lat),
      Number(item.r_lng),
    );
    if (dist > maxDistance) maxDistance = dist;

    return {
      dish_id: item.dish_id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      subtotal,
    };
  });

  const deliveryEta = estimateDeliveryEta(maxPrep, maxDistance);
  const budgetWarning = checkBudgetWarning(total, user.default_budget);

  const confirmationId = generateId();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  await run(
    `INSERT INTO order_confirmations (id, user_id, cart_snapshot, total, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [confirmationId, user.id, JSON.stringify(items), total, expiresAt],
  );

  return {
    confirmation_id: confirmationId,
    items,
    total,
    delivery_eta_minutes: deliveryEta,
    delivery_address: user.address,
    budget_warning: budgetWarning.needsConfirmation ? budgetWarning.message : null,
  };
}

// ─── Place Order ───────────────────────────────────────────────────────────────

export async function placeOrder(
  user: User,
  args: { confirmation_id: string },
) {
  const confirmation = await queryOne<Record<string, unknown>>(
    "SELECT * FROM order_confirmations WHERE id = ?",
    [args.confirmation_id],
  );

  if (!confirmation) {
    return { success: false, error: "Confirmation not found. Call preview_order first." };
  }
  if (confirmation.user_id !== user.id) {
    return { success: false, error: "Confirmation does not belong to this user" };
  }
  if (confirmation.used) {
    return { success: false, error: "Confirmation already used" };
  }
  if (new Date(confirmation.expires_at as string) < new Date()) {
    return { success: false, error: "Confirmation has expired. Please preview again." };
  }

  const orderId = generateId();
  const items = JSON.parse(confirmation.cart_snapshot as string);

  await batchRun([
    {
      sql: `INSERT INTO orders (id, user_id, confirmation_id, total, items, delivery_address)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        orderId,
        user.id,
        args.confirmation_id,
        confirmation.total as number,
        confirmation.cart_snapshot as string,
        user.address,
      ],
    },
    {
      sql: "UPDATE order_confirmations SET used = 1 WHERE id = ?",
      args: [args.confirmation_id],
    },
    ...items.map((item: { dish_id: string }) => ({
      sql: `INSERT INTO order_history (id, user_id, dish_id, restaurant_id)
            VALUES (?, ?, ?, (SELECT restaurant_id FROM dishes WHERE id = ?))`,
      args: [generateId(), user.id, item.dish_id, item.dish_id],
    })),
    {
      sql: "DELETE FROM cart_items WHERE user_id = ?",
      args: [user.id],
    },
  ]);

  return {
    success: true,
    order_id: orderId,
    total: confirmation.total,
    items,
    delivery_address: user.address,
    status: "PLACED",
  };
}

// ─── Track Order ───────────────────────────────────────────────────────────────

export async function trackOrder(
  user: User,
  args: { order_id: string },
) {
  const order = await queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ? AND user_id = ?",
    [args.order_id, user.id],
  );

  if (!order) {
    return { error: "Order not found" };
  }

  return {
    order_id: order.id,
    status: order.status,
    total: order.total,
    items: order.items ? JSON.parse(order.items as string) : [],
    delivery_address: order.delivery_address,
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

// ─── Cancel Order ──────────────────────────────────────────────────────────────

export async function cancelOrder(
  user: User,
  args: { order_id: string },
) {
  const order = await queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ? AND user_id = ?",
    [args.order_id, user.id],
  );

  if (!order) {
    return { success: false, error: "Order not found" };
  }

  const cancellable = ["PLACED", "ACCEPTED"];
  if (!cancellable.includes(order.status as string)) {
    return {
      success: false,
      error: `Cannot cancel order in "${order.status}" status. Only PLACED or ACCEPTED orders can be cancelled.`,
    };
  }

  await run(
    "UPDATE orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [args.order_id],
  );

  return { success: true, order_id: args.order_id, status: "CANCELLED" };
}
