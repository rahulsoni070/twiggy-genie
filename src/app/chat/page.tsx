import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile, getUser } from "@/lib/session";
import { Chat } from "./chat";

export default function ChatPage() {
  return (
    <Suspense fallback={<p className="p-6">Waking up Genie...</p>}>
      <ChatForUser />
    </Suspense>
  );
}

async function ChatForUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  const profile = await getProfile(user.id);
  if (!profile) redirect("/profile");

  const facts = [profile.city, profile.diet, ...profile.allergens.map((a) => `no ${a}`)];
  return <Chat name={user.name} facts={facts} />;
}