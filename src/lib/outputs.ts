// The shape of every answer that our MCP tools give
import { z } from "zod";

const Dish = z.object({
  dish_id: z.string(),
  name: z.string(),
  price: z.number(),
  veg_type: z.enum(["veg", "egg", "nonveg"]),
  jain_friendly: z.boolean(),
  spice_level: z.number(),
  allergens: z.array(z.string()),
  rating: z.number(),
  eta_minutes: z.number(),
});

const Item = z.object({
  dish_id: z.string(),
  name: z.string(),
  price: z.number(),
  quantity: z.number(),
  subtotal: z.number(),
});

const Status = z.enum([
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);

export const SearchResult = z.object({
  city: z.string(),
  total_restaurants: z.number(),
  restaurants: z.array(
    z.object({
      restaurant_id: z.string(),
      name: z.string(),
      cuisine: z.string(),
      rating: z.number(),
      eta_minutes: z.number(),
      matching_dishes: z.number(),
      top_dishes: z.array(Dish),
    }),
  ),
  hidden_for_safety: z.record(z.string(), z.number()),
  closed_restaurants: z.array(z.string()),
});

export const Menu = z.object({
  restaurant_id: z.string(),
  name: z.string(),
  city: z.string(),
  cuisine: z.string(),
  rating: z.number(),
  is_open: z.boolean(),
  open_hours: z.string(),
  dishes: z.array(Dish.extend({ blocked_reason: z.string().nullable() })),
});

export const Cart = z.object({
  restaurant: z.object({ restaurant_id: z.string(), name: z.string() }).nullable(),
  items: z.array(Item),
  total: z.number(),
  eta_minutes: z.number().nullable(),
  warning: z.string().nullable(),
});

export const Preview = Cart.extend({
  confirmation_id: z.string(),
  expires_at: z.string(),
  address: z.string(),
  next_step: z.string(),
});

export const PlacedOrder = z.object({
  order_id: z.string(),
  status: Status,
  restaurant: z.string(),
  items: z.array(Item),
  total: z.number(),
  address: z.string(),
  eta_minutes: z.number(),
});

export const TrackedOrder = z.object({
  order_id: z.string(),
  status: Status,
  can_cancel: z.boolean(),
  restaurant: z.string(),
  items: z.array(z.object({ name: z.string(), quantity: z.number() })),
  total: z.number(),
  address: z.string(),
  eta_minutes: z.number(),
  placed_at: z.string(),
});

export const CancelledOrder = z.object({ order_id: z.string(), status: Status });