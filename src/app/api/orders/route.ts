import { withProfile } from "@/lib/api";
import { listOrders, PlaceOrder, placeOrder } from "@/lib/orders";

export async function GET() {
  return withProfile(listOrders);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return withProfile((profile) => placeOrder(profile, PlaceOrder.parse(body)));
}