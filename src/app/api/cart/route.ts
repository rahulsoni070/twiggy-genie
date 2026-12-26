import { withProfile } from "@/lib/api";
import { AddToCart, addToCart, viewCart } from "@/lib/cart";

export async function GET() {
  return withProfile(viewCart);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return withProfile((profile) => addToCart(profile, AddToCart.parse(body)));
}