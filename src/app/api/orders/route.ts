import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { generateId } from "@/lib/utils";

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const orders = db
    .prepare(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const parsed = orders.map((o) => ({
    ...o,
    items: o.items ? JSON.parse(o.items as string) : [],
  }));

  return NextResponse.json({ orders: parsed });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { confirmation_id } = body;

    if (!confirmation_id) {
      return NextResponse.json(
        { error: "confirmation_id is required" },
        { status: 400 },
      );
    }

    const db = getDb();

    const confirmation = db
      .prepare("SELECT * FROM order_confirmations WHERE id = ?")
      .get(confirmation_id) as Record<string, unknown> | undefined;

    if (!confirmation) {
      return NextResponse.json(
        { error: "Confirmation not found" },
        { status: 404 },
      );
    }

    if (confirmation.user_id !== user.id) {
      return NextResponse.json(
        { error: "Confirmation does not belong to this user" },
        { status: 403 },
      );
    }

    if (confirmation.used) {
      return NextResponse.json(
        { error: "Confirmation already used" },
        { status: 400 },
      );
    }

    if (new Date(confirmation.expires_at as string) < new Date()) {
      return NextResponse.json(
        { error: "Confirmation has expired" },
        { status: 400 },
      );
    }

    const orderId = generateId();
    const items = JSON.parse(confirmation.cart_snapshot as string);

    const placeOrder = db.transaction(() => {
      db.prepare(
        `INSERT INTO orders (id, user_id, confirmation_id, total, items, delivery_address)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(
        orderId,
        user.id,
        confirmation_id,
        confirmation.total,
        confirmation.cart_snapshot,
        user.address,
      );

      db.prepare(
        "UPDATE order_confirmations SET used = 1 WHERE id = ?",
      ).run(confirmation_id);

      for (const item of items) {
        db.prepare(
          `INSERT INTO order_history (id, user_id, dish_id, restaurant_id)
           VALUES (?, ?, ?, (SELECT restaurant_id FROM dishes WHERE id = ?))`,
        ).run(generateId(), user.id, item.dish_id, item.dish_id);
      }

      db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
    });

    placeOrder();

    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as Record<string, unknown>;

    return NextResponse.json(
      {
        order: {
          ...order,
          items: order.items ? JSON.parse(order.items as string) : [],
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Order placement error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
