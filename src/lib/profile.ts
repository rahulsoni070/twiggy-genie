import { z } from "zod";

export const DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;

export const ALLERGENS = [
  "dairy",
  "gluten",
  "soy",
  "peanut",
  "tree_nut",
  "egg",
  "shellfish",
] as const;

// City centres, used to work out delivery time
export const CITIES = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
} as const;

export type City = keyof typeof CITIES;
export const CITY_NAMES = Object.keys(CITIES) as [City, ...City[]];

export const ProfileInput = z.object({
  diet: z.enum(DIETS),
  allergens: z.array(z.enum(ALLERGENS)),
  city: z.enum(CITY_NAMES),
  address: z.string().trim().min(5).max(200),
  budget: z.coerce.number().int().min(50).max(10000),
});