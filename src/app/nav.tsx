"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeButton } from "./theme-button";
import { WeatherBadge } from "./weather-badge";

const LINKS = [
  { href: "/food", label: "Order food" },
  { href: "/chat", label: "Ask Genie" },
  { href: "/profile", label: "Profile" },
];

// The yellow bar at the top of every page after login
export function Nav() {
  const path = usePathname();

  return (
    <header className="border-b-2 border-ink bg-haldi">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="font-display text-xl font-extrabold">
          🧞 <span className="max-sm:sr-only">Twiggy Genie</span>
        </Link>
        <nav className="flex items-center gap-1">
          <WeatherBadge />
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={`rounded-xl px-2 py-1.5 font-semibold transition-colors max-[380px]:text-sm sm:px-4 ${
                path === href ? "bg-ink text-haldi" : "hover:bg-white"
              }`}
            >
              {label}
            </Link>
          ))}
          <ThemeButton />
        </nav>
      </div>
    </header>
  );
}