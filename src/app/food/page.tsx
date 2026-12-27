import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CUISINES } from "@/lib/catalog";
import { getProfile, getUser } from "@/lib/session";
import { Food } from "./food";

export default function FoodPage() {
  return (
    <Suspense fallback={<p className="p-6">Finding food near you...</p>}>
      <FoodForUser />
    </Suspense>
  );
}

async function FoodForUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile(user.id);
  if (!profile) {
    return (
      <Link href="/profile" className="p-6 underline">
        Save your food profile first
      </Link>
    );
  }

  const facts = [profile.city, profile.diet, ...profile.allergens.map((a) => `no ${a.replace("_", " ")}`)];
  return <Food facts={facts} cuisines={[...CUISINES]} />;
}