import { listOrders } from "@/lib/orders";
import { getProfile, getUser } from "@/lib/session";

export const maxDuration = 60;
const OPEN_FOR = 50_000; // close before the limit. The browser connects again by itself
const CHECK_EVERY = 2_000;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// Pushes the user's orders to the page each time something changes (server-sent events)
export async function GET(request: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  const profile = await getProfile(user.id);
  if (!profile) return Response.json({ error: "Save your food profile first" }, { status: 400 });

  const text = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const end = Date.now() + OPEN_FOR;
      let sent = "";
      while (!request.signal.aborted && Date.now() < end) {
        const orders = await listOrders(profile);
        const now = JSON.stringify(orders);
        if (now !== sent) controller.enqueue(text.encode(`data: ${now}\n\n`));
        sent = now;

        // Nothing is on the way, so there is nothing more to push
        if (orders.every(({ status }) => status === "DELIVERED" || status === "CANCELLED")) break;
        await wait(CHECK_EVERY);
      }
      if (!request.signal.aborted) controller.close();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
  });
}