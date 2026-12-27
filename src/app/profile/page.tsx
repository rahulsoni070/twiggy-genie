import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ALLERGENS, CITY_NAMES, DIETS } from "@/lib/profile";
import { getProfile, getUser } from "@/lib/session";
import { Nav } from "../nav";
import { saveProfile } from "./actions";
import { LogoutButton } from "./logout-button";

const DIET_INFO = {
  veg: { icon: "🥦", label: "Veg" },
  jain: { icon: "🪷", label: "Jain" },
  eggetarian: { icon: "🥚", label: "Veg and egg" },
  nonveg: { icon: "🍗", label: "Everything" },
};

const ALLERGEN_ICONS = {
  dairy: "🥛",
  gluten: "🌾",
  soy: "🫘",
  peanut: "🥜",
  tree_nut: "🌰",
  egg: "🥚",
  shellfish: "🦐",
};

export default function ProfilePage() {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Suspense fallback={<p>Loading your profile...</p>}>
          <ProfileForm />
        </Suspense>
      </main>
    </>
  );
}

async function ProfileForm() {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile(user.id);
  const diet = profile?.diet ?? "veg";
  const city = profile?.city ?? "Bengaluru";

  return (
    <div className="grid items-start gap-8 md:grid-cols-[280px_1fr]">
      <aside className="card space-y-4 bg-haldi p-6 md:sticky md:top-6 md:-rotate-2">
        <p className="text-6xl">{DIET_INFO[diet].icon}</p>
        <h1 className="text-3xl">{user.name}</h1>
        {profile ? (
          <p>
            {DIET_INFO[diet].label} in {city}, with ₹{profile.budget} per order.{" "}
            {profile.allergens.length > 0
              ? `Genie never adds ${profile.allergens.join(", ").replace("_", " ")}.`
              : "No allergies saved."}
          </p>
        ) : (
          <p>Tell Genie what you can eat, then start ordering.</p>
        )}
        <Link href="/orders" className="btn btn-white w-full">
          My orders
        </Link>
        <LogoutButton />
      </aside>

      <form key={JSON.stringify(profile)} action={saveProfile} className="space-y-8">
        <fieldset>
          <legend className="mb-3 font-display text-xl font-bold">What do you eat?</legend>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {DIETS.map((name) => (
              <label key={name} className="choice flex-col py-4">
                <input
                  type="radio"
                  name="diet"
                  value={name}
                  defaultChecked={name === diet}
                  className="sr-only"
                />
                <span className="text-4xl">{DIET_INFO[name].icon}</span>
                {DIET_INFO[name].label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-xl font-bold">What must Genie never add?</legend>
          <p className="mb-3">Tap your allergies. Red means blocked.</p>
          <div className="flex flex-wrap gap-3">
            {ALLERGENS.map((name) => (
              <label key={name} className="choice choice-no">
                <input
                  type="checkbox"
                  name="allergens"
                  value={name}
                  defaultChecked={profile?.allergens.includes(name)}
                  className="sr-only"
                />
                {ALLERGEN_ICONS[name]} {name.replace("_", " ")}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-xl font-bold">Which city are you in?</legend>
          <div className="flex flex-wrap gap-3">
            {CITY_NAMES.map((name) => (
              <label key={name} className="choice">
                <input
                  type="radio"
                  name="city"
                  value={name}
                  defaultChecked={name === city}
                  className="sr-only"
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <label className="block font-semibold">
            Delivery address
            <input
              name="address"
              defaultValue={profile?.address}
              minLength={5}
              maxLength={200}
              required
              className="field mt-1 font-normal"
            />
          </label>
          <label className="block font-semibold">
            Budget per order (₹)
            <input
              name="budget"
              type="number"
              min={50}
              max={10000}
              defaultValue={profile?.budget ?? 500}
              required
              className="field mt-1 font-normal"
            />
          </label>
        </div>

        <button className="btn btn-green w-full py-3 text-lg">Save and see food</button>
      </form>
    </div>
  );
}