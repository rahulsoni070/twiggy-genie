import { and, desc, eq, inArray, isNull, like } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cartItems, confirmations, orderItems, orders, restaurants } from "@/db/schema";
import { describeCart, loadCart, lockUser, type CartRows, type Tx } from "@/lib/cart";
import type { Profile } from "@/lib/catalog";
import { blockReason, canCancel, limitWarning, orderStatus, ShopError } from "@/lib/rules";

const CONFIRMATION_MINUTES = 10;

export const PlaceOrder = z.object({
  confirmation_id: z.string().describe("The id that preview_order returned"),
  confirmed_over_limit: z
    .boolean()
    .default(false)
    .describe("True only if the user said yes a second time to a total above the limit"),
});

function cartKey(rows: CartRows) {
  return rows.map((r) => `${r.dish.id}x${r.quantity}@${r.dish.price}`).join(",");
}

async function checkedCart(tx: Tx, profile: Profile) {
  const rows = await loadCart(tx, profile.userId);
  if (rows.length === 0) throw new ShopError("The cart is empty.");

  const { restaurant } = rows[0];
  if (!restaurant.isOpen) throw new ShopError(`${restaurant.name} is closed right now.`);
  if (restaurant.city !== profile.city) {
    throw new ShopError(`${restaurant.name} does not deliver to ${profile.city}.`);
  }
  for (const { dish } of rows) {
    const reason = blockReason(dish, profile);
    if (reason) throw new ShopError(`Blocked: ${dish.name}: ${reason}.`);
  }
  return rows;
}

export async function previewOrder(profile: Profile) {
  return db.transaction(async (tx) => {
    await lockUser(tx, profile.userId);
    const rows = await checkedCart(tx, profile);

    const id = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + CONFIRMATION_MINUTES * 60_000);
    await tx.insert(confirmations).values({
      id,
      userId: profile.userId,
      cartKey: cartKey(rows),
      expiresAt,
    });

    return {
      confirmation_id: id,
      expires_at: expiresAt.toISOString(),
      ...describeCart(rows, profile),
      address: profile.address,
      next_step: "Show this to the user. Call place_order only after they say yes.",
    };
  });
}

export async function placeOrder(profile: Profile, input: z.infer<typeof PlaceOrder>) {
  const { userId } = profile;

  return db.transaction(async (tx) => {
    await lockUser(tx, userId);

    const [confirmation] = await tx
      .select()
      .from(confirmations)
      .where(and(eq(confirmations.id, input.confirmation_id), eq(confirmations.userId, userId)));
    if (!confirmation) throw new ShopError("Unknown confirmation id. Call preview_order first.");
    if (confirmation.usedAt) throw new ShopError("This confirmation id was already used.");
    if (confirmation.expiresAt < new Date()) {
      throw new ShopError("This confirmation id has expired. Call preview_order again.");
    }

    const rows = await checkedCart(tx, profile);
    if (cartKey(rows) !== confirmation.cartKey) {
      throw new ShopError("The cart changed after the preview. Call preview_order again.");
    }

    const cart = describeCart(rows, profile);
    const warning = limitWarning(cart.total, profile.budget);
    if (warning && !input.confirmed_over_limit) {
      throw new ShopError(
        `Not placed: ${warning}. Ask the user again, and only if they say yes, call place_order with confirmed_over_limit set to true.`,
      );
    }

    const order = {
      id: crypto.randomUUID(),
      userId,
      restaurantId: rows[0].restaurant.id,
      total: cart.total,
      address: profile.address,
      etaMinutes: cart.eta_minutes ?? 0,
      placedAt: new Date(),
      cancelledAt: null,
    };
    await tx.insert(orders).values(order);
    await tx.insert(orderItems).values(
      rows.map(({ dish, quantity }) => ({
        orderId: order.id,
        dishId: dish.id,
        name: dish.name,
        price: dish.price,
        quantity,
      })),
    );
    await tx
      .update(confirmations)
      .set({ usedAt: new Date() })
      .where(eq(confirmations.id, confirmation.id));
    await tx.delete(cartItems).where(eq(cartItems.userId, userId));

    return {
      order_id: order.id,
      status: orderStatus(order, order.placedAt),
      restaurant: rows[0].restaurant.name,
      items: cart.items,
      total: cart.total,
      address: order.address,
      eta_minutes: order.etaMinutes,
    };
  });
}

// Finds one of the user's own orders. Without an id, finds the latest.
// The page shows only the first 8 letters of an id, so those are enough
async function findOrder(profile: Profile, orderId?: string) {
  const mine = eq(orders.userId, profile.userId);
  const id = orderId?.replace("#", "").toLowerCase();
  if (id && !/^[0-9a-f-]{8,36}$/.test(id)) throw new ShopError("Order not found.");

  const [found] = await db
    .select({ order: orders, restaurant: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(id ? and(mine, like(orders.id, `${id}%`)) : mine)
    .orderBy(desc(orders.placedAt))
    .limit(1);
  if (!found) throw new ShopError("Order not found.");
  return found;
}

export async function trackOrder(profile: Profile, orderId?: string) {
  const { order, restaurant } = await findOrder(profile, orderId);
  const items = await db
    .select({ name: orderItems.name, quantity: orderItems.quantity })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  const status = orderStatus(order, new Date());
  return {
    order_id: order.id,
    status,
    can_cancel: canCancel(status),
    restaurant,
    items,
    total: order.total,
    address: order.address,
    eta_minutes: order.etaMinutes,
    placed_at: order.placedAt.toISOString(),
  };
}

export async function cancelOrder(profile: Profile, orderId: string) {
  const { order } = await findOrder(profile, orderId);
  const status = orderStatus(order, new Date());
  if (status === "CANCELLED") throw new ShopError("This order is already cancelled.");
  if (!canCancel(status)) {
    throw new ShopError(`Too late to cancel. The order is ${status}.`);
  }
  await db.update(orders).set({ cancelledAt: new Date() }).where(eq(orders.id, order.id));
  return { order_id: order.id, status: "CANCELLED" as const };
}

// The user's last 10 orders, newest first, for the list on the page
export async function listOrders(profile: Profile) {
  const rows = await db
    .select({ order: orders, restaurant: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(eq(orders.userId, profile.userId))
    .orderBy(desc(orders.placedAt))
    .limit(10);
  if (rows.length === 0) return [];

  const items = await db
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map(({ order }) => order.id),
      ),
    );
  return rows.map(({ order, restaurant }) => {
    const status = orderStatus(order, new Date());
    return {
      order_id: order.id,
      status,
      can_cancel: canCancel(status),
      restaurant,
      items: items.filter((item) => item.orderId === order.id),
      total: order.total,
      placed_at: order.placedAt.toISOString(),
    };
  });
}

// The user's last 3 orders as short lines, so Genie knows their usual
export async function pastOrders(profile: Profile) {
  const recent = await db
    .select({ id: orders.id, restaurant: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(eq(orders.userId, profile.userId), isNull(orders.cancelledAt)))
    .orderBy(desc(orders.placedAt))
    .limit(3);
  if (recent.length === 0) return [];

  const items = await db
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        recent.map((order) => order.id),
      ),
    );
  return recent.map((order) => {
    const dishes = items.filter((item) => item.orderId === order.id);
    const names = dishes.map((d) => `${d.quantity} x ${d.name} (${d.dishId})`).join(", ");
    return `${names} from ${order.restaurant}`;
  });
}