import { NextResponse } from "next/server";
import { queryOne, queryMany } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { checkDietCompatibility, checkAllergens } from "@/lib/guardrails";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await ensureSeeded();

    const { id: restaurantId } = await params;
    const user = await getUserFromRequest(request);
    const { searchParams } = new URL(request.url);

    const vegType = searchParams.get("veg_type");
    const maxPrice = searchParams.get("max_price");
    const minRating = searchParams.get("min_rating");
    const jainFriendly = searchParams.get("jain_friendly");
    const maxSpice = searchParams.get("max_spice");

    const restaurant = await queryOne<Record<string, unknown>>(
      "SELECT * FROM restaurants WHERE id = ?",
      [restaurantId],
    );
    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 },
      );
    }

    const conditions: string[] = ["restaurant_id = ?"];
    const queryParams: (string | number)[] = [restaurantId];

    if (vegType) {
      conditions.push("veg_type = ?");
      queryParams.push(vegType);
    }

    if (maxPrice) {
      conditions.push("price <= ?");
      queryParams.push(Number(maxPrice));
    }

    if (minRating) {
      conditions.push("rating >= ?");
      queryParams.push(Number(minRating));
    }

    if (jainFriendly === "true") {
      conditions.push("jain_friendly = 1");
    }

    if (maxSpice) {
      conditions.push("spice_level <= ?");
      queryParams.push(Number(maxSpice));
    }

    const query = `SELECT * FROM dishes WHERE ${conditions.join(" AND ")} ORDER BY rating DESC`;
    const rows = await queryMany<Record<string, unknown>>(query, queryParams);

    const dishes = rows.map((dish) => {
      const allergens = dish.allergens
        ? JSON.parse(dish.allergens as string)
        : [];

      const result: Record<string, unknown> = {
        ...dish,
        allergens,
        jain_friendly: Boolean(dish.jain_friendly),
      };

      if (user) {
        const dietCheck = checkDietCompatibility(
          user.diet,
          dish.veg_type as string,
          Boolean(dish.jain_friendly),
        );
        const allergenCheck = checkAllergens(user.allergens, allergens);
        result.diet_compatible = dietCheck.allowed;
        result.diet_reason = dietCheck.reason ?? null;
        result.allergen_safe = allergenCheck.safe;
        result.allergen_conflicts = allergenCheck.conflicts;
      }

      return result;
    });

    return NextResponse.json({ dishes });
  } catch (error) {
    console.error("Menu error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
