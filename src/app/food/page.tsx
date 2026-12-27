import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile, getUser } from "@/lib/session";
import { Nav } from "../nav";
import { NoProfile } from "../no-profile";
import { Food } from "./food";

type Props = { searchParams: Promise<{ cuisine?: string }> };

export default function FoodPage({ searchParams }: Props) {
  return (
    <div className="flex h-dvh flex-col">
      <Nav />
      <Suspense fallback={<p className="p-6">Finding food near you...</p>}>
        <FoodForUser searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FoodForUser({ searchParams }: Props) {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile(user.id);
  if (!profile) return <NoProfile />;

  const { cuisine = "" } = await searchParams;
  const facts = [profile.diet, ...profile.allergens.map((a) => `no ${a.replace("_", " ")}`)];
  return <Food key={cuisine} city={profile.city} facts={facts} startCuisine={cuisine} />;
}