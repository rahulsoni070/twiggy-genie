import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { viewCart } from "@/lib/cart";
import { getMenu } from "@/lib/catalog";
import { listOrders } from "@/lib/orders";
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

// Checks a code. Returns the host, and the time when the link was made
export async function openCode(code: string) {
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
  return { host, since: Number(closes) - OPEN_FOR };
}

type Opened = Awaited<ReturnType<typeof openCode>>;

// What friends see: the shared cart, the dishes that are safe for the host,
// and the order that the host placed after making the link
export async function showGroup({ host, since }: Opened) {
  const cart = await viewCart(host);
  const [latest] = await listOrders(host);
  const isOurs = latest !== undefined && Date.parse(latest.placed_at) > since;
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
    order: isOurs
      ? {
          status: latest.status,
          total: latest.total,
          items: latest.items.map((item) => ({ name: item.name, quantity: item.quantity })),
        }
      : null,
    dishes: menu?.dishes.filter((dish) => dish.blocked_reason === null) ?? [],
  };
}
