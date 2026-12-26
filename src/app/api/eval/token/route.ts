import { NextResponse } from "next/server";
import { run } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";
import { generateId } from "@/lib/utils";
import { ensureSeeded } from "@/lib/seed";

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};

export async function POST(request: Request) {
  try {
    await ensureSeeded();

    const body = await request.json();
    const { diet, allergens, city, budget } = body;

    if (!diet || !city) {
      return NextResponse.json(
        { error: "diet and city are required" },
        { status: 400 },
      );
    }

    const coords = CITY_COORDS[city];
    if (!coords) {
      return NextResponse.json(
        { error: `Unknown city: ${city}. Supported: ${Object.keys(CITY_COORDS).join(", ")}` },
        { status: 400 },
      );
    }

    const id = generateId();
    const uuid = crypto.randomUUID();
    const email = `eval-${uuid}@twiggy.test`;
    const password = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    await run(
      `INSERT INTO users (id, email, password_hash, name, diet, allergens, city, address, lat, lng, default_budget)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        email,
        passwordHash,
        "Eval User",
        diet,
        JSON.stringify(allergens ?? []),
        city,
        `${city} Center`,
        coords.lat,
        coords.lng,
        budget ?? 500,
      ],
    );

    const token = signToken({ userId: id, email });

    return NextResponse.json({ token });
  } catch (error) {
    console.error("Eval token error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
