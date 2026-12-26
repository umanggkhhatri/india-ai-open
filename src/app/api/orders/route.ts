import { NextResponse } from "next/server";
import { queryOne, queryMany, batchRun } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { generateId } from "@/lib/utils";

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await queryMany<Record<string, unknown>>(
    "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
    [user.id],
  );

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

    const confirmation = await queryOne<Record<string, unknown>>(
      "SELECT * FROM order_confirmations WHERE id = ?",
      [confirmation_id],
    );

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
    const items = JSON.parse(confirmation.cart_snapshot as string) as Array<{ dish_id: string }>;

    const historyStmts = items.map((item) => ({
      sql: `INSERT INTO order_history (id, user_id, dish_id, restaurant_id)
            VALUES (?, ?, ?, (SELECT restaurant_id FROM dishes WHERE id = ?))`,
      args: [generateId(), user.id, item.dish_id, item.dish_id] as (string | number | null)[],
    }));

    await batchRun([
      {
        sql: `INSERT INTO orders (id, user_id, confirmation_id, total, items, delivery_address)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          user.id,
          confirmation_id,
          confirmation.total as number,
          confirmation.cart_snapshot as string,
          user.address,
        ],
      },
      {
        sql: "UPDATE order_confirmations SET used = 1 WHERE id = ?",
        args: [confirmation_id],
      },
      ...historyStmts,
      {
        sql: "DELETE FROM cart_items WHERE user_id = ?",
        args: [user.id],
      },
    ]);

    const order = await queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [orderId],
    );

    return NextResponse.json(
      {
        order: {
          ...order,
          items: order?.items ? JSON.parse(order.items as string) : [],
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
