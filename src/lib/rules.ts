export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

type Dish = {
  vegType: "veg" | "egg" | "nonveg";
  jainFriendly: boolean;
  allergens: string[];
};

type Eater = { diet: Diet; allergens: string[] };

type Place = { lat: number; lng: number };

export class ShopError extends Error {}


export function blockReason(dish: Dish, eater: Eater): string | null {
  const found = dish.allergens.filter((a) => eater.allergens.includes(a));
  if (found.length > 0) return `contains ${found.join(", ")} (your allergy)`;

  if (eater.diet === "veg" && dish.vegType !== "veg") return "not vegetarian";
  if (eater.diet === "jain" && !dish.jainFriendly) return "not Jain-friendly";
  if (eater.diet === "eggetarian" && dish.vegType === "nonveg") {
    return "contains meat or fish";
  }
  return null;
}

export function distanceKm(from: Place, to: Place): number {
  const rad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * rad;
  const dLng = (to.lng - from.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

const RIDER_SPEED_KMH = 25;

export function travelMinutes(from: Place, to: Place): number {
  return Math.ceil((distanceKm(from, to) / RIDER_SPEED_KMH) * 60);
}