"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { CITIES, ProfileInput } from "@/lib/profile";
import { getUser } from "@/lib/session";

export async function saveProfile(form: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");

  
  const input = ProfileInput.parse({
    diet: form.get("diet"),
    allergens: form.getAll("allergens"),
    city: form.get("city"),
    address: form.get("address"),
    budget: form.get("budget"),
  });

  const values = { ...input, ...CITIES[input.city] };
  await db
    .insert(profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: values });

    revalidatePath("/", "layout");
    redirect("/food");
}