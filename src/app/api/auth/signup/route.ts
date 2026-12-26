import { NextResponse } from "next/server";
import { queryOne, run } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";
import { generateId } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name, diet, allergens, city, address, lat, lng } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "email, password, and name are required" },
        { status: 400 },
      );
    }

    const existing = await queryOne<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
    if (existing) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 },
      );
    }

    const id = generateId();
    const passwordHash = await hashPassword(password);

    await run(
      `INSERT INTO users (id, email, password_hash, name, diet, allergens, city, address, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        email,
        passwordHash,
        name,
        diet ?? "nonveg",
        JSON.stringify(allergens ?? []),
        city ?? null,
        address ?? null,
        lat ?? null,
        lng ?? null,
      ],
    );

    const token = signToken({ userId: id, email });

    const user = {
      id,
      email,
      name,
      diet: diet ?? "nonveg",
      allergens: allergens ?? [],
      city: city ?? null,
      address: address ?? null,
      lat: lat ?? null,
      lng: lng ?? null,
    };

    return NextResponse.json({ token, user }, { status: 201 });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
