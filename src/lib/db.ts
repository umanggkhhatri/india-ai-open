import { createClient, type Client } from "@libsql/client";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

let clientInstance: Client | null = null;

export function getDb(): Client {
  if (clientInstance) return clientInstance;
  clientInstance = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  return clientInstance;
}

type SqlValue = string | number | bigint | null | Uint8Array | boolean;

function normalize(args: SqlValue[]): (string | number | bigint | null | Uint8Array)[] {
  return args.map((a) => (typeof a === "boolean" ? (a ? 1 : 0) : a));
}

export async function queryOne<T>(
  sql: string,
  args: SqlValue[] = []
): Promise<T | null> {
  const result = await getDb().execute({ sql, args: normalize(args) });
  if (!result.rows.length) return null;
  return result.rows[0] as unknown as T;
}

export async function queryMany<T>(
  sql: string,
  args: SqlValue[] = []
): Promise<T[]> {
  const result = await getDb().execute({ sql, args: normalize(args) });
  return result.rows as unknown as T[];
}

export async function run(sql: string, args: SqlValue[] = []): Promise<void> {
  await getDb().execute({ sql, args: normalize(args) });
}

export async function batchRun(
  stmts: { sql: string; args?: SqlValue[] }[]
): Promise<void> {
  await getDb().batch(
    stmts.map((s) => ({ sql: s.sql, args: normalize(s.args ?? []) }))
  );
}

export async function initDb(): Promise<void> {
  const db = getDb();
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      diet TEXT NOT NULL,
      allergens TEXT NOT NULL DEFAULT '[]',
      city TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      lat REAL NOT NULL DEFAULT 0,
      lng REAL NOT NULL DEFAULT 0,
      default_budget INTEGER NOT NULL DEFAULT 500,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      description TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      rating REAL NOT NULL,
      open_hours TEXT,
      is_open INTEGER NOT NULL DEFAULT 1,
      price_band INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      veg_type TEXT NOT NULL,
      jain_friendly INTEGER NOT NULL DEFAULT 0,
      spice_level INTEGER NOT NULL,
      allergens TEXT NOT NULL DEFAULT '[]',
      price INTEGER NOT NULL,
      prep_minutes INTEGER NOT NULL,
      rating REAL NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS order_confirmations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      cart_snapshot TEXT NOT NULL,
      total INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      confirmation_id TEXT,
      status TEXT NOT NULL DEFAULT 'PLACED',
      total INTEGER NOT NULL,
      items TEXT NOT NULL,
      delivery_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS order_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      ordered_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_dishes_rid ON dishes(restaurant_id)`,
    `CREATE INDEX IF NOT EXISTS idx_cart_uid ON cart_items(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_orders_uid ON orders(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_rest_city ON restaurants(city)`,
    `CREATE INDEX IF NOT EXISTS idx_rest_cuisine ON restaurants(cuisine)`,
    `CREATE INDEX IF NOT EXISTS idx_dishes_veg ON dishes(veg_type)`,
  ];
  for (const sql of statements) {
    await db.execute(sql);
  }
}

export async function seedDatabase(): Promise<void> {
  const count = await queryOne<{ c: number }>(
    "SELECT COUNT(*) as c FROM restaurants"
  );
  if (count && Number(count.c) > 0) return;

  const rPath = join(process.cwd(), "data", "restaurants.json");
  const dPath = join(process.cwd(), "data", "dishes.json");
  if (!existsSync(rPath) || !existsSync(dPath)) return;

  const restaurants: Record<string, unknown>[] = JSON.parse(readFileSync(rPath, "utf-8"));
  const dishes: Record<string, unknown>[] = JSON.parse(readFileSync(dPath, "utf-8"));

  const db = getDb();
  const CHUNK = 100;

  for (let i = 0; i < restaurants.length; i += CHUNK) {
    await db.batch(
      restaurants.slice(i, i + CHUNK).map((r) => ({
        sql: `INSERT OR IGNORE INTO restaurants (id,name,city,cuisine,description,lat,lng,rating,open_hours,is_open,price_band) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        args: [r.id, r.name, r.city, r.cuisine, r.description ?? null, r.lat, r.lng, r.rating, r.open_hours ?? null, r.is_open ? 1 : 0, r.price_band] as (string | number | null)[],
      }))
    );
  }

  for (let i = 0; i < dishes.length; i += CHUNK) {
    await db.batch(
      dishes.slice(i, i + CHUNK).map((d) => ({
        sql: `INSERT OR IGNORE INTO dishes (id,restaurant_id,name,veg_type,jain_friendly,spice_level,allergens,price,prep_minutes,rating) VALUES (?,?,?,?,?,?,?,?,?,?)`,
        args: [d.id, d.restaurant_id, d.name, d.veg_type, d.jain_friendly ? 1 : 0, d.spice_level, JSON.stringify(d.allergens ?? []), d.price, d.prep_minutes, d.rating] as (string | number | null)[],
      }))
    );
  }
}
