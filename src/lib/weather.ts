const KEEP_FOR = 30 * 60_000;
const saved = new Map<string, { text: string; at: number }>();

// The numbers are the weather codes of the World Meteorological Organization
function sky(code: number) {
  if (code >= 95) return "stormy";
  if (code >= 51) return "raining";
  if (code >= 45) return "foggy";
  if (code >= 2) return "cloudy";
  return "clear";
}

// The weather now, such as "21°C and clear", from Open-Meteo (free, no key).
// If it can't answer in 2 seconds, Genie works without it
export async function weatherNow({ lat, lng }: { lat: number; lng: number }) {
  const place = `latitude=${lat}&longitude=${lng}`;
  const old = saved.get(place);
  if (old && Date.now() - old.at < KEEP_FOR) return old.text;

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${place}&current=temperature_2m,weather_code`,
      { signal: AbortSignal.timeout(2_000) },
    );
    const { current } = await response.json();
    const text = `${Math.round(current.temperature_2m)}°C and ${sky(current.weather_code)}`;
    saved.set(place, { text, at: Date.now() });
    return text;
  } catch {
    return null;
  }
}
