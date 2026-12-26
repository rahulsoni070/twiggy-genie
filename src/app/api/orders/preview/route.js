import { withProfile } from "@/lib/api";
import { previewOrder } from "@/lib/orders";

export async function POST() {
  return withProfile(previewOrder);
}