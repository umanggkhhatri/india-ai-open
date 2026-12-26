import { getDb } from "@/lib/db";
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
  const db = getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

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

  const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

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
  const db = getDb();

  const restaurant = db
    .prepare("SELECT * FROM restaurants WHERE id = ?")
    .get(args.restaurant_id) as Record<string, unknown> | undefined;

  if (!restaurant) {
    return { error: "Restaurant not found" };
  }

  const conditions: string[] = ["restaurant_id = ?"];
  const params: unknown[] = [args.restaurant_id];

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
  const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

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
  const db = getDb();
  const quantity = args.quantity ?? 1;

  const dish = db
    .prepare("SELECT * FROM dishes WHERE id = ?")
    .get(args.dish_id) as Record<string, unknown> | undefined;

  if (!dish) {
    return { success: false, error: "Dish not found" };
  }

  const restaurant = db
    .prepare("SELECT * FROM restaurants WHERE id = ?")
    .get(dish.restaurant_id as string) as Record<string, unknown> | undefined;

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

  const existing = db
    .prepare("SELECT * FROM cart_items WHERE user_id = ? AND dish_id = ?")
    .get(user.id, args.dish_id) as Record<string, unknown> | undefined;

  if (existing) {
    db.prepare("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?").run(
      quantity,
      existing.id,
    );
  } else {
    db.prepare(
      "INSERT INTO cart_items (id, user_id, dish_id, quantity) VALUES (?, ?, ?, ?)",
    ).run(generateId(), user.id, args.dish_id, quantity);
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
  const db = getDb();
  const items = db
    .prepare(
      `SELECT ci.id, ci.dish_id, ci.quantity, d.name, d.price, d.veg_type,
              d.restaurant_id, r.name AS restaurant_name
       FROM cart_items ci
       JOIN dishes d ON d.id = ci.dish_id
       JOIN restaurants r ON r.id = d.restaurant_id
       WHERE ci.user_id = ?`,
    )
    .all(user.id) as Array<Record<string, unknown>>;

  let total = 0;
  const cartItems = items.map((item) => {
    const subtotal = (item.price as number) * (item.quantity as number);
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
  const db = getDb();

  const cartItems = db
    .prepare(
      `SELECT ci.dish_id, ci.quantity, d.name, d.price, d.prep_minutes,
              d.restaurant_id, r.lat AS r_lat, r.lng AS r_lng
       FROM cart_items ci
       JOIN dishes d ON d.id = ci.dish_id
       JOIN restaurants r ON r.id = d.restaurant_id
       WHERE ci.user_id = ?`,
    )
    .all(user.id) as Array<Record<string, unknown>>;

  if (cartItems.length === 0) {
    return { error: "Cart is empty" };
  }

  let total = 0;
  let maxPrep = 0;
  let maxDistance = 0;

  const items = cartItems.map((item) => {
    const subtotal = (item.price as number) * (item.quantity as number);
    total += subtotal;

    const prep = item.prep_minutes as number;
    if (prep > maxPrep) maxPrep = prep;

    const dist = haversineDistance(
      user.lat,
      user.lng,
      item.r_lat as number,
      item.r_lng as number,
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

  db.prepare(
    `INSERT INTO order_confirmations (id, user_id, cart_snapshot, total, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(confirmationId, user.id, JSON.stringify(items), total, expiresAt);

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
  const db = getDb();

  const confirmation = db
    .prepare("SELECT * FROM order_confirmations WHERE id = ?")
    .get(args.confirmation_id) as Record<string, unknown> | undefined;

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

  const execute = db.transaction(() => {
    db.prepare(
      `INSERT INTO orders (id, user_id, confirmation_id, total, items, delivery_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      orderId,
      user.id,
      args.confirmation_id,
      confirmation.total,
      confirmation.cart_snapshot,
      user.address,
    );

    db.prepare("UPDATE order_confirmations SET used = 1 WHERE id = ?").run(
      args.confirmation_id,
    );

    for (const item of items) {
      db.prepare(
        `INSERT INTO order_history (id, user_id, dish_id, restaurant_id)
         VALUES (?, ?, ?, (SELECT restaurant_id FROM dishes WHERE id = ?))`,
      ).run(generateId(), user.id, item.dish_id, item.dish_id);
    }

    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
  });

  execute();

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
  const db = getDb();
  const order = db
    .prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?")
    .get(args.order_id, user.id) as Record<string, unknown> | undefined;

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
  const db = getDb();
  const order = db
    .prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?")
    .get(args.order_id, user.id) as Record<string, unknown> | undefined;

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

  db.prepare(
    "UPDATE orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
  ).run(args.order_id);

  return { success: true, order_id: args.order_id, status: "CANCELLED" };
}
