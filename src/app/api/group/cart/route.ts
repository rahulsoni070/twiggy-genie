import { z } from "zod";
import { answer } from "@/lib/api";
import { addToCart, viewCart } from "@/lib/cart";
import { findHost, showGroup } from "@/lib/group";
import { ShopError } from "@/lib/rules";

const Add = z.object({ code: z.string(), dish_id: z.string() });

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  return answer(async () => showGroup(await findHost(code)));
}

// A friend adds one dish. The host's diet, allergies and other rules are checked as always
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return answer(async () => {
    const { code, dish_id } = Add.parse(body);
    const host = await findHost(code);
    if (!(await viewCart(host)).restaurant) {
      throw new ShopError("Your friend has already ordered, or has not picked a restaurant yet.");
    }
    await addToCart(host, { dish_id, quantity: 1, mode: "add", replace_cart: false });
    return showGroup(host);
  });
}
