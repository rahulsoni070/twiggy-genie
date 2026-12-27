"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Tracker } from "../chat/tracker";

export type Order = {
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

const NEWS: Record<string, string> = {
  PLACED: "is placed",
  ACCEPTED: "is accepted by the restaurant",
  PREPARING: "is being cooked",
  OUT_FOR_DELIVERY: "is on the way to you",
  DELIVERED: "is delivered. Enjoy!",
  CANCELLED: "is cancelled",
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

export function isMoving({ status }: Order) {
  return status !== "DELIVERED" && status !== "CANCELLED";
}

// Loads the orders. While food is on the way, the server pushes every change
export function useOrders(reload = 0) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const moving = orders?.some(isMoving) ?? false;

  function loadOrders() {
    return fetch("/api/orders")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((latest: Order[]) => {
        setOrders(latest);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }

  useEffect(() => {
    loadOrders();
  }, [reload]);

  useEffect(() => {
    if (!moving) return;
    const stream = new EventSource("/api/orders/stream");
    stream.onmessage = (event) => setOrders(JSON.parse(event.data));
    // The browser connects again by itself, except after a server error
    stream.onerror = () => {
      if (stream.readyState !== EventSource.CLOSED) return;
      setTimeout(() => setTries((count) => count + 1), 5000);
    };
    return () => stream.close();
  }, [moving, tries]);

  return { orders, moving, failed, loadOrders };
}

// One line in the chat that changes live with the order
export function LiveOrder({ order }: { order: Order }) {
  return (
    <p
      role="status"
      className="inline-flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-4 py-2 font-semibold"
    >
      <span
        className={`size-3 shrink-0 rounded-full ${isMoving(order) ? "animate-pulse bg-chilli" : "bg-leaf"}`}
      />
      <span>
        🛵 Your order {shortId(order.order_id)} {NEWS[order.status]}
      </span>
    </p>
  );
}

type ListProps = { orders: Order[]; onChange: () => Promise<void>; openFirst?: boolean };

export function OrderList({ orders, onChange, openFirst = false }: ListProps) {
  const [cancelling, setCancelling] = useState("");
  const [error, setError] = useState("");

  async function cancel(orderId: string) {
    setCancelling(orderId);
    setError("");
    const response = await fetch(`/api/orders/${orderId}`, { method: "DELETE" }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok) setError(data?.error ?? "Could not cancel. Please try again.");
    await onChange();
    setCancelling("");
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="card p-3 font-semibold text-chilli">
          {error}
        </p>
      )}
      {orders.map((order, index) => (
        <details key={order.order_id} open={openFirst && index === 0} className="card group">
          <summary className="flex list-none items-center justify-between gap-2 rounded-2xl p-4 hover:bg-haldi-soft">
            <span className="flex-1">
              <span className="block font-display text-lg font-bold">
                {shortId(order.order_id)}
              </span>
              <span className="text-sm">
                {shortTime(order.placed_at)}, ₹{order.total}
              </span>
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
              {order.restaurant}
            </p>
            {order.status !== "CANCELLED" && <Tracker status={order.status} />}
            {order.can_cancel && (
              <button
                onClick={() => cancel(order.order_id)}
                disabled={cancelling === order.order_id}
                className="btn btn-white mt-3 w-full py-1.5 text-chilli"
              >
                {cancelling === order.order_id ? "Cancelling..." : "Cancel order"}
              </button>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}

// Everything on the My orders page
export function AllOrders() {
  const { orders, failed, loadOrders } = useOrders();

  if (!orders) {
    return failed ? (
      <button onClick={loadOrders} className="btn">
        Could not load your orders. Try again
      </button>
    ) : (
      <p className="animate-pulse">Finding your orders...</p>
    );
  }
  if (orders.length === 0) {
    return (
      <div className="card p-6">
        <p className="mb-4">You have no orders yet.</p>
        <Link href="/food" className="btn">
          Order food
        </Link>
      </div>
    );
  }

  const now = orders.filter(isMoving);
  const past = orders.filter((order) => !isMoving(order));
  return (
    <div className="space-y-8">
      {now.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl">Coming to you now</h2>
          <OrderList orders={now} onChange={loadOrders} openFirst />
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl">Past orders</h2>
          <OrderList orders={past} onChange={loadOrders} />
        </section>
      )}
    </div>
  );
}