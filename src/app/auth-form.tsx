"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import { authClient } from "@/lib/auth-client";

// A public account for visitors. The same login is in the README
const DEMO = { email: "demo@example.com", password: "twiggy-demo-2026" };

const TABS = [
  { href: "/login", label: "Log in", forNew: false },
  { href: "/signup", label: "Sign up", forNew: true },
];

type Result = { error: { message?: string } | null };

// The form on both the login page and the sign-up page
export function AuthForm({ isNew }: { isNew: boolean }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Runs a login or a sign-up, then opens the next page
  async function enter(work: Promise<Result>, nextPage: string) {
    setError("");
    setLoading(true);
    const result = await work.catch(() => ({
      error: { message: "The connection was lost. Please try again." },
    }));
    if (result.error) {
      setLoading(false);
      setError(result.error.message ?? "Something went wrong. Please try again.");
      return;
    }
    // A full page load, so nothing from an earlier user stays in the browser
    window.location.href = nextPage;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    if (isNew) {
      const name = String(form.get("name"));
      enter(authClient.signUp.email({ name, email, password }), "/profile");
    } else {
      enter(authClient.signIn.email({ email, password }), "/food");
    }
  }

  return (
    <main className="grid flex-1 place-items-center bg-haldi p-4">
      <div className="w-full max-w-md">
        <Link href="/" className="font-display text-xl font-extrabold">
          🧞 Twiggy Genie
        </Link>

        <div className="card mt-4 overflow-hidden shadow-[0_8px_0_var(--color-ink)]">
          <nav className="grid grid-cols-2 border-b-2 border-ink text-center font-display text-lg font-bold">
            {TABS.map(({ href, label, forNew }) => (
              <Link
                key={href}
                href={href}
                aria-current={forNew === isNew ? "page" : undefined}
                className={`py-3 transition-colors ${
                  forNew === isNew ? "bg-ink text-haldi" : "hover:bg-haldi-soft"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <h1 className="text-3xl">{isNew ? "Create your account" : "Welcome back"}</h1>
            {isNew && (
              <label className="block font-semibold">
                Name
                <input name="name" autoComplete="name" required className="field mt-1 font-normal" />
              </label>
            )}
            <label className="block font-semibold">
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className="field mt-1 font-normal"
              />
            </label>
            <label className="block font-semibold">
              Password {isNew && "(8 characters or more)"}
              <input
                name="password"
                type="password"
                autoComplete={isNew ? "new-password" : "current-password"}
                minLength={8}
                required
                className="field mt-1 font-normal"
              />
            </label>

            {error && (
              <p role="alert" className="font-semibold text-chilli">
                {error}
              </p>
            )}

            <button disabled={loading} className="btn btn-red w-full py-3 text-lg">
              {loading ? "Please wait..." : isNew ? "Create account" : "Log in"}
            </button>
          </form>
        </div>

        <button
          onClick={() => enter(authClient.signIn.email(DEMO), "/food")}
          disabled={loading}
          className="btn btn-white mt-6 w-full"
        >
          Just looking? Use the demo account
        </button>
      </div>
    </main>
  );
}