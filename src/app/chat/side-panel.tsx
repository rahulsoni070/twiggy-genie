"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InviteButton } from "../group/invite-button";
import { OrderList, useOrders, type Order } from "../orders/order-list";

type Cart = {
  restaurant: { name: string } | null;
  items: { dish_id: string; name: string; price: number; quantity: number; subtotal: number }[];
  total: number;
  eta_minutes: number | null;
  warning: string | null;
};

type Bill = Cart & { confirmation_id: string; address: string };

// The same cart with a new quantity, so the page can change before the server answers
function withQuantity(cart: Cart, dishId: string, quantity: number): Cart {
  const items = cart.items
    .map((item) =>
      item.dish_id === dishId ? { ...item, quantity, subtotal: item.price * quantity } : item,
    )
    .filter((item) => item.quantity > 0);
  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  return { ...cart, items, total, restaurant: items.length > 0 ? cart.restaurant : null };
}

const MAX_WAIT = 10_000; // a lost answer must never block the page

async function load<T>(url: string): Promise<T | null> {
  const signal = AbortSignal.timeout(MAX_WAIT);
  const response = await fetch(url, { signal }).catch(() => null);
  return response?.ok ? response.json().catch(() => null) : null;
}

type Props = { reload: number; onOrder?: (newest: Order) => void };

export function SidePanel({ reload, onOrder }: Props) {
  const [cart, setCart] = useState<Cart | null>(null);
  const { orders, moving, loadOrders } = useOrders(reload);
  const [bill, setBill] = useState<Bill | null>(null);
  const [askAgain, setAskAgain] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(""); // what we are waiting for, such as "review"
  const [open, setOpen] = useState(false); // only for phones and tablets
  const [sharing, setSharing] = useState(false); // friends can add dishes too
  const changes = useRef<Record<string, number>>({}); // quantities the server doesn't have yet
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef(Promise.resolve());
  const unsaved = useRef(false);
  const version = useRef(0); // grows with every change, so we can spot an old answer

  useEffect(() => {
    load<Cart>("/api/cart").then((latest) => {
      setCart(latest);
      setBill(null); // the cart may have changed, so an old bill is not valid
      setAskAgain(false);
    });
  }, [reload]);

  // While friends add dishes, load the cart every 4 seconds. Never two loads at once
  useEffect(() => {
    if (!sharing || bill) return;
    let loading = false;
    const timer = setInterval(async () => {
      if (loading) return;
      loading = true;
      const before = version.current;
      const latest = await load<Cart>("/api/cart");
      loading = false;
      // If the user changed something meanwhile, this answer is too old to show
      if (latest && !unsaved.current && before === version.current) setCart(latest);
    }, 4000);
    return () => clearInterval(timer);
  }, [sharing, bill]);

  // Tells the chat about the newest order, so it can show live news
  const newest = orders?.[0];
  useEffect(() => {
    if (newest) onOrder?.(newest);
  }, [newest, onOrder]);

  // Sends one change to the server. Returns the answer, or null if it was refused
  async function send<T>(url: string, method: string, body?: object): Promise<T | null> {
    setError("");
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(MAX_WAIT),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (response?.ok) return data;
    setError(data?.error ?? "Something went wrong. Please try again.");
    return null;
  }

  // Changes the number at once. The server gets it when the user stops clicking
  function setQuantity(dishId: string, quantity: number) {
    setCart((old) => old && withQuantity(old, dishId, quantity));
    changes.current[dishId] = quantity;
    unsaved.current = true;
    version.current++;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 300);
  }

  // Sends the new quantities, one save after another
  function save() {
    clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      const todo = Object.entries(changes.current);
      changes.current = {};
      if (todo.length === 0) return;

      let latest: Cart | null = null;
      for (const [dish_id, quantity] of todo) {
        latest = await send<Cart>("/api/cart", "POST", { dish_id, quantity, mode: "set" });
      }
      latest ??= await load<Cart>("/api/cart");
      // If the user clicked again, the next save brings the final cart
      if (Object.keys(changes.current).length > 0) return;
      setCart(latest);
      unsaved.current = false;
      version.current++;
    });
    return queue.current;
  }

  async function review() {
    setBusy("review");
    await save(); // the bill must have the latest quantities
    setBill(await send<Bill>("/api/orders/preview", "POST"));
    setBusy("");
  }

  async function placeOrder() {
    if (!bill) return;
    // Above the limit, the first click only asks a second time
    if (bill.warning && !askAgain) return setAskAgain(true);

    setBusy("place");
    const placed = await send("/api/orders", "POST", {
      confirmation_id: bill.confirmation_id,
      confirmed_over_limit: askAgain,
    });
    // Refused, or no answer: a friend changed the cart, or the order did go through
    setCart(placed ? null : await load<Cart>("/api/cart"));
    await loadOrders();
    setBill(null);
    setAskAgain(false);
    setBusy("");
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
                      disabled={busy === "review" || bill !== null}
                      aria-label={`One less ${item.name}`}
                      className={smallButton}
                    >
                      −
                    </button>
                    <span className="w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => setQuantity(item.dish_id, item.quantity + 1)}
                      disabled={busy === "review" || bill !== null}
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
              {!bill && <InviteButton onInvite={() => setSharing(true)} />}
              {cart.warning && <p className="font-semibold text-chilli">{cart.warning}</p>}

              {!bill ? (
                <button onClick={review} disabled={busy === "review"} className="btn w-full py-3">
                  {busy === "review" ? "Preparing your bill..." : "Review order"}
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
                    disabled={busy === "place"}
                    className="btn btn-green w-full py-3"
                  >
                    {busy === "place"
                      ? "Placing your order..."
                      : askAgain
                        ? "Yes, I am sure"
                        : `Place order for ₹${bill.total}`}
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

        {orders && orders.length > 0 && (
          <section>
            <h2 className="mb-3 text-2xl">Your orders</h2>
            <OrderList orders={orders.slice(0, 5)} onChange={loadOrders} openFirst />
            <Link href="/orders" className="btn btn-white mt-4 w-full">
              See all orders
            </Link>
          </section>
        )}
      </aside>
    </>
  );
}
