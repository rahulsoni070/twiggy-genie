"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const inputStyle = "w-full rounded-lg border border-gray-400 bg-transparent p-3";

export default function LoginPage() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const result = isNew
      ? await authClient.signUp.email({
          name: String(form.get("name")),
          email,
          password,
        })
      : await authClient.signIn.email({ email, password });

    setLoading(false);
    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Try again.");
      return;
    }
    router.push("/profile");
  }

  return (
    <main className="mx-auto w-full max-w-md p-6">
      <h1 className="mb-6 text-3xl font-bold">
        {isNew ? "Create your account" : "Welcome back"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isNew && (
          <label className="block">
            Name
            <input name="name" required className={inputStyle} />
          </label>
        )}
        <label className="block">
          Email
          <input name="email" type="email" required className={inputStyle} />
        </label>
        <label className="block">
          Password
          <input
            name="password"
            type="password"
            minLength={8}
            required
            className={inputStyle}
          />
        </label>

        {error && <p role="alert" className="text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-orange-600 p-3 font-bold text-white disabled:opacity-50"
        >
          {loading ? "Please wait..." : isNew ? "Sign up" : "Log in"}
        </button>
      </form>

      <button onClick={() => setIsNew(!isNew)} className="mt-4 underline">
        {isNew ? "I already have an account" : "I need an account"}
      </button>
    </main>
  );
}