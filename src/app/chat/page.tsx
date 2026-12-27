import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile, getUser } from "@/lib/session";
import { weatherNow } from "@/lib/weather";
import { Nav } from "../nav";
import { NoProfile } from "../no-profile";
import { Chat } from "./chat";

export default function ChatPage() {
  return (
    <div className="flex h-dvh flex-col">
      <Nav />
      <Suspense fallback={<p className="p-6">Waking up Genie...</p>}>
        <ChatForUser />
      </Suspense>
    </div>
  );
}

async function ChatForUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile(user.id);
  if (!profile) return <NoProfile />;

  const weather = await weatherNow(profile);
  // A new city, diet or allergy starts a new chat, so old answers never confuse Genie
  const facts = [profile.city, profile.diet, ...profile.allergens].join();
  return (
    <Chat
      key={facts}
      name={user.name}
      weather={weather && `${weather} in ${profile.city}`}
    />
  );
}
