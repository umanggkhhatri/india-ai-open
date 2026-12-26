import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { queryOne } from "./db";

export interface User {
  id: string;
  email: string;
  name: string;
  diet: "veg" | "nonveg" | "jain" | "eggetarian";
  allergens: string[];
  city: string;
  address: string;
  lat: number;
  lng: number;
  default_budget: number;
}

const JWT_SECRET = process.env.JWT_SECRET || "twiggy-dev-secret-change-me";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: { userId: string; email: string }): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  return authHeader.slice(7);
}

export async function getUserFromRequest(request: Request): Promise<User | null> {
  const token = extractBearerToken(request.headers.get("authorization"));
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const row = await queryOne<Omit<User, "allergens"> & { allergens: string }>(
    "SELECT * FROM users WHERE id = ?",
    [payload.userId]
  );
  if (!row) return null;

  return {
    ...row,
    lat: Number(row.lat),
    lng: Number(row.lng),
    default_budget: Number(row.default_budget),
    allergens: row.allergens ? JSON.parse(row.allergens as string) : [],
  };
}
