import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ALLERGENS, CITY_NAMES, DIETS } from "@/lib/profile";
import { getProfile, getUser } from "@/lib/session";
import { saveProfile } from "./actions";
import { LogoutButton } from "./logout-button";
import { Nav } from "../nav";

const inputStyle = "w-full rounded-lg border border-gray-400 bg-transparent p-3";

type Props = { searchParams: Promise<{ saved?: string }> };

export default function ProfilePage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
    <Nav />
      <h1 className="my-6 text-3xl font-bold">Your food profile</h1>
      <Suspense fallback={<p>Loading your profile...</p>}>
        <ProfileForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProfileForm({ searchParams }: Props) {
  const user = await getUser();
  if (!user) redirect("/login");

  const profile = await getProfile(user.id);
  const { saved } = await searchParams;

  return (
    <>
      <p className="mb-4">Hello, {user.name}</p>
      {saved && <p role="status" className="mb-4 text-green-600">Profile saved.</p>}

      <form key={JSON.stringify(profile)} action={saveProfile} className="space-y-4">
        <label className="block">
          Diet
          <select name="diet" defaultValue={profile?.diet} className={inputStyle}>
            {DIETS.map((diet) => (
              <option key={diet}>{diet}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend>Allergies</legend>
          <div className="grid grid-cols-2 gap-2">
            {ALLERGENS.map((allergen) => (
              <label key={allergen} className="flex gap-2">
                <input
                  type="checkbox"
                  name="allergens"
                  value={allergen}
                  defaultChecked={profile?.allergens.includes(allergen)}
                />
                {allergen.replace("_", " ")}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          City
          <select name="city" defaultValue={profile?.city} className={inputStyle}>
            {CITY_NAMES.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>

        <label className="block">
          Delivery address
          <input
            name="address"
            defaultValue={profile?.address}
            minLength={5}
            maxLength={200}
            required
            className={inputStyle}
          />
        </label>

        <label className="block">
          Budget per order (₹)
          <input
            name="budget"
            type="number"
            min={50}
            max={10000}
            defaultValue={profile?.budget ?? 500}
            required
            className={inputStyle}
          />
        </label>

        <button className="w-full rounded-lg bg-orange-600 p-3 font-bold text-white">
          Save profile
        </button>
      </form>

      <LogoutButton />
    </>
  );
}