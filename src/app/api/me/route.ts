import { getProfile, getUser } from "@/lib/session";

export async function GET() {
  const user = await getUser();
  if (!user) {
    return Response.json({ error: "Not logged in" }, { status: 401 });
  }
  const profile = await getProfile(user.id);
  return Response.json({ name: user.name, profile });
}