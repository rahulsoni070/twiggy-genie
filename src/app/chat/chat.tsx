"use client";

import { useChat } from "@ai-sdk/react";
import { getToolName, isToolUIPart } from "ai";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SidePanel } from "./side-panel";
import { ToolStep } from "./tool-step";

const IDEAS = [
  "Something spicy under ₹300 in 30 minutes",
  "Mujhe kuch halka khana hai",
  "Order my usual",
];

export function Chat({ name, facts }: { name: string; facts: string[] }) {
  const [text, setText] = useState("");
  const { messages, sendMessage, status, stop, error } = useChat();
  const bottom = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  function send(message: string) {
    if (busy || !message.trim()) return;
    sendMessage({ text: message });
    setText("");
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
    <div className="mx-auto grid h-dvh w-full max-w-6xl md:grid-cols-[1fr_320px]">
      <main className="flex min-h-0 flex-col p-4">
        <header className="flex items-center justify-between border-b border-gray-500/30 pb-3">
          <div>
            <h1 className="text-xl font-bold">Twiggy Genie</h1>
            <p className="text-sm opacity-70">{facts.join(" · ")}</p>
          </div>
          <Link href="/profile" className="text-sm underline">
            Profile
          </Link>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p>Hi {name}! What would you like to eat?</p>
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  onClick={() => send(idea)}
                  className="mr-2 rounded-full border border-gray-500/40 px-4 py-2 text-sm hover:border-orange-500"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "text-right" : ""}>
              {message.parts.map((part, index) => {
                if (isToolUIPart(part)) return <ToolStep key={index} part={part} />;
                if (part.type !== "text" || !part.text) return null;
                return (
                  <p
                    key={index}
                    className={`my-1 inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-left ${
                      message.role === "user" ? "bg-orange-600 text-white" : "bg-gray-500/15"
                    }`}
                  >
                    {part.text}
                  </p>
                );
              })}
            </div>
          ))}

          {status === "submitted" && <p className="animate-pulse opacity-70">Genie is thinking...</p>}
          {error && (
            <p role="alert" className="text-red-500">
              {error.message || "Something went wrong. Please try again."}
            </p>
          )}
          {waitingForYes && (
            <button
              onClick={() => send("Yes")}
              className="rounded-full bg-green-700 px-5 py-2 font-semibold text-white"
            >
              Yes
            </button>
          )}
          <div ref={bottom} />
        </div>

        <form
          className="flex gap-2"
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
            className="min-w-0 flex-1 rounded-full border border-gray-500/50 bg-transparent px-4 py-3"
          />
          {busy ? (
            <button type="button" onClick={stop} className="rounded-full border px-5">
              Stop
            </button>
          ) : (
            <button className="rounded-full bg-orange-600 px-5 font-semibold text-white">Send</button>
          )}
        </form>
      </main>

      <SidePanel reload={finishedTools} />
    </div>
  );
}