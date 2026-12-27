import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { viewCart } from "@/lib/cart";
import { getMenu, type Profile } from "@/lib/catalog";
import { ShopError } from "@/lib/rules";
import { getProfile } from "@/lib/session";

const OPEN_FOR = 2 * 60 * 60_000; // a link works for 2 hours

function sign(text: string) {
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  return createHmac("sha256", secret).update(`group order ${text}`).digest("base64url");
}

// The code holds the host, the closing time and a signature, so nobody can invent one
export function makeCode(hostId: string) {
  const text = `${hostId}.${Date.now() + OPEN_FOR}`;
  return `${text}.${sign(text)}`;
}

export async function findHost(code: string): Promise<Profile> {
  const [hostId, closes, signature = ""] = code.split(".");
  const right = Buffer.from(sign(`${hostId}.${closes}`));
  const given = Buffer.from(signature);
  if (given.length !== right.length || !timingSafeEqual(given, right)) {
    throw new ShopError("This link is not right. Ask your friend to send it again.");
  }
  if (Number(closes) < Date.now()) {
    throw new ShopError("This group order is closed. Ask your friend for a new link.");
  }
  const host = await getProfile(hostId);
  if (!host) throw new ShopError("This group order does not exist.");
  return host;
}

// What friends see: the shared cart, and the dishes that are safe for the host
export async function showGroup(host: Profile) {
  const cart = await viewCart(host);
  const [{ name }] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, host.userId));
  const menu = cart.restaurant ? await getMenu(host, cart.restaurant.restaurant_id) : null;
  return {
    host: name.split(" ")[0],
    restaurant: cart.restaurant?.name ?? null,
    items: cart.items,
    total: cart.total,
    dishes: menu?.dishes.filter((dish) => dish.blocked_reason === null) ?? [],
  };
}
