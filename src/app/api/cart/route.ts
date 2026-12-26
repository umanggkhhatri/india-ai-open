import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { validateAddToCart } from "@/lib/guardrails";
import { generateId } from "@/lib/utils";

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const items = db
    .prepare(
      `SELECT ci.id, ci.dish_id, ci.quantity, d.name AS dish_name, d.price, d.veg_type,
              d.restaurant_id, d.allergens, d.jain_friendly, r.name AS restaurant_name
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
      ...item,
      allergens: item.allergens ? JSON.parse(item.allergens as string) : [],
      jain_friendly: Boolean(item.jain_friendly),
      subtotal,
    };
  });

  return NextResponse.json({ items: cartItems, total });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dish_id, quantity: rawQty } = body;
    const quantity = rawQty ?? 1;

    if (!dish_id) {
      return NextResponse.json(
        { error: "dish_id is required" },
        { status: 400 },
      );
    }

    const db = getDb();

    const dish = db.prepare("SELECT * FROM dishes WHERE id = ?").get(dish_id) as
      | Record<string, unknown>
      | undefined;
    if (!dish) {
      return NextResponse.json({ error: "Dish not found" }, { status: 404 });
    }

    const restaurant = db
      .prepare("SELECT * FROM restaurants WHERE id = ?")
      .get(dish.restaurant_id as string) as Record<string, unknown> | undefined;

    if (!restaurant || !restaurant.is_open) {
      return NextResponse.json(
        { error: "Restaurant is currently closed" },
        { status: 400 },
      );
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
      return NextResponse.json(
        { error: validation.reason },
        { status: 403 },
      );
    }

    const existing = db
      .prepare("SELECT * FROM cart_items WHERE user_id = ? AND dish_id = ?")
      .get(user.id, dish_id) as Record<string, unknown> | undefined;

    if (existing) {
      db.prepare("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?").run(
        quantity,
        existing.id,
      );
    } else {
      db.prepare(
        "INSERT INTO cart_items (id, user_id, dish_id, quantity) VALUES (?, ?, ?, ?)",
      ).run(generateId(), user.id, dish_id, quantity);
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Cart POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();

  try {
    const text = await request.text();
    const body = text ? JSON.parse(text) : null;

    if (body?.dish_id) {
      db.prepare("DELETE FROM cart_items WHERE user_id = ? AND dish_id = ?").run(
        user.id,
        body.dish_id,
      );
    } else {
      db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
    }

    return NextResponse.json({ success: true });
  } catch {
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
    return NextResponse.json({ success: true });
  }
}

export async function PATCH(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dish_id, quantity } = body;

    if (!dish_id || quantity === undefined) {
      return NextResponse.json(
        { error: "dish_id and quantity are required" },
        { status: 400 },
      );
    }

    const db = getDb();

    if (quantity <= 0) {
      db.prepare("DELETE FROM cart_items WHERE user_id = ? AND dish_id = ?").run(
        user.id,
        dish_id,
      );
    } else {
      const existing = db
        .prepare("SELECT id FROM cart_items WHERE user_id = ? AND dish_id = ?")
        .get(user.id, dish_id);

      if (!existing) {
        return NextResponse.json(
          { error: "Item not in cart" },
          { status: 404 },
        );
      }

      db.prepare(
        "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND dish_id = ?",
      ).run(quantity, user.id, dish_id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Cart PATCH error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
