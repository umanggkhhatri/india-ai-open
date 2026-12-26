import { NextResponse } from "next/server";
import { queryOne, queryMany, run } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { validateAddToCart } from "@/lib/guardrails";
import { generateId } from "@/lib/utils";

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await queryMany<Record<string, unknown>>(
    `SELECT ci.id, ci.dish_id, ci.quantity, d.name AS dish_name, d.price, d.veg_type,
            d.restaurant_id, d.allergens, d.jain_friendly, r.name AS restaurant_name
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

    const dish = await queryOne<Record<string, unknown>>(
      "SELECT * FROM dishes WHERE id = ?",
      [dish_id],
    );
    if (!dish) {
      return NextResponse.json({ error: "Dish not found" }, { status: 404 });
    }

    const restaurant = await queryOne<Record<string, unknown>>(
      "SELECT * FROM restaurants WHERE id = ?",
      [dish.restaurant_id as string],
    );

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
      spice_level: Number(dish.spice_level),
      allergens: dish.allergens ? JSON.parse(dish.allergens as string) : [],
      price: Number(dish.price),
      prep_minutes: Number(dish.prep_minutes),
      rating: Number(dish.rating),
    };

    const validation = validateAddToCart(user, dishForValidation);
    if (!validation.allowed) {
      return NextResponse.json(
        { error: validation.reason },
        { status: 403 },
      );
    }

    const existing = await queryOne<Record<string, unknown>>(
      "SELECT * FROM cart_items WHERE user_id = ? AND dish_id = ?",
      [user.id, dish_id],
    );

    if (existing) {
      await run(
        "UPDATE cart_items SET quantity = quantity + ? WHERE id = ?",
        [quantity, existing.id as string],
      );
    } else {
      await run(
        "INSERT INTO cart_items (id, user_id, dish_id, quantity) VALUES (?, ?, ?, ?)",
        [generateId(), user.id, dish_id, quantity],
      );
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

  try {
    const text = await request.text();
    const body = text ? JSON.parse(text) : null;

    if (body?.dish_id) {
      await run(
        "DELETE FROM cart_items WHERE user_id = ? AND dish_id = ?",
        [user.id, body.dish_id],
      );
    } else {
      await run("DELETE FROM cart_items WHERE user_id = ?", [user.id]);
    }

    return NextResponse.json({ success: true });
  } catch {
    await run("DELETE FROM cart_items WHERE user_id = ?", [user.id]);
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

    if (quantity <= 0) {
      await run(
        "DELETE FROM cart_items WHERE user_id = ? AND dish_id = ?",
        [user.id, dish_id],
      );
    } else {
      const existing = await queryOne<{ id: string }>(
        "SELECT id FROM cart_items WHERE user_id = ? AND dish_id = ?",
        [user.id, dish_id],
      );

      if (!existing) {
        return NextResponse.json(
          { error: "Item not in cart" },
          { status: 404 },
        );
      }

      await run(
        "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND dish_id = ?",
        [quantity, user.id, dish_id],
      );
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
