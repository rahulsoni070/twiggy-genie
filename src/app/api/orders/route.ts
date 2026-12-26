import { withProfile } from "@/lib/api";
import { PlaceOrder, placeOrder } from "@/lib/orders";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return withProfile((profile) => placeOrder(profile, PlaceOrder.parse(body)));
}