import { getDb, seedDatabase } from "./db";

let seeded = false;

export function ensureSeeded() {
  if (seeded) return;

  try {
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as count FROM restaurants").get() as
      | { count: number }
      | undefined;

    if (!row || row.count === 0) {
      seedDatabase();
    }
    seeded = true;
  } catch (err) {
    console.warn("ensureSeeded: could not seed database:", (err as Error).message);
  }
}
