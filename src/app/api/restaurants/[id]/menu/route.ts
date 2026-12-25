import { withProfile } from "@/lib/api";
import { getMenu } from "@/lib/catalog";

type Props = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Props) {
  const { id } = await params;
  return withProfile((profile) => getMenu(profile, id));
}