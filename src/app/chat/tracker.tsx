const STOPS = [
  { status: "PLACED", icon: "🧾", text: "Order placed" },
  { status: "ACCEPTED", icon: "👍", text: "Restaurant accepted" },
  { status: "PREPARING", icon: "🍳", text: "Cooking your food" },
  { status: "OUT_FOR_DELIVERY", icon: "📦", text: "On the way to you" },
  { status: "DELIVERED", icon: "🏠", text: "Delivered. Enjoy!" },
];

const ROW = 3.5; // the height of one stop, in rem

// A road from top to bottom. The scooter waits at each stop until the status changes
export function Tracker({ status }: { status: string }) {
  const now = STOPS.findIndex((stop) => stop.status === status);
  const left = STOPS.length - 1 - now;

  return (
    <div className="mt-3">
      <p className="font-semibold" aria-live="polite">
        {left === 0 ? "Your food is here" : `${left} ${left === 1 ? "step" : "steps"} left`}
      </p>

      <ol className="relative mt-2">
        {/* The road, and the green part that is already done */}
        <li
          aria-hidden
          className="absolute left-5 w-1 -translate-x-1/2 bg-ink/20"
          style={{ top: `${ROW / 2}rem`, height: `${ROW * (STOPS.length - 1)}rem` }}
        />
        <li
          aria-hidden
          className="absolute left-5 w-1 -translate-x-1/2 bg-leaf transition-[height] duration-1000"
          style={{ top: `${ROW / 2}rem`, height: `${ROW * now}rem` }}
        />

        {STOPS.map(({ status, icon, text }, index) => (
          <li
            key={status}
            aria-current={index === now ? "step" : undefined}
            className="relative flex items-center gap-4"
            style={{ height: `${ROW}rem` }}
          >
            <span
              className={`mx-1 grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink ${
                index < now ? "bg-leaf font-bold text-white" : "bg-white"
              }`}
            >
              {index < now ? "✓" : icon}
            </span>
            <span
              className={
                index === now ? "font-display text-lg font-bold" : index > now ? "opacity-60" : ""
              }
            >
              {text}
            </span>
          </li>
        ))}

        <li
          aria-hidden
          className="absolute left-0 grid size-10 place-items-center rounded-full border-2 border-ink bg-haldi text-xl transition-[top] duration-1000"
          style={{ top: `${ROW * now + (ROW - 2.5) / 2}rem` }}
        >
          {/* The scooter emoji looks left, so we flip it */}
          <span className="-scale-x-100">🛵</span>
        </li>
      </ol>
    </div>
  );
}