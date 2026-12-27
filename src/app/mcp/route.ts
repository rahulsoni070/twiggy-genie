import { createMcpHandler } from "@modelcontextprotocol/server";
import { createServer } from "@/lib/mcp";
import { getProfile, getUser } from "@/lib/session";

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta name="viewport" content="width=device-width" />
    <title>Twiggy Genie for AI apps</title>
  </head>
  <body style="margin: 0; min-height: 100vh; display: grid; place-items: center; background: #ffc629; color: #2b1608; font: 18px/1.6 sans-serif">
    <main style="max-width: 32rem; padding: 1.5rem">
      <h1 style="line-height: 1.2">🧞 This address is for AI apps</h1>
      <p>It is working. AI assistants use it to order food with Twiggy's 8 MCP tools, so there is nothing to see in a browser.</p>
      <p>
        <a style="color: inherit" href="https://github.com/rahulsoni070/twiggy-genie#connect-your-own-ai-app">See how to connect your AI app</a>
        or <a style="color: inherit" href="/">go to the food app</a>.
      </p>
    </main>
  </body>
</html>`;

// AI apps use POST. The MCP rules say that GET must answer 405, so we do,
// but a person who opens this address in a browser also sees an explanation
export function GET() {
  return new Response(PAGE, {
    status: 405,
    headers: { "content-type": "text/html; charset=utf-8", allow: "POST" },
  });
}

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