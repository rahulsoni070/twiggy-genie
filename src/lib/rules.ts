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

export const HIGH_TOTAL = 2000;

export function limitWarning(total: number, budget: number): string | null {
  if (total > HIGH_TOTAL) return `₹${total} is above the ₹${HIGH_TOTAL} safety limit`;
  if (total > budget) return `₹${total} is above your budget of ₹${budget}`;
  return null;
}

const STAGES = [
  { status: "DELIVERED", afterSeconds: 300 },
  { status: "OUT_FOR_DELIVERY", afterSeconds: 180 },
  { status: "PREPARING", afterSeconds: 90 },
  { status: "ACCEPTED", afterSeconds: 30 },
  { status: "PLACED", afterSeconds: 0 },
] as const;

export type OrderStatus = (typeof STAGES)[number]["status"] | "CANCELLED";

export function orderStatus(
  order: { placedAt: Date; cancelledAt: Date | null },
  now: Date,
): OrderStatus {
  if (order.cancelledAt) return "CANCELLED";
  const seconds = (now.getTime() - order.placedAt.getTime()) / 1000;
  return STAGES.find((stage) => seconds >= stage.afterSeconds)?.status ?? "PLACED";
}

export function canCancel(status: OrderStatus): boolean {
  return status === "PLACED" || status === "ACCEPTED";
}