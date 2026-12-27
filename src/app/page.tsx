import Link from "next/link";

const GITHUB = "https://github.com/rahulsoni070/twiggy-genie";

const RULES = [
  {
    title: "Your allergies come first",
    text: "Dishes with your allergens, or outside your diet, can't be added to the cart. Not by you, and not by the AI.",
  },
  {
    title: "Nothing is ordered without a yes",
    text: "You always see the bill first. Each bill works once and expires after 10 minutes.",
  },
  {
    title: "Big orders are asked twice",
    text: "Above ₹2,000, or above your own budget, the order waits for a second yes.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6">
      <header className="flex items-center justify-between py-6">
        <p className="text-lg font-bold">🧞 Twiggy Genie</p>
        <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-gray-500/15">
          Sign up or log in
        </Link>
      </header>

      <section className="grid items-center gap-12 py-12 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="text-5xl font-bold tracking-tight text-balance md:text-6xl">
            Say what you feel like eating.
          </h1>
          <p className="mt-6 max-w-md text-lg opacity-80">
            Genie finds a dish that fits your diet, budget and time, shows you the bill, and orders
            when you say yes. Type it, say it, or tap it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/chat" className="rounded-full bg-orange-600 px-6 py-3 font-bold text-white hover:bg-orange-700">
              Ask Genie
            </Link>
            <Link href="/food" className="rounded-full border border-gray-500/50 px-6 py-3 font-bold hover:border-orange-600">
              See restaurants
            </Link>
          </div>
        </div>

        <div className="space-y-3 rounded-3xl bg-orange-500/10 p-6" aria-label="Example chat">
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-orange-600 px-4 py-2 text-white">
            something spicy under 300, in 30 minutes
          </p>
          <div className="w-fit max-w-[85%] rounded-2xl bg-background px-4 py-3">
            <p>
              Mysore Masala Dosa from Sweet Corner 85. It&apos;s ₹272 and arrives in about 18
              minutes. Shall I order it?
            </p>
          </div>
          <p className="ml-auto w-fit rounded-2xl bg-orange-600 px-4 py-2 text-white">yes</p>
          <div className="w-fit max-w-[85%] rounded-2xl bg-background px-4 py-3">
            <p>Done! Your order is placed. ✅</p>
          </div>
        </div>
      </section>

      <section className="border-t border-gray-500/30 py-16">
        <h2 className="max-w-xl text-3xl font-bold text-balance">
          The AI can suggest. Only the server can order.
        </h2>
        <dl className="mt-8 grid gap-8 md:grid-cols-3">
          {RULES.map(({ title, text }) => (
            <div key={title}>
              <dt className="font-bold">{title}</dt>
              <dd className="mt-2 opacity-80">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-gray-500/30 py-16">
        <h2 className="text-3xl font-bold">Use it from your own AI app</h2>
        <p className="mt-4 max-w-xl opacity-80">
          Twiggy is also an MCP server with 8 tools, so other AI assistants can order with the same
          safety rules.
        </p>
        <code className="mt-6 block w-fit max-w-full overflow-x-auto rounded-xl bg-gray-500/15 px-4 py-3 text-sm">
          https://twiggy-genie-three-ruby.vercel.app/mcp
        </code>
        <a href={`${GITHUB}#connect-your-own-ai-app`} className="mt-4 inline-block underline">
          How to get a token and connect
        </a>
      </section>

      <footer className="flex flex-wrap justify-between gap-4 border-t border-gray-500/30 py-8 text-sm opacity-70">
        <p>A demo project. Restaurants, payments and deliveries are not real.</p>
        <a href={GITHUB} className="underline">
          Code on GitHub
        </a>
      </footer>
    </main>
  );
}