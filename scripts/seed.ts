import "dotenv/config";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { db, pool } from "../src/db";
import { dishes, restaurants } from "../src/db/schema";

const RestaurantRow = z.object({
  id: z.string().regex(/^R\d{3}$/),
  name: z.string(),
  city: z.string(),
  cuisine: z.string(),
  description: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().min(0).max(5),
  open_hours: z.string(),
  is_open: z.boolean(),
  price_band: z.number().int().min(1).max(4),
});

const DishRow = z.object({
  id: z.string().regex(/^D\d{4}$/),
  restaurant_id: z.string(),
  name: z.string(),
  veg_type: z.enum(["veg", "egg", "nonveg"]),
  jain_friendly: z.boolean(),
  spice_level: z.number().int().min(0).max(5),
  allergens: z.array(z.string()),
  price: z.number().int().positive(),
  prep_minutes: z.number().int().positive(),
  rating: z.number().min(0).max(5),
});

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

async function main() {
  const restaurantRows = z.array(RestaurantRow).parse(readJson("data/restaurants.json"));
  const dishRows = z.array(DishRow).parse(readJson("data/dishes.json"));

  await db.transaction(async (tx) => {
    await tx
      .insert(restaurants)
      .values(
        restaurantRows.map((r) => ({
          id: r.id,
          name: r.name,
          city: r.city,
          cuisine: r.cuisine,
          description: r.description,
          lat: r.lat,
          lng: r.lng,
          rating: r.rating,
          openHours: r.open_hours,
          isOpen: r.is_open,
          priceBand: r.price_band,
        })),
      )
      .onConflictDoNothing();

    for (let i = 0; i < dishRows.length; i += 500) {
      await tx
        .insert(dishes)
        .values(
          dishRows.slice(i, i + 500).map((d) => ({
            id: d.id,
            restaurantId: d.restaurant_id,
            name: d.name,
            vegType: d.veg_type,
            jainFriendly: d.jain_friendly,
            spiceLevel: d.spice_level,
            allergens: d.allergens,
            price: d.price,
            prepMinutes: d.prep_minutes,
            rating: d.rating,
          })),
        )
        .onConflictDoNothing();
    }
  });

  console.log("Restaurants:", await db.$count(restaurants));
  console.log("Dishes:", await db.$count(dishes));
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());