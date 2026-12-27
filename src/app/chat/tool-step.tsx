import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";

const LABELS: Record<string, string> = {
  search_restaurants: "Searching restaurants",
  get_menu: "Reading the menu",
  add_to_cart: "Updating the cart",
  view_cart: "Checking the cart",
  preview_order: "Preparing the bill",
  place_order: "Placing the order",
  track_order: "Tracking the order",
  cancel_order: "Cancelling the order",
};

export function ToolStep({ part }: { part: ToolUIPart | DynamicToolUIPart }) {
  const name = getToolName(part);
  const refused =
    part.state === "output-error" ||
    part.state === "output-denied" ||
    (part.state === "output-available" &&
      (part.output as { isError?: boolean })?.isError === true);
  const done = refused || part.state === "output-available";

  return (
    <details className="my-1 text-sm opacity-80">
      <summary className="cursor-pointer">
        {refused ? "⛔" : done ? "✅" : "⏳"} {LABELS[name] ?? name}
      </summary>
      <pre className="max-h-60 overflow-auto rounded-lg bg-gray-500/10 p-3 text-xs">
        {JSON.stringify({ tool: name, input: part.input, output: part.output }, null, 2)}
      </pre>
    </details>
  );
}