import { withProfile } from "@/lib/api";
import { cancelOrder, trackOrder } from "@/lib/orders";

type Props = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Props) {
  const { id } = await params;
  return withProfile((profile) => trackOrder(profile, id === "latest" ? undefined : id));
}

export async function DELETE(_request: Request, { params }: Props) {
  const { id } = await params;
  return withProfile((profile) => cancelOrder(profile, id));
}