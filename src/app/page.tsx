import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6 py-20">
      <h1 className="text-5xl font-bold">Twiggy Genie</h1>
      <p className="mt-4 text-xl">
        Order food by chatting. Genie checks your diet, allergies and budget
        before anything is ordered.
      </p>
      <Link
        href="/login"
        className="mt-8 inline-block rounded-lg bg-orange-600 px-6 py-3 font-bold text-white"
      >
        Get started
      </Link>
    </main>
  );
}