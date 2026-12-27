"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/food", label: "Order food" },
  { href: "/chat", label: "Ask Genie" },
  { href: "/profile", label: "Profile" },
];

export function Nav() {
  const path = usePathname();

  return (
    <nav className="flex gap-1 text-sm">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className={`rounded-full px-3 py-2 ${
            path === href ? "bg-orange-600 font-semibold text-white" : "hover:bg-gray-500/15"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}