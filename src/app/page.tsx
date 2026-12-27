import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/session";
import { CUISINE_STYLES } from "./cuisines";
import { ThemeButton } from "./theme-button";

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

// A plate with one bowl for each cuisine, placed in a circle. Every bowl is a link
function Thali() {
  return (
    <div className="thali">
      {CUISINE_STYLES.map(({ name, icon, color }, index) => {
        const angle = (index / CUISINE_STYLES.length) * 2 * Math.PI - Math.PI / 2;
        return (
          <Link
            key={name}
            href={`/food?cuisine=${encodeURIComponent(name)}`}
            className="bowl"
            style={{
              left: `${(50 + 35 * Math.cos(angle)).toFixed(2)}%`,
              top: `${(50 + 35 * Math.sin(angle)).toFixed(2)}%`,
              backgroundColor: color,
            }}
          >
            <span className="text-3xl sm:text-5xl">{icon}</span>
            <span className="absolute -bottom-2 rounded-lg border-2 border-ink bg-white px-1.5 text-xs font-bold whitespace-nowrap sm:text-sm">
              {name}
            </span>
          </Link>
        );
      })}
      <Link
        href="/chat"
        className="bowl bg-haldi text-center"
        style={{ left: "50%", top: "50%", width: "30%" }}
      >
        <span className="font-display leading-tight font-extrabold sm:text-xl">
          <span className="block text-4xl sm:text-6xl">🧞</span>
          Ask Genie
        </span>
      </Link>
    </div>
  );
}

// Visitors see Log in and Sign up. A logged-in user sees their first name
async function AccountButtons() {
  const user = await getUser();
  if (user) {
    return (
      <Link href="/profile" className="btn btn-white">
        Hi, {user.name.split(" ")[0]}
      </Link>
    );
  }
  return (
    <>
      <Link href="/login" className="btn btn-white">
        Log in
      </Link>
      <Link href="/signup" className="btn btn-red">
        Sign up
      </Link>
    </>
  );
}

export default function Home() {
  return (
    <main>
      <section className="overflow-hidden bg-haldi">
        <div className="mx-auto max-w-7xl px-4 pb-20">
          <header className="flex items-center justify-between py-4">
            <p className="font-display text-xl font-extrabold">
              🧞 <span className="max-[440px]:sr-only">Twiggy Genie</span>
            </p>
            <div className="flex min-h-11 items-center gap-3 whitespace-nowrap">
              <ThemeButton />
              <Suspense>
                <AccountButtons />
              </Suspense>
            </div>
          </header>

          <div className="grid items-center gap-12 pt-8 md:grid-cols-2">
            <div>
              <h1 className="text-5xl text-balance lg:text-7xl">Say what you feel like eating.</h1>
              <p className="mt-5 max-w-md text-xl">
                Genie finds a dish that fits your diet, budget and time, shows you the bill, and
                orders when you say yes. Type it, say it, or pick a bowl.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/chat" className="btn btn-red px-7 py-3 text-lg">
                  Ask Genie
                </Link>
                <Link href="/food" className="btn btn-white px-7 py-3 text-lg">
                  See restaurants
                </Link>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[540px]">
              <Thali />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <h2 className="max-w-2xl text-4xl text-balance lg:text-5xl">
          The AI can suggest. Only the server can order.
        </h2>
        <dl className="mt-10 grid gap-6 md:grid-cols-3">
          {RULES.map(({ title, text }) => (
            <div key={title} className="card p-6 text-lg">
              <dt className="font-display text-2xl leading-tight font-bold">{title}</dt>
              <dd className="mt-3">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 md:grid-cols-2">
          <div>
            <h2 className="text-4xl text-haldi">For developers: order from your own AI app</h2>
            <p className="mt-3 max-w-lg text-lg">
              Twiggy is also an MCP server with 8 tools. Connect any AI assistant that supports MCP
              to this address, and it must follow the same safety rules.
            </p>
          </div>
          <div>
            <code className="block overflow-x-auto rounded-xl bg-white px-4 py-4 text-sm text-ink">
              https://twiggy-genie-three-ruby.vercel.app/mcp
            </code>
            <a href={`${GITHUB}#connect-your-own-ai-app`} className="btn mt-5">
              See how to connect
            </a>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-4 py-8">
        <p>A demo project. Restaurants, payments and deliveries are not real.</p>
        <a href={GITHUB} className="font-semibold underline hover:text-chilli">
          Code on GitHub
        </a>
      </footer>
    </main>
  );
}