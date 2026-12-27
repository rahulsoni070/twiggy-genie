"use client";

import { useChat } from "@ai-sdk/react";
import { getToolName, isToolUIPart } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";
import { isMoving, LiveOrder, type Order } from "../orders/order-list";
import { MicButton, speak, stopSpeaking, VoiceBars } from "./mic-button";
import { SidePanel } from "./side-panel";
import { ToolStep } from "./tool-step";

const IDEAS = [
  { icon: "🌶️", text: "Something spicy under ₹300 in 30 minutes" },
  { icon: "🥗", text: "Mujhe kuch halka khana hai" },
  { icon: "⭐", text: "Order my usual" },
];

type Props = { name: string; weather: string | null };

export function Chat({ name, weather }: Props) {
  const ideas = weather ? [...IDEAS, { icon: "🌦️", text: "Something for this weather" }] : IDEAS;
  const [text, setText] = useState("");
  const [slow, setSlow] = useState(false);
  const [voiceProblem, setVoiceProblem] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [liveOrder, setLiveOrder] = useState<Order>();
  const usedVoice = useRef(false);
  const { messages, setMessages, sendMessage, regenerate, status, stop, error } = useChat({
    // If the user spoke, Genie answers aloud too
    onFinish: ({ message, isAbort, isError }) => {
      if (!usedVoice.current || isAbort || isError) return;
      const reply = message.parts.map((part) => (part.type === "text" ? part.text : "")).join(" ");
      speak(reply, setSpeaking);
    },
  });
  const bottom = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages, status, liveOrder?.status]);

  // Show an order from the moment it moves until the user sees that it arrived
  const showOrder = useCallback((order: Order) => {
    setLiveOrder((old) =>
      isMoving(order) || old?.order_id === order.order_id ? order : undefined,
    );
  }, []);

  // If Genie needs more than 15 seconds, tell the user what they can do
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 15_000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  // The last message, if Genie has not answered it
  const unanswered = messages.at(-1)?.role === "user" ? messages.at(-1) : undefined;

  function send(message: string, byVoice = false) {
    if (busy || !message.trim()) return;
    usedVoice.current = byVoice;
    stopSpeaking();
    // A new message replaces an unanswered one, so Genie never reads both as one
    if (unanswered) setMessages(messages.slice(0, -1));
    sendMessage({ text: message });
    setText("");
  }

  // Stops Genie. A message without an answer goes back into the text box
  function cancel() {
    stop();
    if (!unanswered) return;
    const old = unanswered.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
    setMessages(messages.slice(0, -1));
    setText((typed) => typed || old);
  }

  // The side panel loads again each time a tool finishes
  const finishedTools = messages
    .flatMap((message) => message.parts)
    .filter((part) => isToolUIPart(part) && part.state === "output-available").length;

  const lastTool = messages.at(-1)?.parts.filter(isToolUIPart).at(-1);
  const waitingForYes =
    !busy &&
    messages.at(-1)?.role === "assistant" &&
    lastTool !== undefined &&
    ["preview_order", "place_order"].includes(getToolName(lastTool)) &&
    !JSON.stringify(lastTool.output ?? "").includes("order_id");

  return (
    <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-rows-[1fr_auto] lg:grid-cols-[1fr_360px] lg:grid-rows-1">
      <main className="flex min-h-0 min-w-0 flex-col p-4">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pb-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="py-6">
              <p className="text-7xl">🧞</p>
              <h1 className="mt-4 text-4xl">Hi {name}! What would you like to eat?</h1>
              {weather && <p className="mt-2 text-lg">It is {weather} right now.</p>}
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {ideas.map((idea) => (
                  <button
                    key={idea.text}
                    onClick={() => send(idea.text)}
                    className="btn btn-white justify-start gap-3 text-left sm:flex-col sm:items-start sm:p-5"
                  >
                    <span className="text-3xl">{idea.icon}</span>
                    {idea.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "text-right" : ""}>
              {message.parts.map((part, index) => {
                if (isToolUIPart(part)) return <ToolStep key={index} part={part} />;
                if (part.type !== "text" || !part.text.trim()) return null;
                return (
                  <p
                    key={index}
                    data-from={message.role}
                    className={`my-1 inline-block max-w-[85%] rounded-2xl border-2 border-ink px-4 py-2 text-left whitespace-pre-wrap ${
                      message.role === "user" ? "bg-haldi font-semibold" : "bg-white"
                    }`}
                  >
                    {part.text.replaceAll("**", "").trim()}
                  </p>
                );
              })}
            </div>
          ))}

          {status === "submitted" && (
            <p>
              <span className="inline-block animate-bounce text-3xl">🧞</span> Genie is thinking...
            </p>
          )}
          {slow && (
            <p className="font-semibold">
              This is taking longer than usual. You can wait, or press Stop and try again.
            </p>
          )}
          {error && (
            <p role="alert" className="font-semibold text-chilli">
              {/fetch|network|load failed/i.test(error.message)
                ? "The connection was lost."
                : error.message || "Something went wrong."}{" "}
              <button onClick={() => regenerate()} className="underline">
                Try again
              </button>
            </p>
          )}
          {waitingForYes && (
            <button onClick={() => send("Yes")} className="btn btn-green mb-2 px-8">
              Yes
            </button>
          )}
          {voiceProblem && (
            <p role="alert" className="font-semibold text-chilli">
              {voiceProblem}
            </p>
          )}
          {liveOrder && <LiveOrder order={liveOrder} />}
          <div ref={bottom} />
        </div>

        {messages.length > 0 && !busy && (
          <button
            onClick={() => setMessages([])}
            className="mb-2 self-start text-sm font-semibold underline hover:text-chilli"
          >
            Start a new chat
          </button>
        )}

        {speaking && (
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-white">
            <VoiceBars />
            <p className="flex-1">Genie is speaking</p>
            <button onClick={stopSpeaking} className="font-semibold underline hover:text-haldi">
              Stop voice
            </button>
          </div>
        )}

        <form
          className="relative mb-1 flex items-center gap-1 rounded-2xl border-2 border-ink bg-white p-1.5 shadow-[0_4px_0_var(--color-ink)]"
          onSubmit={(event) => {
            event.preventDefault();
            send(text);
          }}
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={500}
            aria-label="Message to Genie"
            placeholder="Tell Genie what you want to eat"
            className="min-w-0 flex-1 rounded-xl px-3 py-2.5"
          />
          <MicButton
            disabled={busy}
            onText={(spoken) => send(spoken, true)}
            onProblem={setVoiceProblem}
          />
          {/* The keys make React build a new button. Without them, one click on Stop also sends */}
          {busy ? (
            <button key="stop" type="button" onClick={cancel} className="btn btn-white py-2.5">
              Stop
            </button>
          ) : (
            <button key="send" className="btn btn-red py-2.5">
              Send
            </button>
          )}
        </form>
      </main>

      <SidePanel reload={finishedTools} onOrder={showOrder} />
    </div>
  );
}