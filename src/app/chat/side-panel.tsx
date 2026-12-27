"use client";

import { useEffect, useState } from "react";

type Cart = {
  restaurant: { name: string } | null;
  items: { dish_id: string; name: string; quantity: number; subtotal: number }[];
  total: number;
  eta_minutes: number | null;
  warning: string | null;
};

type Bill = Cart & { confirmation_id: string; address: string };

type Order = {
  order_id: string;
  status: string;
  can_cancel: boolean;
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
  const [bill, setBill] = useState<Bill | null>(null);
  const [askAgain, setAskAgain] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const moving = order !== null && !["DELIVERED", "CANCELLED"].includes(order.status);

  useEffect(() => {
    load<Cart>("/api/cart").then((latest) => {
      setCart(latest);
      setBill(null);
      setAskAgain(false);
    });
    load<Order>("/api/orders/latest").then(setOrder);
  }, [reload]);

  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => load<Order>("/api/orders/latest").then(setOrder), 5000);
    return () => clearInterval(timer);
  }, [moving]);

  async function send<T>(url: string, method: string, body?: object): Promise<T | null> {
    setBusy(true);
    setError("");
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body && JSON.stringify(body),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    setBusy(false);
    if (response?.ok) return data;
    setError(data?.error ?? "Something went wrong. Please try again.");
    return null;
  }

  async function setQuantity(dishId: string, quantity: number) {
    const latest = await send<Cart>("/api/cart", "POST", {
      dish_id: dishId,
      quantity,
      mode: "set",
    });
    if (latest) setCart(latest);
  }

  async function placeOrder() {
    if (!bill) return;
    if (bill.warning && !askAgain) return setAskAgain(true);

    const placed = await send("/api/orders", "POST", {
      confirmation_id: bill.confirmation_id,
      confirmed_over_limit: askAgain,
    });
    setBill(null);
    setAskAgain(false);
    if (!placed) return;
    setCart(null);
    setOrder(await load<Order>("/api/orders/latest"));
  }

  async function cancel() {
    if (!order) return;
    await send(`/api/orders/${order.order_id}`, "DELETE");
    setOrder(await load<Order>("/api/orders/latest"));
  }

  const smallButton = "size-7 rounded-full border border-gray-500/50 disabled:opacity-40";
  const bigButton =
    "mt-3 w-full rounded-lg bg-green-700 p-3 font-bold text-white disabled:opacity-50";

  return (
    <aside className="max-h-[40dvh] space-y-6 overflow-y-auto border-t border-gray-500/30 p-4 md:max-h-none md:border-l md:border-t-0">
      <section>
        <h2 className="mb-2 font-bold">Your cart</h2>
        {!cart?.restaurant ? (
          <p className="text-sm opacity-70">The cart is empty.</p>
        ) : (
          <div className="space-y-2 text-sm">
            <p className="opacity-70">{cart.restaurant.name}</p>
            {cart.items.map((item) => (
              <div key={item.dish_id}>
                <p>{item.name}</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(item.dish_id, item.quantity - 1)}
                    disabled={busy || bill !== null}
                    aria-label={`One less ${item.name}`}
                    className={smallButton}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    onClick={() => setQuantity(item.dish_id, item.quantity + 1)}
                    disabled={busy || bill !== null}
                    aria-label={`One more ${item.name}`}
                    className={smallButton}
                  >
                    +
                  </button>
                  <span className="ml-auto">₹{item.subtotal}</span>
                </div>
              </div>
            ))}
            <p className="flex justify-between border-t border-gray-500/30 pt-2 font-bold">
              <span>Total</span>
              <span>₹{cart.total}</span>
            </p>
            <p className="opacity-70">Arrives in about {cart.eta_minutes} minutes</p>
            {cart.warning && <p className="text-amber-600">{cart.warning}</p>}

            {!bill ? (
              <button
                onClick={async () => setBill(await send<Bill>("/api/orders/preview", "POST"))}
                disabled={busy}
                className={bigButton}
              >
                Review order
              </button>
            ) : (
              <div className="rounded-lg bg-gray-500/10 p-3">
                <p>Deliver to: {bill.address}</p>
                <p>Pay ₹{bill.total} on delivery</p>
                {askAgain && (
                  <p role="alert" className="mt-2 font-semibold text-amber-600">
                    {bill.warning}. Are you sure?
                  </p>
                )}
                <button onClick={placeOrder} disabled={busy} className={bigButton}>
                  {askAgain ? "Yes, I am sure" : `Place order · ₹${bill.total}`}
                </button>
                <button
                  onClick={() => {
                    setBill(null);
                    setAskAgain(false);
                  }}
                  className="mt-2 w-full underline"
                >
                  Change the cart
                </button>
              </div>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-500">
            {error}
          </p>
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
          {order.can_cancel && (
            <button onClick={cancel} disabled={busy} className="mt-2 text-sm text-red-500 underline">
              Cancel order
            </button>
          )}
        </section>
      )}
    </aside>
  );
}