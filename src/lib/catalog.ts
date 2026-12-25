import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dishes, profiles, restaurants } from "@/db/schema";
import { blockReason, ShopError, travelMinutes } from "@/lib/rules";

export type Profile = typeof profiles.$inferSelect;
type Dish = typeof dishes.$inferSelect;
type Restaurant = typeof restaurants.$inferSelect;

export const CUISINES = [
  "South Indian",
  "North Indian",
  "Chinese",
  "Biryani",
  "Street Food",
  "Healthy",
  "Desserts",
  "Seafood",
] as const;

export const SearchFilters = z.object({
  query: z
    .string()
    .max(100)
    .optional()
    .describe("Dish or restaurant name, for example 'paneer biryani'"),
  cuisine: z.enum(CUISINES).optional(),
  veg_only: z.boolean().optional(),
  max_price: z.number().positive().optional().describe("Highest price of one dish in rupees"),
  min_spice: z.number().int().min(0).max(5).optional().describe("3 or more is spicy"),
  min_rating: z.number().min(0).max(5).optional().describe("Lowest restaurant rating"),
  max_eta_minutes: z.number().positive().optional().describe("Latest delivery time in minutes"),
});


function showDish(dish: Dish, travel: number) {
  return {
    dish_id: dish.id,
    name: dish.name,
    price: dish.price,
    veg_type: dish.vegType,
    jain_friendly: dish.jainFriendly,
    spice_level: dish.spiceLevel,
    allergens: dish.allergens,
    rating: dish.rating,
    eta_minutes: dish.prepMinutes + travel,
  };
}

function toWords(text: string) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((w) =>
    w.length > 3 ? w.replace(/s$/, "") : w,
  );
}

export async function searchRestaurants(
  profile: Profile,
  filters: z.infer<typeof SearchFilters>,
) {
  const rows = await db
    .select()
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(restaurants.city, profile.city));

  const words = toWords(filters.query ?? "");
  const found = new Map<
    string,
    { restaurant: Restaurant; dishes: ReturnType<typeof showDish>[] }
  >();
  const hidden: Record<string, number> = {};
  const closed = new Set<string>();

  for (const { dishes: dish, restaurants: restaurant } of rows) {
    const text = toWords(`${dish.name} ${restaurant.name} ${restaurant.cuisine}`);
    const shown = showDish(dish, travelMinutes(restaurant, profile));
    const matches =
      words.every((word) => text.includes(word)) &&
      (!filters.cuisine || restaurant.cuisine === filters.cuisine) &&
      (!filters.veg_only || dish.vegType === "veg") &&
      (!filters.max_price || dish.price <= filters.max_price) &&
      (!filters.min_spice || dish.spiceLevel >= filters.min_spice) &&
      (!filters.min_rating || restaurant.rating >= filters.min_rating) &&
      (!filters.max_eta_minutes || shown.eta_minutes <= filters.max_eta_minutes);
    if (!matches) continue;

    if (!restaurant.isOpen) {
      closed.add(restaurant.name);
      continue;
    }

    const reason = blockReason(dish, profile);
    if (reason) {
      hidden[reason] = (hidden[reason] ?? 0) + 1;
      continue;
    }

    const entry = found.get(restaurant.id) ?? { restaurant, dishes: [] };
    entry.dishes.push(shown);
    found.set(restaurant.id, entry);
  }

  const results = [...found.values()]
    .sort((a, b) => b.restaurant.rating - a.restaurant.rating)
    .slice(0, 8)
    .map(({ restaurant, dishes }) => ({
      restaurant_id: restaurant.id,
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      rating: restaurant.rating,
      eta_minutes: Math.min(...dishes.map((d) => d.eta_minutes)),
      matching_dishes: dishes.length,
      top_dishes: dishes.sort((a, b) => b.rating - a.rating).slice(0, 5),
    }));

  return {
    city: profile.city,
    total_restaurants: found.size,
    restaurants: results,
    hidden_for_safety: hidden,
    closed_restaurants: words.length > 0 ? [...closed] : [],
  };
}

export async function getMenu(profile: Profile, restaurantId: string) {
  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId));
  if (!restaurant) throw new ShopError(`Restaurant ${restaurantId} does not exist.`);

  const menu = await db
    .select()
    .from(dishes)
    .where(eq(dishes.restaurantId, restaurantId))
    .orderBy(dishes.id);

  const travel = travelMinutes(restaurant, profile);
  return {
    restaurant_id: restaurant.id,
    name: restaurant.name,
    city: restaurant.city,
    cuisine: restaurant.cuisine,
    rating: restaurant.rating,
    is_open: restaurant.isOpen,
    open_hours: restaurant.openHours,
    dishes: menu.map((dish) => ({
      ...showDish(dish, travel),
      blocked_reason: blockReason(dish, profile),
    })),
  };
}