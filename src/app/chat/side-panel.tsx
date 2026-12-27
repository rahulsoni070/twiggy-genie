"use client";

import { useEffect, useState } from "react";

type Cart = {
  restaurant: { name: string } | null;
  items: { dish_id: string; name: string; quantity: number; subtotal: number }[];
  total: number;
  eta_minutes: number | null;
  warning: string | null;
};

type Order = {
  order_id: string;
  status: string;
  restaurant: string;
  total: number;
  items: { name: string; quantity: number }[];
};

const STAGES = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

async function load<T>(url: string): Promise<T | null> {
  const response = await fetch(url).catch(() => null);
  return response?.ok ? response.json() : null;
}

export function SidePanel({ reload }: { reload: number }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const moving = order !== null && !["DELIVERED", "CANCELLED"].includes(order.status);

  useEffect(() => {
    load<Cart>("/api/cart").then(setCart);
    load<Order>("/api/orders/latest").then(setOrder);
  }, [reload]);

  // While food is on the way, ask for the new status every 5 seconds
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => load<Order>("/api/orders/latest").then(setOrder), 5000);
    return () => clearInterval(timer);
  }, [moving]);

  return (
    <aside className="max-h-[40dvh] space-y-6 overflow-y-auto border-t border-gray-500/30 p-4 md:max-h-none md:border-l md:border-t-0">
      <section>
        <h2 className="mb-2 font-bold">Your cart</h2>
        {!cart?.restaurant ? (
          <p className="text-sm opacity-70">The cart is empty.</p>
        ) : (
          <div className="space-y-1 text-sm">
            <p className="opacity-70">{cart.restaurant.name}</p>
            {cart.items.map((item) => (
              <p key={item.dish_id} className="flex justify-between gap-3">
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span>₹{item.subtotal}</span>
              </p>
            ))}
            <p className="flex justify-between border-t border-gray-500/30 pt-2 font-bold">
              <span>Total</span>
              <span>₹{cart.total}</span>
            </p>
            <p className="opacity-70">Arrives in about {cart.eta_minutes} minutes</p>
            {cart.warning && <p className="text-amber-600">{cart.warning}</p>}
          </div>
        )}
      </section>

      {order && (
        <section>
          <h2 className="mb-2 font-bold">Latest order</h2>
          <p className="text-sm opacity-70">
            {order.restaurant} · ₹{order.total}
          </p>
          <p className="text-sm">
            {order.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")}
          </p>
          {order.status === "CANCELLED" ? (
            <p className="mt-2 text-sm text-red-500">Cancelled</p>
          ) : (
            <ol className="mt-2 space-y-1 text-sm">
              {STAGES.map((stage, index) => {
                const reached = index <= STAGES.indexOf(order.status);
                return (
                  <li key={stage} className={reached ? "font-semibold" : "opacity-40"}>
                    {reached ? "●" : "○"} {stage.replaceAll("_", " ").toLowerCase()}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}
    </aside>
  );
}