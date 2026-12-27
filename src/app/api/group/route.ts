import { withProfile } from "@/lib/api";
import { makeCode } from "@/lib/group";

// Makes a link that lets friends add dishes to my cart.
// It always uses the public address, because Vercel's other addresses ask people to log in
export async function POST() {
  return withProfile(async (profile) => {
    const link = new URL("/group", process.env.BETTER_AUTH_URL);
    link.searchParams.set("code", makeCode(profile.userId));
    return { link: link.href };
  });
}
