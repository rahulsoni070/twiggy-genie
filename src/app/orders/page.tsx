import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile, getUser } from "@/lib/session";
import { Nav } from "../nav";
import { NoProfile } from "../no-profile";
import { AllOrders } from "./order-list";

export default function OrdersPage() {
  return (
    <>
      <Nav />
      <Suspense fallback={<p className="p-6">Finding your orders...</p>}>
        <OrdersForUser />
      </Suspense>
    </>
  );
}

async function OrdersForUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!(await getProfile(user.id))) return <NoProfile />;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-4xl">My orders</h1>
      <AllOrders />
    </main>
  );
}