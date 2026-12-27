import Link from "next/link";

export function NoProfile() {
  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl">What can you eat?</h1>
        <p className="mt-2 mb-6">Genie needs your diet and allergies before it can order.</p>
        <Link href="/profile" className="btn">
          Save your food profile first
        </Link>
      </div>
    </main>
  );
}
