const STAGES = [
  { status: "PLACED", text: "Order placed" },
  { status: "ACCEPTED", text: "The restaurant said yes" },
  { status: "PREPARING", text: "Your food is cooking" },
  { status: "OUT_FOR_DELIVERY", text: "Your food is on the way" },
  { status: "DELIVERED", text: "Delivered. Enjoy!" },
];

// A scooter that rides from the restaurant to your home as the status changes
export function Tracker({ status }: { status: string }) {
  const stage = STAGES.findIndex((one) => one.status === status);
  const percent = (stage / (STAGES.length - 1)) * 100;

  return (
    <div className="mt-3">
      <p className="font-display text-lg font-bold" aria-live="polite">
        {STAGES[stage]?.text}
      </p>
      <div className="mt-2 flex items-end gap-1 text-2xl" aria-hidden>
        <span>🏪</span>
        <div className="relative h-10 flex-1 border-b-4 border-dashed border-ink">
          {/* The scooter emoji looks left, so we flip it */}
          <span
            className="absolute bottom-0 -translate-x-1/2 -scale-x-100 transition-[left] duration-1000"
            style={{ left: `${10 + percent * 0.8}%` }}
          >
            🛵
          </span>
        </div>
        <span>🏠</span>
      </div>
      <p className="mt-1 text-sm">
        Step {stage + 1} of {STAGES.length}
      </p>
    </div>
  );
}