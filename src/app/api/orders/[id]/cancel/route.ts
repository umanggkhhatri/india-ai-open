import { NextResponse } from "next/server";
import { queryOne, run } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

const CANCELLABLE_STATUSES = new Set(["PLACED", "ACCEPTED"]);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const order = await queryOne<Record<string, unknown>>(
    "SELECT * FROM orders WHERE id = ? AND user_id = ?",
    [id, user.id],
  );

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (!CANCELLABLE_STATUSES.has(order.status as string)) {
    return NextResponse.json(
      { error: `Cannot cancel order with status: ${order.status}` },
      { status: 400 },
    );
  }

  await run(
    "UPDATE orders SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [id],
  );

  return NextResponse.json({ success: true, status: "CANCELLED" });
}
