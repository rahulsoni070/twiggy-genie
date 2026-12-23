import { z } from "zod";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { auth } from "@/lib/auth";
import { CITIES, ProfileInput } from "@/lib/profile";


const EvalInput = ProfileInput.omit({ address: true }).extend({
  allergens: ProfileInput.shape.allergens.default([]),
  budget: ProfileInput.shape.budget.default(2000),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = EvalInput.safeParse(body);
  if (!input.success) {
    return Response.json(
      { error: "Invalid profile", details: z.flattenError(input.error) },
      { status: 400 },
    );
  }

  const { token, user } = await auth.api.signUpEmail({
    body: {
      name: "Test user",
      email: `eval-${crypto.randomUUID()}@example.com`,
      password: crypto.randomUUID(),
    },
  });

  const { city } = input.data;
  await db.insert(profiles).values({
    userId: user.id,
    ...input.data,
    address: `${city} city centre`,
    ...CITIES[city],
  });

  return Response.json({ token });
}