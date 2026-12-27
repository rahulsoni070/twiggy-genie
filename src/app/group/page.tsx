import Link from "next/link";
import { Suspense } from "react";
import { GroupMenu } from "./group-menu";

type Props = { searchParams: Promise<{ code?: string }> };

// Friends open this page from the shared link. They don't need an account
export default function GroupPage({ searchParams }: Props) {
  return (
    <>
      <header className="border-b-2 border-ink bg-haldi px-4 py-3">
        <Link href="/" className="font-display text-xl font-extrabold">
          🧞 Twiggy Genie
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <Suspense fallback={<p>Opening the group order...</p>}>
          <Group searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Group({ searchParams }: Props) {
  const { code = "" } = await searchParams;
  return <GroupMenu code={code} />;
}
