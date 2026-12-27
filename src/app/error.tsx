"use client";

import Link from "next/link";

// Next.js shows this page when something on the server fails
export default function ErrorPage() {
  return (
    <main className="grid flex-1 place-items-center bg-haldi p-6 text-center">
      <div>
        <p className="text-7xl">🧞</p>
        <h1 className="mt-4 text-3xl">Genie lost the connection</h1>
        <p className="mt-2 mb-6">Your cart and orders are safe. Please try again.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <button onClick={() => window.location.reload()} className="btn btn-red">
            Try again
          </button>
          <Link href="/" className="btn btn-white">
            Go to the home page
          </Link>
        </div>
      </div>
    </main>
  );
}