import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "@/lib/mcp";
import { getProfile, getUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) {
    return Response.json(
      { error: "Send a valid token: Authorization: Bearer <token>" },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
    );
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return Response.json({ error: "Save your food profile first" }, { status: 403 });
  }

  return createMcpHandler(() => createServer(profile)).fetch(request);
}