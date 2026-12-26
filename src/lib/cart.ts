import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cartItems, dishes, profiles, restaurants } from "@/db/schema";
import type { Profile } from "@/lib/catalog";
import { blockReason, limitWarning, ShopError, travelMinutes } from "@/lib/rules";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Db = typeof db | Tx;

export const AddToCart = z.object({
  dish_id: z.string().describe("Dish id, for example D0001"),
  quantity: z.number().int().min(0).max(50).default(1),
  mode: z
    .enum(["add", "set"])
    .default("add")
    .describe("'add' puts more in the cart. 'set' changes the quantity to exactly this number, and 0 removes the dish"),
  replace_cart: z
    .boolean()
    .default(false)
    .describe("Empty the cart first. Use it only when the user agrees to change restaurant"),
});

export async function lockUser(tx: Tx, userId: string) {
  await tx.select().from(profiles).where(eq(profiles.userId, userId)).for("update");
}

export async function loadCart(from: Db, userId: string) {
  return from
    .select({ dish: dishes, restaurant: restaurants, quantity: cartItems.quantity })
    .from(cartItems)
    .innerJoin(dishes, eq(cartItems.dishId, dishes.id))
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(cartItems.userId, userId))
    .orderBy(dishes.id);
}

export type CartRows = Awaited<ReturnType<typeof loadCart>>;

export function describeCart(rows: CartRows, profile: Profile) {
  if (rows.length === 0) {
    return { restaurant: null, items: [], total: 0, eta_minutes: null, warning: null };
  }
  const { restaurant } = rows[0];
  const total = rows.reduce((sum, row) => sum + row.dish.price * row.quantity, 0);
  return {
    restaurant: { restaurant_id: restaurant.id, name: restaurant.name },
    items: rows.map(({ dish, quantity }) => ({
      dish_id: dish.id,
      name: dish.name,
      price: dish.price,
      quantity,
      subtotal: dish.price * quantity,
    })),
    total,
    eta_minutes:
      Math.max(...rows.map((row) => row.dish.prepMinutes)) +
      travelMinutes(restaurant, profile),
    warning: limitWarning(total, profile.budget),
  };
}

export async function viewCart(profile: Profile) {
  return describeCart(await loadCart(db, profile.userId), profile);
}

export async function addToCart(profile: Profile, input: z.infer<typeof AddToCart>) {
  const { userId } = profile;

  return db.transaction(async (tx) => {
    await lockUser(tx, userId);

    const [found] = await tx
      .select({ dish: dishes, restaurant: restaurants })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(dishes.id, input.dish_id));
    if (!found) throw new ShopError(`Dish ${input.dish_id} does not exist.`);
    const { dish, restaurant } = found;

    const inCart = await loadCart(tx, userId);
    const already = inCart.find((row) => row.dish.id === dish.id)?.quantity ?? 0;
    const quantity = input.mode === "set" ? input.quantity : already + input.quantity;

    if (quantity === 0) {
      await tx
        .delete(cartItems)
        .where(and(eq(cartItems.userId, userId), eq(cartItems.dishId, dish.id)));
      return describeCart(await loadCart(tx, userId), profile);
    }

    const reason = blockReason(dish, profile);
    if (reason) throw new ShopError(`Blocked: ${dish.name}: ${reason}.`);
    if (!restaurant.isOpen) throw new ShopError(`${restaurant.name} is closed right now.`);
    if (restaurant.city !== profile.city) {
      throw new ShopError(`${restaurant.name} is in ${restaurant.city}, but the user is in ${profile.city}.`);
    }
    if (quantity > 50) throw new ShopError("At most 50 of one dish per order.");

    const other = inCart.find((row) => row.restaurant.id !== restaurant.id);
    if (input.replace_cart) {
      await tx.delete(cartItems).where(eq(cartItems.userId, userId));
    } else if (other) {
      throw new ShopError(
        `The cart already has food from ${other.restaurant.name}. One order can use only one restaurant. Ask the user before replacing the cart.`,
      );
    }

    await tx
      .insert(cartItems)
      .values({ userId, dishId: dish.id, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.dishId],
        set: { quantity },
      });
    return describeCart(await loadCart(tx, userId), profile);
  });
}