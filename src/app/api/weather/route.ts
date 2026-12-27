import { withProfile } from "@/lib/api";
import { weatherNow } from "@/lib/weather";

export async function GET() {
  return withProfile(async (profile) => ({
    city: profile.city,
    weather: await weatherNow(profile),
  }));
}
