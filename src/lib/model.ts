import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { openrouter } from "@openrouter/ai-sdk-provider";
const googleKey = process.env.GEMINI_API_KEY;

export const MODEL = googleKey ? "gemini-3.1-flash-lite" : "anthropic/claude-haiku-5.5";

export const model = googleKey
  ? createOpenAICompatible({
      name: "google",
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: googleKey,
    })(MODEL)
  : openrouter(MODEL, { usage: { include: true }, reasoning: { effort: "low" } });