"use client";

import { useEffect, useRef, useState } from "react";

// The parts of the browser's speech recognition that we use
type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<{ transcript: string }[]> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const PROBLEMS: Record<string, string> = {
  "not-allowed": "Please allow the microphone in your browser, then try again.",
  "no-speech": "I didn't hear anything. Please try again.",
};

// Reads Genie's reply aloud, and tells the page when the voice starts and ends
export function speak(text: string, onChange: (speaking: boolean) => void) {
  if (!("speechSynthesis" in window)) return;
  const clean = text.replaceAll("*", "").replace(/₹(\d+)/g, "$1 rupees");
  const speech = new SpeechSynthesisUtterance(clean);
  speech.lang = "en-IN";
  speech.onstart = () => onChange(true);
  speech.onend = () => onChange(false);
  speech.onerror = () => onChange(false);
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

// Moving bars, shown while somebody is speaking
export function VoiceBars() {
  return (
    <span className="voice-bars" aria-hidden>
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

type Props = {
  disabled: boolean;
  onText: (text: string) => void;
  onProblem: (problem: string) => void;
};

export function MicButton({ disabled, onText, onProblem }: Props) {
  const recognition = useRef<Recognition | null>(null);
  const words = useRef("");
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");

  // Stops without sending
  function cancel() {
    words.current = "";
    recognition.current?.abort();
  }

  // Also cancel when Genie starts to work, or when the user leaves the page
  useEffect(() => {
    if (disabled) cancel();
    return cancel;
  }, [disabled]);

  function start() {
    onProblem("");
    stopSpeaking();

    const browser = window as unknown as SpeechWindow;
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) return onProblem("Voice works in Chrome, Edge and Safari. Please type instead.");

    words.current = "";
    setHeard("");
    const listener = new Speech();
    listener.lang = "en-IN"; // understands Indian English and most Hinglish
    listener.interimResults = true; // show the words while the user is still speaking
    listener.onresult = ({ results }) => {
      words.current = Array.from(results, (result) => result[0].transcript).join(" ");
      setHeard(words.current);
    };
    listener.onerror = ({ error }) => {
      if (error !== "aborted")
        onProblem(PROBLEMS[error] ?? "Voice didn't work. Please type instead.");
    };
    // The browser stops by itself after a pause. Then we send the words
    listener.onend = () => {
      setListening(false);
      if (words.current.trim()) onText(words.current);
    };
    recognition.current = listener;
    listener.start();
    setListening(true);
  }

  if (listening) {
    return (
      <div className="absolute inset-0 z-10 flex items-center gap-3 rounded-2xl bg-ink px-3 text-white">
        <VoiceBars />
        <p role="status" className="min-w-0 flex-1 truncate">
          {heard || "Listening..."}
        </p>
        <button
          type="button"
          onClick={cancel}
          aria-label="Cancel voice"
          className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-white text-lg hover:bg-chilli"
        >
          ✕
        </button>
        <button
          type="button"
          onClick={() => recognition.current?.stop()}
          aria-label="Send voice"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-haldi text-lg font-bold text-ink hover:bg-white"
        >
          ✓
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={start}
      disabled={disabled}
      aria-label="Speak your order"
      className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-haldi disabled:opacity-40"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden
      >
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
    </button>
  );
}