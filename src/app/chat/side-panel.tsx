"use client";

import { useEffect, useState } from "react";
import { Tracker } from "./tracker";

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
  placed_at: string;
  items: { name: string; quantity: number }[];
};

const STATUS_TEXT: Record<string, string> = {
  PLACED: "Placed",
  ACCEPTED: "Accepted",
  PREPARING: "Cooking",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  DELIVERED: "bg-leaf text-white",
  CANCELLED: "bg-ink/10 text-chilli",
};

// "3056676d-1c2e-..." is too long to read, so people see #3056676D
function shortId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

function shortTime(time: string) {
  return new Date(time).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

async function load<T>(url: string): Promise<T | null> {
  const response = await fetch(url).catch(() => null);
  return response?.ok ? response.json() : null;
}

export function SidePanel({ reload }: { reload: number }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bill, setBill] = useState<Bill | null>(null);
  const [askAgain, setAskAgain] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false); // only for phones and tablets
  const moving = orders.some(({ status }) => !["DELIVERED", "CANCELLED"].includes(status));

  function loadOrders() {
    return load<Order[]>("/api/orders").then((latest) => {
      if (latest) setOrders(latest);
    });
  }

  useEffect(() => {
    load<Cart>("/api/cart").then((latest) => {
      setCart(latest);
      setBill(null); // the cart may have changed, so an old bill is not valid
      setAskAgain(false);
    });
    loadOrders();
  }, [reload]);

  // While food is on the way, ask for the new status every 5 seconds
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(loadOrders, 5000);
    return () => clearInterval(timer);
  }, [moving]);

  // Sends one change to the server. Returns the answer, or null if it was refused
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
    // Above the limit, the first click only asks a second time
    if (bill.warning && !askAgain) return setAskAgain(true);

    const placed = await send("/api/orders", "POST", {
      confirmation_id: bill.confirmation_id,
      confirmed_over_limit: askAgain,
    });
    setBill(null);
    setAskAgain(false);
    if (!placed) return;
    setCart(null);
    await loadOrders();
  }

  async function cancel(orderId: string) {
    await send(`/api/orders/${orderId}`, "DELETE");
    await loadOrders();
  }

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const smallButton =
    "size-9 rounded-lg border-2 border-ink bg-haldi font-bold hover:bg-white disabled:opacity-40";

  return (
    <>
      {/* On a laptop the cart is always open. On a phone or tablet this button opens it */}
      <button
        onClick={() => setOpen(true)}
        className={`btn mx-4 mb-4 justify-between py-3 text-lg lg:hidden ${count ? "btn-green" : ""}`}
      >
        <span>🛒 {count ? `${count} in cart, ₹${cart?.total}` : "Cart is empty"}</span>
        <span>{count ? "View cart" : moving ? "🛵 Track order" : "Open"}</span>
      </button>
      {open && (
        <button
          onClick={() => setOpen(false)}
          aria-label="Close the cart"
          className="fixed inset-0 z-20 bg-ink/60 lg:hidden"
        />
      )}

      <aside
        className={`space-y-6 overflow-y-auto border-ink bg-haldi p-4 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:mx-auto max-lg:max-h-[88dvh] max-lg:max-w-lg max-lg:rounded-t-3xl max-lg:border-2 lg:border-x-2 ${
          open ? "" : "max-lg:hidden"
        }`}
      >
        <button
          onClick={() => setOpen(false)}
          className="btn btn-white mx-auto flex px-4 py-1 lg:hidden"
        >
          ✕ Close
        </button>
        <section className="bill">
          <h2 className="mb-3 text-center text-2xl">Your cart</h2>
          {!cart?.restaurant ? (
            <p className="text-center">Nothing here yet. Add a dish, or ask Genie.</p>
          ) : (
            <div className="space-y-3">
              <p className="border-y-2 border-dashed border-ink/40 py-1 text-center font-semibold">
                {cart.restaurant.name}
              </p>
              {cart.items.map((item) => (
                <div key={item.dish_id}>
                  <p className="font-semibold">{item.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      onClick={() => setQuantity(item.dish_id, item.quantity - 1)}
                      disabled={busy || bill !== null}
                      aria-label={`One less ${item.name}`}
                      className={smallButton}
                    >
                      −
                    </button>
                    <span className="w-6 text-center">{item.quantity}</span>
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
              <p className="flex justify-between border-t-2 border-dashed border-ink/40 pt-2 font-display text-2xl font-extrabold">
                <span>Total</span>
                <span>₹{cart.total}</span>
              </p>
              <p>Arrives in about {cart.eta_minutes} minutes</p>
              {cart.warning && <p className="font-semibold text-chilli">{cart.warning}</p>}

              {!bill ? (
                <button
                  onClick={async () => setBill(await send<Bill>("/api/orders/preview", "POST"))}
                  disabled={busy}
                  className="btn w-full py-3"
                >
                  Review order
                </button>
              ) : (
                <div className="space-y-3">
                  <p>
                    Deliver to {bill.address}. Pay ₹{bill.total} on delivery.
                  </p>
                  {askAgain && (
                    <p role="alert" className="font-semibold text-chilli">
                      {bill.warning}. Are you sure?
                    </p>
                  )}
                  <button
                    onClick={placeOrder}
                    disabled={busy}
                    className="btn btn-green w-full py-3"
                  >
                    {askAgain ? "Yes, I am sure" : `Place order for ₹${bill.total}`}
                  </button>
                  <button
                    onClick={() => {
                      setBill(null);
                      setAskAgain(false);
                    }}
                    className="w-full font-semibold underline hover:text-chilli"
                  >
                    Change the bill
                  </button>
                </div>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 font-semibold text-chilli">
              {error}
            </p>
          )}
        </section>

        {orders.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-2xl">Your orders</h2>
            {/* The newest order is open. Click an older one to open it */}
            {orders.map((order, index) => (
              <details key={order.order_id} open={index === 0} className="card group">
                <summary className="flex list-none items-center justify-between gap-2 rounded-2xl p-4 hover:bg-haldi-soft">
                  <span className="flex-1">
                    <span className="block font-display text-lg font-bold">
                      {shortId(order.order_id)}
                    </span>
                    <span className="text-sm">{shortTime(order.placed_at)}</span>
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-sm font-semibold ${STATUS_COLORS[order.status] ?? "bg-haldi"}`}
                  >
                    {STATUS_TEXT[order.status]}
                  </span>
                  <span aria-hidden className="transition-transform group-open:rotate-180">
                    ▼
                  </span>
                </summary>
                <div className="px-4 pb-4">
                  <p>
                    {order.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")} from{" "}
                    {order.restaurant}, ₹{order.total}
                  </p>
                  {order.status !== "CANCELLED" && <Tracker status={order.status} />}
                  {order.can_cancel && (
                    <button
                      onClick={() => cancel(order.order_id)}
                      disabled={busy}
                      className="btn btn-white mt-3 w-full py-1.5 text-chilli"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </details>
            ))}
          </section>
        )}
      </aside>
    </>
  );
}