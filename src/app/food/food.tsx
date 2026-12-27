"use client";

import { useEffect, useState } from "react";
import { SidePanel } from "../chat/side-panel";
import { CUISINE_STYLES } from "../cuisines";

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
  top_dishes: Dish[];
};

const VEG_COLORS = { veg: "text-leaf", egg: "text-amber-500", nonveg: "text-chilli" };

// Each button adds one filter to the search
const FILTERS = [
  { label: "🥦 Only veg", key: "veg_only", value: "true" },
  { label: "💰 Under ₹200", key: "max_price", value: "200" },
  { label: "⏱️ In 30 minutes", key: "max_eta_minutes", value: "30" },
  { label: "⭐ Rated 4+", key: "min_rating", value: "4" },
  { label: "🌶️ Spicy", key: "min_spice", value: "3" },
];

type Props = { city: string; facts: string[]; startCuisine: string };

export function Food({ city, facts, startCuisine }: Props) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [cuisine, setCuisine] = useState(startCuisine);
  const [filters, setFilters] = useState<string[]>([]); // the keys that are switched on
  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [menus, setMenus] = useState<Record<string, Dish[]>>({});
  const [message, setMessage] = useState("");
  const [cartChanges, setCartChanges] = useState(0);
  const [waitingFor, setWaitingFor] = useState(""); // the dish or menu we are waiting for
  const [searching, setSearching] = useState(false);
  // A dish from another restaurant. While it is set, the pop-up is open
  const [otherDish, setOtherDish] = useState<Dish | null>(null);

  // Search again each time the words, the cuisine or a filter changes
  useEffect(() => {
    let old = false;
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (cuisine) params.set("cuisine", cuisine);
    for (const { key, value } of FILTERS) {
      if (filters.includes(key)) params.set(key, value);
    }

    fetch(`/api/restaurants?${params}`)
      .then((response) => response.json())
      .then((data) => {
        if (!old) setRestaurants(data.restaurants ?? []);
      })
      .catch(() => {
        if (!old) setMessage("Could not load restaurants. Please refresh the page.");
      })
      .finally(() => {
        if (!old) setSearching(false);
      });
    return () => {
      old = true; // a newer search has started, so ignore this answer
    };
  }, [query, cuisine, filters]);

  // Hide the message after 3 seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  async function openMenu(id: string) {
    setWaitingFor(id);
    const response = await fetch(`/api/restaurants/${id}/menu`, {
      signal: AbortSignal.timeout(10_000), // never wait forever for a lost answer
    }).catch(() => null);
    setWaitingFor("");
    if (!response?.ok) return setMessage("Could not load the menu. Please try again.");
    const menu = await response.json();
    setMenus((all) => ({ ...all, [id]: menu.dishes }));
  }

  async function add(dish: Dish, replaceCart = false) {
    setWaitingFor(dish.dish_id);
    const response = await fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dish_id: dish.dish_id, replace_cart: replaceCart }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    setWaitingFor("");
    if (!response) return setMessage("The connection was lost. Please try again.");
    if (response.ok) {
      setMessage(`${dish.name} added to your cart`);
      setCartChanges((count) => count + 1);
      return;
    }

    const { error } = await response.json();
    if (error.includes("only one restaurant")) setOtherDish(dish);
    else setMessage(error);
  }

  return (
    <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-rows-[1fr_auto] lg:grid-cols-[1fr_360px] lg:grid-rows-1">
      <main className="min-h-0 min-w-0 space-y-5 overflow-y-auto p-4 pb-10">
        <div>
          <h1 className="text-4xl">Hungry in {city}?</h1>
          <p className="mt-1">Safe for you: {facts.join(", ")}</p>
        </div>

        <form
          className="flex gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim() === query) return;
            setSearching(true);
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
            className="field min-w-0 flex-1"
          />
          <button className="btn btn-red">Search</button>
        </form>

        <div className="flex flex-wrap gap-2">
          {[{ name: "", icon: "🍽️" }, ...CUISINE_STYLES].map(({ name, icon }) => (
            <button
              key={name}
              onClick={() => {
                if (name === cuisine) return;
                setSearching(true);
                setCuisine(name);
              }}
              aria-pressed={cuisine === name}
              className={`rounded-xl border-2 border-ink px-3 py-1 font-semibold transition-transform hover:-translate-y-0.5 ${
                cuisine === name ? "bg-ink text-haldi" : "bg-white hover:bg-haldi"
              }`}
            >
              {icon} {name || "All"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map(({ label, key }) => {
            const on = filters.includes(key);
            return (
              <button
                key={key}
                onClick={() => {
                  setSearching(true);
                  setFilters(on ? filters.filter((one) => one !== key) : [...filters, key]);
                }}
                aria-pressed={on}
                className={`rounded-full border-2 border-dashed border-ink px-3 py-0.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${
                  on ? "bg-leaf text-white" : "hover:bg-haldi"
                }`}
              >
                {label} {on && "✕"}
              </button>
            );
          })}
        </div>

        {restaurants === null && <p className="animate-pulse">Finding food near you...</p>}
        {restaurants?.length === 0 && (
          <p className="card p-6">
            No open restaurant has a safe dish for this search. Try something else.
          </p>
        )}

        <div
          className={`grid items-start gap-5 transition-opacity xl:grid-cols-2 ${searching ? "opacity-40" : ""}`}
        >
          {restaurants?.map((place) => {
            const menu = menus[place.restaurant_id];
            const style = CUISINE_STYLES.find(({ name }) => name === place.cuisine);
            return (
              <section
                key={place.restaurant_id}
                className={`card overflow-hidden ${menu ? "xl:col-span-2" : ""}`}
              >
                <div
                  className="flex items-center gap-3 border-b-2 border-ink p-4"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${style?.color} 45%, var(--color-paper, white))`,
                  }}
                >
                  <span className="text-4xl">{style?.icon}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl">{place.name}</h2>
                    <p>
                      ⭐ {place.rating}, from {place.eta_minutes} min
                    </p>
                  </div>
                  {!menu && (
                    <button
                      onClick={() => openMenu(place.restaurant_id)}
                      disabled={waitingFor === place.restaurant_id}
                      className="btn btn-white px-3 py-1.5 text-sm"
                    >
                      {waitingFor === place.restaurant_id ? "Opening..." : "Full menu"}
                    </button>
                  )}
                </div>

                <ul className={menu ? "xl:grid xl:grid-cols-2" : ""}>
                  {(menu ?? place.top_dishes).map((dish) => (
                    <li
                      key={dish.dish_id}
                      className="flex items-center gap-3 border-b border-ink/15 px-4 py-2.5 transition-colors hover:bg-haldi-soft"
                    >
                      <span
                        role="img"
                        aria-label={dish.veg_type}
                        className={`grid size-4 shrink-0 place-items-center border-2 border-current ${VEG_COLORS[dish.veg_type]}`}
                      >
                        <span className="size-1.5 rounded-full bg-current" />
                      </span>
                      <div className={`min-w-0 flex-1 ${dish.blocked_reason ? "opacity-55" : ""}`}>
                        <p className="font-semibold">{dish.name}</p>
                        <p className="text-sm">
                          ₹{dish.price}, ⭐ {dish.rating} {"🌶️".repeat(dish.spice_level)}
                        </p>
                      </div>
                      {dish.blocked_reason ? (
                        <span className="blocked max-w-36 text-right text-sm font-semibold text-chilli">
                          {dish.blocked_reason}
                        </span>
                      ) : (
                        <button
                          onClick={() => add(dish)}
                          disabled={waitingFor === dish.dish_id}
                          aria-label={`Add ${dish.name}`}
                          className="btn min-w-20 px-3 py-1"
                        >
                          {waitingFor === dish.dish_id ? "Adding" : "Add"}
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

      {otherDish && (
        <dialog
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal();
          }}
          onClose={() => setOtherDish(null)}
          aria-labelledby="new-cart"
          className="card m-auto w-[min(24rem,90vw)] p-6 text-center text-ink shadow-[0_8px_0_var(--color-ink)] backdrop:bg-ink/60"
        >
          <p className="text-6xl">🛒</p>
          <h2 id="new-cart" className="mt-3 text-2xl">
            Start a new cart?
          </h2>
          <p className="mt-2">
            Your cart has food from another restaurant. To add {otherDish.name}, we need to empty it
            first.
          </p>
          <div className="mt-6 grid gap-4">
            <button
              onClick={() => {
                setOtherDish(null);
                add(otherDish, true);
              }}
              className="btn btn-red py-3"
            >
              Yes, start a new cart
            </button>
            <button onClick={() => setOtherDish(null)} className="btn btn-white py-3">
              No, keep my cart
            </button>
          </div>
        </dialog>
      )}

      <p
        role="status"
        className={`fixed left-1/2 z-10 w-max max-w-[90vw] -translate-x-1/2 rounded-xl bg-ink px-5 py-3 font-semibold text-haldi transition-opacity max-lg:bottom-24 lg:top-20 ${
          message ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {message}
      </p>
    </div>
  );
}