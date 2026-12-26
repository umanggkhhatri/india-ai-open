import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const STATUS_PROGRESSION: Record<string, string> = {
  PLACED: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { order_id } = body;

    if (!order_id) {
      return NextResponse.json(
        { error: "order_id is required" },
        { status: 400 },
      );
    }

    const db = getDb();

    const order = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(order_id) as Record<string, unknown> | undefined;

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const nextStatus = STATUS_PROGRESSION[order.status as string];
    if (!nextStatus) {
      return NextResponse.json(
        { error: `Cannot advance order with status: ${order.status}` },
        { status: 400 },
      );
    }

    db.prepare(
      "UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(nextStatus, order_id);

    return NextResponse.json({
      order_id,
      previous_status: order.status,
      status: nextStatus,
    });
  } catch (error) {
    console.error("Simulate error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
