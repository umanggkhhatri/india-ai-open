import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword, signToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "email and password are required" },
        { status: 400 },
      );
    }

    const db = getDb();
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
      | Record<string, unknown>
      | undefined;

    if (!row) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    const valid = await verifyPassword(password, row.password_hash as string);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    const token = signToken({ userId: row.id as string, email: row.email as string });

    const user = {
      id: row.id,
      email: row.email,
      name: row.name,
      diet: row.diet,
      allergens: row.allergens ? JSON.parse(row.allergens as string) : [],
      city: row.city,
      address: row.address,
      lat: row.lat,
      lng: row.lng,
      default_budget: row.default_budget,
    };

    return NextResponse.json({ token, user });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
