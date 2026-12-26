import { NextResponse } from "next/server";
import { queryMany, run } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { checkBudgetWarning } from "@/lib/guardrails";
import { generateId, haversineDistance, estimateDeliveryEta } from "@/lib/utils";

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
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

    return NextResponse.json({
      confirmation_id: confirmationId,
      items,
      total,
      delivery_eta: deliveryEta,
      budget_warning: budgetWarning.needsConfirmation
        ? budgetWarning.message
        : null,
    });
  } catch (error) {
    console.error("Order preview error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
