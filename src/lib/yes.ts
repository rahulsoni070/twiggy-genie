import type { ModelMessage } from "ai";

const YES = /^\s*(yes|yeah|yep|yup|haan|han|ha|ji|ok|okay|sure|confirm|go ahead|place it|kar do)\b/i;

export function whyNotPlace(
  input: { confirmation_id?: string; confirmed_over_limit?: boolean },
  messages: ModelMessage[],
): string | null {
  const last = messages.findLastIndex((message) => message.role === "user");
  if (last === -1) return "The user has not said anything yet.";

  const content = messages[last].content;
  const text =
    typeof content === "string"
      ? content
      : content.map((part) => (part.type === "text" ? part.text : "")).join(" ");
  const before = JSON.stringify(messages.slice(0, last));

  const billAt = input.confirmation_id ? before.indexOf(input.confirmation_id) : -1;
  if (billAt === -1) return "Show the bill from preview_order first, then wait for a yes.";
  if (!YES.test(text)) return "The user did not say yes. Ask them.";

  if (input.confirmed_over_limit && before.lastIndexOf("Not placed:") < billAt) {
    return "The user has not confirmed the high total yet. Ask them.";
  }
  return null;
}