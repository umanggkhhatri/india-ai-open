import { NextResponse } from "next/server";
import { queryOne, run } from "@/lib/db";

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

    const order = await queryOne<Record<string, unknown>>(
      "SELECT * FROM orders WHERE id = ?",
      [order_id],
    );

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

    await run(
      "UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [nextStatus, order_id],
    );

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
