import { withProfile } from "@/lib/api";
import { makeCode } from "@/lib/group";

// Makes a link that lets friends add dishes to my cart
export async function POST() {
  return withProfile(async (profile) => ({ code: makeCode(profile.userId) }));
}
