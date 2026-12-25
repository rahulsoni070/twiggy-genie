import { withProfile } from "@/lib/api";
import { SearchFilters, searchRestaurants } from "@/lib/catalog";

export async function GET(request: Request) {
  return withProfile((profile) => {
    const params = new URL(request.url).searchParams;
    const text = (key: string) => params.get(key) ?? undefined;
    const number = (key: string) => (params.has(key) ? Number(params.get(key)) : undefined);

    const filters = SearchFilters.parse({
      query: text("query"),
      cuisine: text("cuisine"),
      veg_only: params.get("veg_only") === "true",
      max_price: number("max_price"),
      min_spice: number("min_spice"),
      min_rating: number("min_rating"),
      max_eta_minutes: number("max_eta_minutes"),
    });
    return searchRestaurants(profile, filters);
  });
}