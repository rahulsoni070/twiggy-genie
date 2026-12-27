"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import { authClient } from "@/lib/auth-client";

// A public account for visitors. The same login is in the README
const DEMO = { email: "demo@example.com", password: "twiggy-demo-2026" };

export default function LoginPage() {
  const [isNew, setIsNew] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Runs a login or sign-up, then opens the next page
  async function enter(
    work: Promise<{ error: { message?: string } | null }>,
    nextPage: string,
  ) {
    setError("");
    setLoading(true);
    const result = await work;
    if (result.error) {
      setLoading(false);
      setError(result.error.message ?? "Something went wrong. Try again.");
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
        <div className="card mt-4 p-6 shadow-[0_8px_0_var(--color-ink)]">
          <h1 className="mb-6 text-3xl">{isNew ? "Create your account" : "Welcome back"}</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isNew && (
              <label className="block font-semibold">
                Name
                <input name="name" required className="field mt-1 font-normal" />
              </label>
            )}
            <label className="block font-semibold">
              Email
              <input name="email" type="email" required className="field mt-1 font-normal" />
            </label>
            <label className="block font-semibold">
              Password
              <input
                name="password"
                type="password"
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

            <button disabled={loading} className="btn w-full py-3 text-lg">
              {loading ? "Please wait..." : isNew ? "Sign up" : "Log in"}
            </button>
          </form>

          <button
            onClick={() => setIsNew(!isNew)}
            className="mt-5 w-full font-semibold underline hover:text-chilli"
          >
            {isNew ? "I already have an account" : "I need an account"}
          </button>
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