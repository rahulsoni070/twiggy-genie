import { ZodError } from "zod";
import type { Profile } from "@/lib/catalog";
import { ShopError } from "@/lib/rules";
import { getProfile, getUser } from "@/lib/session";

// Does the work, and turns our own errors into clear answers
export async function answer(work: () => Promise<unknown>) {
  try {
    return Response.json(await work());
  } catch (error) {
    if (error instanceof ShopError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ZodError) {
      return Response.json({ error: "Invalid input", details: error.issues }, { status: 400 });
    }
    throw error;
  }
}

// The same, but only for a logged-in user with a food profile
export async function withProfile(work: (profile: Profile) => Promise<unknown>) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const profile = await getProfile(user.id);
  if (!profile) {
    return Response.json({ error: "Save your food profile first" }, { status: 400 });
  }
  return answer(() => work(profile));
}
