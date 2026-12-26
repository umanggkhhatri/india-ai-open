import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { sanitizeRestaurantData } from "@/lib/guardrails";
import { ensureSeeded } from "@/lib/seed";

export async function GET(request: Request) {
  try {
    ensureSeeded();

    const user = await getUserFromRequest(request);
    const { searchParams } = new URL(request.url);

    const city = searchParams.get("city") ?? user?.city ?? null;
    const cuisine = searchParams.get("cuisine");
    const veg = searchParams.get("veg");
    const priceBand = searchParams.get("price_band");
    const minRating = searchParams.get("min_rating");
    const search = searchParams.get("search");

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (city) {
      conditions.push("r.city = ?");
      params.push(city);
    }

    if (cuisine) {
      conditions.push("r.cuisine = ?");
      params.push(cuisine);
    }

    if (priceBand) {
      conditions.push("r.price_band = ?");
      params.push(Number(priceBand));
    }

    if (minRating) {
      conditions.push("r.rating >= ?");
      params.push(Number(minRating));
    }

    if (search) {
      conditions.push("r.name LIKE ?");
      params.push(`%${search}%`);
    }

    let query = "SELECT DISTINCT r.* FROM restaurants r";

    if (veg === "true") {
      query += " INNER JOIN dishes d ON d.restaurant_id = r.id AND d.veg_type = 'veg'";
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY r.rating DESC";

    const db = getDb();
    const restaurants = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

    const sanitized = restaurants.map((r) => ({
      ...r,
      is_open: Boolean(r.is_open),
      description: r.description ? sanitizeRestaurantData(r.description as string) : null,
    }));

    return NextResponse.json({ restaurants: sanitized });
  } catch (error) {
    console.error("Restaurants error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
