import { createAgentUIStreamResponse, isToolUIPart, type UIMessage } from "ai";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { chatUsage } from "@/db/schema";
import { createGenie } from "@/lib/genie";
import { getProfile, getUser } from "@/lib/session";

export const maxDuration = 60;
const MESSAGES_PER_DAY = 60;

// Counts this message and returns today's total, so nobody can use up our AI credit
async function countMessage(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const [usage] = await db
    .insert(chatUsage)
    .values({ userId, day, messages: 1 })
    .onConflictDoUpdate({
      target: [chatUsage.userId, chatUsage.day],
      set: { messages: sql`${chatUsage.messages} + 1` },
    })
    .returning();
  return usage.messages;
}

// If the user pressed Stop while a tool was running, that tool has no result.
// The model refuses such a chat, so we leave the unfinished tool out
function withoutUnfinishedTools(messages: UIMessage[]) {
  return messages
    .map((message) => ({
      ...message,
      parts: message.parts.filter(
        (part) => !isToolUIPart(part) || part.state.startsWith("output-"),
      ),
    }))
    .filter((message) => message.parts.some((part) => part.type !== "step-start"));
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return new Response("Please log in.", { status: 401 });
  const profile = await getProfile(user.id);
  if (!profile) return new Response("Save your food profile first.", { status: 400 });

  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.messages) || JSON.stringify(body.messages).length > 500_000) {
    return new Response("Please start a new chat.", { status: 400 });
  }
  if ((await countMessage(user.id)) > MESSAGES_PER_DAY) {
    return new Response("You reached today's message limit. Come back tomorrow.", { status: 429 });
  }

  return createAgentUIStreamResponse({
    agent: await createGenie(profile),
    uiMessages: withoutUnfinishedTools(body.messages),
    abortSignal: request.signal,
    onError: (error) => {
      console.error(error);
      return "Genie had a problem. Please try again.";
    },
  });
}