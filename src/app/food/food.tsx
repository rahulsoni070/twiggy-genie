"use client";

import { useEffect, useState } from "react";
import { SidePanel } from "../chat/side-panel";
import { Nav } from "../nav";

type Dish = {
  dish_id: string;
  name: string;
  price: number;
  veg_type: "veg" | "egg" | "nonveg";
  spice_level: number;
  rating: number;
  blocked_reason?: string | null;
};

type Restaurant = {
  restaurant_id: string;
  name: string;
  cuisine: string;
  rating: number;
  eta_minutes: number;
  matching_dishes: number;
  top_dishes: Dish[];
};

const ICONS: Record<string, string> = {
  "South Indian": "🥞",
  "North Indian": "🍛",
  Chinese: "🥡",
  Biryani: "🍚",
  "Street Food": "🌮",
  Healthy: "🥗",
  Desserts: "🍨",
  Seafood: "🦐",
};

const VEG_COLORS = { veg: "bg-green-600", egg: "bg-amber-500", nonveg: "bg-red-600" };

export function Food({ facts, cuisines }: { facts: string[]; cuisines: string[] }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [menus, setMenus] = useState<Record<string, Dish[]>>({});
  const [message, setMessage] = useState("");
  const [cartChanges, setCartChanges] = useState(0);

  useEffect(() => {
    let old = false;
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (cuisine) params.set("cuisine", cuisine);

    fetch(`/api/restaurants?${params}`)
      .then((response) => response.json())
      .then((data) => {
        if (!old) setRestaurants(data.restaurants ?? []);
      })
      .catch(() => {
        if (!old) setMessage("Could not load restaurants. Please refresh the page.");
      });
    return () => {
      old = true;
    };
  }, [query, cuisine]);

  async function openMenu(id: string) {
    const response = await fetch(`/api/restaurants/${id}/menu`);
    if (!response.ok) return setMessage("Could not load the menu. Please try again.");
    const menu = await response.json();
    setMenus((all) => ({ ...all, [id]: menu.dishes }));
  }

  async function add(dish: Dish, replaceCart = false) {
    setMessage("");
    const response = await fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dish_id: dish.dish_id, replace_cart: replaceCart }),
    });
    if (response.ok) {
      setMessage(`${dish.name} added to your cart.`);
      setCartChanges((count) => count + 1);
      return;
    }

    const { error } = await response.json();
    const otherRestaurant = error.includes("only one restaurant");
    if (!otherRestaurant) return setMessage(error);
    if (confirm("Your cart has food from another restaurant. Empty it and add this dish?")) {
      await add(dish, true);
    }
  }

  return (
    <div className="mx-auto grid h-dvh w-full max-w-6xl grid-rows-[1fr_auto] md:grid-cols-[1fr_320px] md:grid-rows-1">
      <main className="flex min-h-0 min-w-0 flex-col p-4">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-500/30 pb-3">
          <div>
            <h1 className="text-xl font-bold">Order food</h1>
            <p className="text-sm opacity-70">{facts.join(" · ")}</p>
          </div>
          <Nav />
        </header>

        <form
          className="flex gap-2 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(text.trim());
          }}
        >
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={100}
            aria-label="Search dishes or restaurants"
            placeholder="Search a dish or restaurant"
            className="min-w-0 flex-1 rounded-full border border-gray-500/50 bg-transparent px-4 py-2"
          />
          <button className="rounded-full bg-orange-600 px-5 font-semibold text-white">Search</button>
        </form>

        <div className="flex shrink-0 gap-2 overflow-x-auto pb-3">
          {["", ...cuisines].map((name) => (
            <button
              key={name}
              onClick={() => setCuisine(name)}
              aria-pressed={cuisine === name}
              className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
                cuisine === name
                  ? "border-orange-600 bg-orange-600 text-white"
                  : "border-gray-500/40 hover:border-orange-500"
              }`}
            >
              {name ? `${ICONS[name]} ${name}` : "All"}
            </button>
          ))}
        </div>

        <p role="status" className="min-h-6 text-sm text-orange-600">
          {message}
        </p>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {restaurants === null && <p className="animate-pulse">Finding food near you...</p>}
          {restaurants?.length === 0 && (
            <p>No open restaurant has a safe dish for this search. Try something else.</p>
          )}

          {restaurants?.map((place) => {
            const menu = menus[place.restaurant_id];
            return (
              <section key={place.restaurant_id} className="rounded-2xl border border-gray-500/30 p-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{ICONS[place.cuisine]}</span>
                  <div className="flex-1">
                    <h2 className="font-bold">{place.name}</h2>
                    <p className="text-sm opacity-70">
                      {place.cuisine} · ⭐ {place.rating} · from {place.eta_minutes} min
                    </p>
                  </div>
                  {!menu && (
                    <button
                      onClick={() => openMenu(place.restaurant_id)}
                      className="text-sm underline"
                    >
                      Full menu
                    </button>
                  )}
                </div>

                <ul className="mt-3 divide-y divide-gray-500/20">
                  {(menu ?? place.top_dishes).map((dish) => (
                    <li key={dish.dish_id} className="flex items-center gap-3 py-2">
                      <span
                        role="img"
                        aria-label={dish.veg_type}
                        className={`size-3 shrink-0 rounded-full ${VEG_COLORS[dish.veg_type]}`}
                      />
                      <div className={`min-w-0 flex-1 ${dish.blocked_reason ? "opacity-50" : ""}`}>
                        <p>{dish.name}</p>
                        <p className="text-sm opacity-70">
                          ₹{dish.price} · ⭐ {dish.rating} {"🌶️".repeat(dish.spice_level)}
                        </p>
                      </div>
                      {dish.blocked_reason ? (
                        <span className="max-w-40 text-right text-xs text-red-500">
                          {dish.blocked_reason}
                        </span>
                      ) : (
                        <button
                          onClick={() => add(dish)}
                          aria-label={`Add ${dish.name}`}
                          className="rounded-lg border border-orange-600 px-4 py-1 text-sm font-semibold text-orange-600 hover:bg-orange-600 hover:text-white"
                        >
                          Add
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>

      <SidePanel reload={cartChanges} />
    </div>
  );
}