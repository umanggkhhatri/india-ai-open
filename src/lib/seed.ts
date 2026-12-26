import { initDb, seedDatabase } from "./db";

let initialized = false;

export async function ensureSeeded(): Promise<void> {
  if (initialized) return;
  try {
    await initDb();
    await seedDatabase();
    initialized = true;
  } catch (err) {
    console.warn("ensureSeeded:", (err as Error).message);
  }
}
