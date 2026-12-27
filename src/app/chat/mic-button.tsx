"use client";

import { useEffect, useRef, useState } from "react";

// The parts of the browser's speech recognition that we use
type Recognition = {
  lang: string;
  onresult: (event: { results: { transcript: string }[][] }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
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

// Reads Genie's reply aloud
export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  const speech = new SpeechSynthesisUtterance(text.replace(/₹(\d+)/g, "$1 rupees"));
  speech.lang = "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

type Props = {
  disabled: boolean;
  onText: (text: string) => void;
  onProblem: (problem: string) => void;
};

export function MicButton({ disabled, onText, onProblem }: Props) {
  const recognition = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);

  // Stop listening when Genie starts to work, or when the user leaves the page
  useEffect(() => {
    if (disabled) recognition.current?.abort();
    return () => recognition.current?.abort();
  }, [disabled]);

  function click() {
    if (listening) return recognition.current?.abort();
    onProblem("");
    stopSpeaking();

    const browser = window as unknown as SpeechWindow;
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) return onProblem("Voice works in Chrome, Edge and Safari. Please type instead.");

    const listener = new Speech();
    listener.lang = "en-IN"; // understands Indian English and most Hinglish
    listener.onresult = (event) => onText(event.results[0][0].transcript);
    listener.onerror = ({ error }) => {
      if (error !== "aborted") onProblem(PROBLEMS[error] ?? "Voice didn't work. Please type instead.");
    };
    listener.onend = () => setListening(false);
    recognition.current = listener;
    listener.start();
    setListening(true);
  }

  return (
    <button
      type="button"
      onClick={click}
      disabled={disabled}
      aria-label={listening ? "Stop listening" : "Speak your order"}
      className={`rounded-full border px-4 disabled:opacity-40 ${
        listening ? "animate-pulse border-red-600 bg-red-600" : "border-gray-500/50"
      }`}
    >
      🎤
    </button>
  );
}