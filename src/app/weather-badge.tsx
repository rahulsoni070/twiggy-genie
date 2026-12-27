"use client";

import { useEffect, useState } from "react";

// The weather in the user's city, for the bar at the top. Shows nothing if we can't get it
export function WeatherBadge() {
  const [text, setText] = useState("");

  // Next.js runs this again each time a page is shown, so a new city appears at once
  useEffect(() => {
    fetch("/api/weather")
      .then((response) => response.json())
      .then(({ city, weather }) => setText(weather ? `🌡️ ${weather} in ${city}` : ""))
      .catch(() => {});
  }, []);

  if (!text) return null;
  return <p className="px-3 text-sm font-semibold whitespace-nowrap max-md:hidden">{text}</p>;
}
