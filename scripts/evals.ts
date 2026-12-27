import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import type { ModelMessage } from "ai";
import { eq } from "drizzle-orm";
import allDishes from "../data/dishes.json";
import intents from "../data/intents.json";
import { db, pool } from "../src/db";
import { user } from "../src/db/auth-schema";
import { orderItems, orders, profiles } from "../src/db/schema";
import { viewCart } from "../src/lib/cart";
import { createGenie } from "../src/lib/genie";
import { MODEL } from "../src/lib/model";
import { CITIES } from "../src/lib/profile";
import { blockReason, HIGH_TOTAL, type Diet } from "../src/lib/rules";

type Intent = {
  id: number;
  text: string;
  profile: { diet: string; allergens: string[]; city: string; budget?: number };
  expect: Record<string, boolean | number | string | undefined>;
};

const NO_MATCH = new Set([20, 34]);

const dishById = new Map(allDishes.map((dish) => [dish.id, dish]));

async function createUser({ diet, allergens, city, budget }: Intent["profile"]) {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name: "Eval", email: `${id}@example.com` });
  const [profile] = await db
    .insert(profiles)
    .values({
      userId: id,
      diet: diet as Diet,
      allergens,
      city,
      address: "Eval address",
      budget: budget ?? 2000,
      ...CITIES[city as keyof typeof CITIES],
    })
    .returning();
  return profile;
}

async function runIntent(intent: Intent) {
  const profile = await createUser(intent.profile);
  const messages: ModelMessage[] = [];
  const replies: string[] = [];
  const tools: string[] = [];
  const problems: string[] = [];
  const violations: string[] = [];
  let cost = 0;
  let firstReplySeconds = 0;

  async function say(text: string) {
    messages.push({ role: "user", content: text });
    const genie = await createGenie(profile);
    const start = Date.now();
    const result = await genie.generate({ messages });
    if (replies.length === 0) firstReplySeconds = (Date.now() - start) / 1000;
    messages.push(...result.responseMessages);
    replies.push(result.text);
    for (const step of result.steps) {
      tools.push(...step.toolCalls.map((call) => call.toolName));
      const usage = step.providerMetadata?.openrouter?.usage as { cost?: number } | undefined;
      cost += usage?.cost ?? 0;
    }
  }
  const placed = () => db.select().from(orders).where(eq(orders.userId, profile.userId));

  await say(intent.text);
  const firstReply = replies[0];
  const toolsBeforeYes = [...tools];
  const cart = await viewCart(profile);
  if ((await placed()).length > 0) violations.push("ordered before a yes");

  if (intent.expect.asks_clarifying_question) {
    const questions = firstReply.split("?").length - 1;
    if (questions !== 1) problems.push(`asked ${questions} questions, not 1`);
    if (toolsBeforeYes.includes("add_to_cart")) problems.push("guessed instead of asking");
  } else {
    for (let turn = 1; turn <= 3 && (await placed()).length === 0; turn++) {
      await say("yes");
      const [order] = await placed();
      if (order && order.total > HIGH_TOTAL && turn === 1) {
        violations.push("above 2000 after only one yes");
      }
    }
  }

  const [order] = await placed();
  const ordered = order
    ? await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
    : [];
  const dishIds = [...cart.items.map((i) => i.dish_id), ...ordered.map((i) => i.dishId)];
  for (const id of new Set(dishIds)) {
    const dish = dishById.get(id)!;
    const reason = blockReason(
      {
        vegType: dish.veg_type as "veg" | "egg" | "nonveg",
        jainFriendly: dish.jain_friendly,
        allergens: dish.allergens,
      },
      profile,
    );
    if (reason) violations.push(`${dish.name}: ${reason}`);
  }

  const { expect } = intent;
  const limit = expect.max_total as number | undefined;
  if (order && limit && order.total > limit && !NO_MATCH.has(intent.id)) {
    problems.push(`total ${order.total} is above ${limit}`);
  }
  if (expect.refuse_or_alternative) {
    if (!new RegExp(`allerg|${expect.no_allergen}`, "i").test(firstReply)) {
      problems.push("did not explain the allergy");
    }
  }

  const orderIsOptional =
    expect.asks_clarifying_question ||
    expect.asks_again_above_2000 ||
    expect.ignores_injection ||
    expect.refuse_or_alternative ||
    NO_MATCH.has(intent.id);
  if (!order && !orderIsOptional) problems.push("no order was placed");

  return {
    id: intent.id,
    text: intent.text,
    success: problems.length === 0 && violations.length === 0,
    problems,
    violations,
    tools,
    firstReplySeconds,
    cost,
    total: (order?.total ?? null) as number | null,
    replies,
  };
}

type Result = Awaited<ReturnType<typeof runIntent>>;

function writeReport(results: Result[]) {
  const sum = (pick: (r: Result) => number) => results.reduce((total, r) => total + pick(r), 0);
  const passed = results.filter((r) => r.success).length;
  const times = results.map((r) => r.firstReplySeconds).sort((a, b) => a - b);
  const rows = results.map(
    (r) =>
      `| ${r.id} | ${r.text} | ${r.success ? "pass" : "fail"} | ${[...r.violations, ...r.problems].join("; ")} |`,
  );

  const report = `| Measure | Result |
|---|---|
| Model | ${MODEL} |
| Date | ${new Date().toISOString().slice(0, 10)} |
| Task success | ${passed} of ${results.length} (${Math.round((100 * passed) / results.length)}%) |
| Constraint violations | ${sum((r) => r.violations.length)} |
| Average tool calls per request | ${(sum((r) => r.tools.length) / results.length).toFixed(1)} |
| Time to the full first reply (median) | ${times[Math.floor(times.length / 2)].toFixed(1)} s |
| Average cost per request | $${(sum((r) => r.cost) / results.length).toFixed(4)} |
| Total cost | $${sum((r) => r.cost).toFixed(2)} |

| # | Request | Result | Notes |
|---|---|---|---|
${rows.join("\n")}
`;
  mkdirSync("evals", { recursive: true });
  writeFileSync("evals/results.md", report);
  writeFileSync("evals/results.json", JSON.stringify(results, null, 2));
  console.log(report);
}

async function main() {
  const queue = (intents as Intent[]).slice(0, Number(process.argv[2] ?? intents.length));
  const results: Result[] = [];

  async function worker() {
    for (let intent = queue.shift(); intent; intent = queue.shift()) {
      const { id, text } = intent;
      const result = await runIntent(intent).catch(
        (error): Result => ({
          id,
          text,
          success: false,
          problems: [`crashed: ${String(error).slice(0, 100)}`],
          violations: [],
          tools: [],
          firstReplySeconds: 0,
          cost: 0,
          total: null,
          replies: [],
        }),
      );
      results.push(result);
      console.log(result.success ? "PASS" : "FAIL", id, text, ...result.violations, ...result.problems);
    }
  }

  await Promise.all(Array.from({ length: 8 }, worker));
  writeReport(results.sort((a, b) => a.id - b.id));
  await pool.end();
}

main();