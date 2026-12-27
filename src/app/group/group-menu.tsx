"use client";

import { useEffect, useState } from "react";
import { Tracker } from "../chat/tracker";

type Item = { name: string; quantity: number };

type Group = {
  host: string;
  restaurant: string | null;
  items: Item[];
  total: number;
  order: { status: string; total: number; items: Item[] } | null;
  dishes: { dish_id: string; name: string; price: number; spice_level: number }[];
};

export function GroupMenu({ code }: { code: string }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState("");

  // Load the shared cart now, and again every 4 seconds
  useEffect(() => {
    function load() {
      fetch(`/api/group/cart?code=${encodeURIComponent(code)}`)
        .then((response) => response.json())
        .then((data) => (data.error ? setError(data.error) : setGroup(data)))
        .catch(() => {}); // keep the old cart, and try again
    }
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [code]);

  async function add(dishId: string) {
    setAdding(dishId);
    setError("");
    const response = await fetch("/api/group/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, dish_id: dishId }),
      signal: AbortSignal.timeout(10_000), // never wait forever for a lost answer
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    setAdding("");
    if (response?.ok) setGroup(data);
    else setError(data?.error ?? "Could not add it. Please try again.");
  }

  const problem = error && (
    <p role="alert" className="card mb-4 p-4 font-semibold text-chilli">
      {error}
    </p>
  );
  if (!group) return problem || <p className="animate-pulse">Opening the group order...</p>;

  return (
    <>
      <h1 className="text-4xl">Eat with {group.host}</h1>
      <p className="mt-2 mb-6">
        {group.restaurant
          ? `Add what you want from ${group.restaurant}. You see only dishes that are safe for ${group.host}, who checks the bill and orders.`
          : group.order
            ? `${group.host} ordered for everyone. Follow the food here.`
            : `${group.host} has not picked a restaurant yet. Keep this page open.`}
      </p>
      {problem}

      {!group.restaurant && group.order && (
        <section className="card p-5">
          <h2 className="mb-2 text-2xl">Your group order</h2>
          {group.order.items.map((item, index) => (
            <p key={index}>
              {item.quantity} × {item.name}
            </p>
          ))}
          <p className="mt-2 font-display text-xl font-bold">Total ₹{group.order.total}</p>
          {group.order.status === "CANCELLED" ? (
            <p className="mt-2 font-semibold text-chilli">{group.host} cancelled this order.</p>
          ) : (
            <Tracker status={group.order.status} />
          )}
        </section>
      )}

      {group.items.length > 0 && (
        <section className="bill mb-6" aria-live="polite">
          <h2 className="mb-2 text-2xl">In the cart</h2>
          {group.items.map((item, index) => (
            <p key={index}>
              {item.quantity} × {item.name}
            </p>
          ))}
          <p className="mt-2 font-display text-xl font-bold">Total ₹{group.total}</p>
        </section>
      )}

      {group.dishes.length > 0 && (
        <ul className="card overflow-hidden">
          {group.dishes.map((dish) => (
            <li
              key={dish.dish_id}
              className="flex items-center gap-3 border-b border-ink/15 px-4 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{dish.name}</p>
                <p className="text-sm">
                  ₹{dish.price} {"🌶️".repeat(dish.spice_level)}
                </p>
              </div>
              <button
                onClick={() => add(dish.dish_id)}
                disabled={adding === dish.dish_id}
                aria-label={`Add ${dish.name}`}
                className="btn min-w-20 px-3 py-1"
              >
                {adding === dish.dish_id ? "Adding" : "Add"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
