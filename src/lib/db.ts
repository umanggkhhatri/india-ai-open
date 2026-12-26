import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  const dbPath = path.join(process.cwd(), "data", "twiggy.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  createTables(db);
  createIndexes(db);

  return db;
}

function createTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      password_hash TEXT,
      name TEXT,
      diet TEXT CHECK(diet IN ('veg','nonveg','jain','eggetarian')),
      allergens TEXT,
      city TEXT,
      address TEXT,
      lat REAL,
      lng REAL,
      default_budget INTEGER DEFAULT 500,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT,
      city TEXT,
      cuisine TEXT,
      description TEXT,
      lat REAL,
      lng REAL,
      rating REAL,
      open_hours TEXT,
      is_open INTEGER,
      price_band INTEGER
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT REFERENCES restaurants(id),
      name TEXT,
      veg_type TEXT CHECK(veg_type IN ('veg','nonveg','egg')),
      jain_friendly INTEGER,
      spice_level INTEGER,
      allergens TEXT,
      price INTEGER,
      prep_minutes INTEGER,
      rating REAL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id),
      dish_id TEXT REFERENCES dishes(id),
      quantity INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_confirmations (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      cart_snapshot TEXT,
      total INTEGER,
      expires_at TEXT,
      used INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id),
      confirmation_id TEXT,
      status TEXT DEFAULT 'PLACED' CHECK(status IN ('PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED','CANCELLED')),
      total INTEGER,
      items TEXT,
      delivery_address TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_history (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      dish_id TEXT,
      restaurant_id TEXT,
      ordered_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function createIndexes(db: Database.Database) {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_dishes_restaurant_id ON dishes(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_restaurants_city ON restaurants(city);
    CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine);
    CREATE INDEX IF NOT EXISTS idx_dishes_veg_type ON dishes(veg_type);
  `);
}

interface RestaurantRow {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description?: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours?: string;
  is_open: boolean | number;
  price_band: number;
}

interface DishRow {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean | number;
  spice_level: number;
  allergens: string[] | string;
  price: number;
  prep_minutes: number;
  rating: number;
}

export function seedDatabase() {
  const db = getDb();

  const restaurantsPath = path.join(process.cwd(), "data", "restaurants.json");
  const dishesPath = path.join(process.cwd(), "data", "dishes.json");

  if (fs.existsSync(restaurantsPath)) {
    const restaurants: RestaurantRow[] = JSON.parse(
      fs.readFileSync(restaurantsPath, "utf-8")
    );

    const insertRestaurant = db.prepare(`
      INSERT OR IGNORE INTO restaurants (id, name, city, cuisine, description, lat, lng, rating, open_hours, is_open, price_band)
      VALUES (@id, @name, @city, @cuisine, @description, @lat, @lng, @rating, @open_hours, @is_open, @price_band)
    `);

    const insertMany = db.transaction((rows: RestaurantRow[]) => {
      for (const row of rows) {
        insertRestaurant.run({
          id: row.id,
          name: row.name,
          city: row.city,
          cuisine: row.cuisine,
          description: row.description ?? null,
          lat: row.lat,
          lng: row.lng,
          rating: row.rating,
          open_hours: row.open_hours ?? null,
          is_open: row.is_open ? 1 : 0,
          price_band: row.price_band,
        });
      }
    });

    insertMany(restaurants);
  }

  if (fs.existsSync(dishesPath)) {
    const dishes: DishRow[] = JSON.parse(
      fs.readFileSync(dishesPath, "utf-8")
    );

    const insertDish = db.prepare(`
      INSERT OR IGNORE INTO dishes (id, restaurant_id, name, veg_type, jain_friendly, spice_level, allergens, price, prep_minutes, rating)
      VALUES (@id, @restaurant_id, @name, @veg_type, @jain_friendly, @spice_level, @allergens, @price, @prep_minutes, @rating)
    `);

    const insertMany = db.transaction((rows: DishRow[]) => {
      for (const row of rows) {
        insertDish.run({
          id: row.id,
          restaurant_id: row.restaurant_id,
          name: row.name,
          veg_type: row.veg_type,
          jain_friendly: row.jain_friendly ? 1 : 0,
          spice_level: row.spice_level,
          allergens: Array.isArray(row.allergens)
            ? JSON.stringify(row.allergens)
            : row.allergens,
          price: row.price,
          prep_minutes: row.prep_minutes,
          rating: row.rating,
        });
      }
    });

    insertMany(dishes);
  }
}
