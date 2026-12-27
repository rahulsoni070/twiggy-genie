# Twiggy Genie

Order food by clicking, chatting or speaking, or from any AI assistant that supports MCP. The server checks your diet, allergies and budget before anything is ordered.

- **Live app:** https://twiggy-genie-three-ruby.vercel.app
- **MCP endpoint:** https://twiggy-genie-three-ruby.vercel.app/mcp
- **Design and trade-offs:** [ARCHITECTURE.md](ARCHITECTURE.md)

Built for India AI Open 2026, AI Engineer track, Build level.

## Try it

**Demo login:** `demo@example.com` / `twiggy-demo-2026` (vegetarian, peanut allergy, Bengaluru). You can also sign up with any email.

**Ask Genie:** send these messages one after another.

1. `something spicy under 300 in 30 minutes`
2. `make it two`
3. `yes`

Genie shows each tool it uses, and the cart updates on the right (on a phone, tap the cart button). After the order, the chat shows live news until delivery, 5 minutes later. Click the microphone to speak instead (Chrome, Edge or Safari).

**Order food:** search, use the filters, open a full menu, and order with buttons. **Profile > My orders** shows your last 50 orders. Dishes you can't eat are grey, with the reason.

**Order with friends:** add a dish, click **Order with friends** in the cart, and open the link in another browser. Friends need no account. They add dishes, only you can order, and everyone can follow the food.

## Connect your own AI app

**1. Get a test token.** This creates a new user with the profile you send.

```bash
curl -X POST https://twiggy-genie-three-ruby.vercel.app/api/eval/token \
  -H "content-type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

- `diet`: `veg`, `jain`, `eggetarian` or `nonveg`
- `allergens`: any of `dairy`, `gluten`, `soy`, `peanut`, `tree_nut`, `egg`, `shellfish`
- `city`: Bengaluru, Delhi, Mumbai, Pune, Chennai or Hyderabad

**2. Use it as a bearer token** with the Streamable HTTP transport:

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "https://twiggy-genie-three-ruby.vercel.app/mcp",
      "headers": { "Authorization": "Bearer YOUR_TOKEN" }
    }
  }
}
```

Tested with MCP Inspector and the official TypeScript SDK clients, on both the 2025 and 2026 versions of the protocol.

| Tool | What it does |
|---|---|
| `search_restaurants` | Finds safe, open restaurants and dishes in the user's city |
| `get_menu` | Shows one full menu and marks blocked dishes |
| `add_to_cart` | Adds, changes or removes a dish |
| `view_cart` | Shows the cart |
| `preview_order` | Returns the bill and a confirmation id |
| `place_order` | Needs that confirmation id |
| `track_order` | Shows the order status |
| `cancel_order` | Cancels before cooking starts |

## Run it on your computer

You need Node.js 22 or newer and a Postgres database (I use Neon).

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Fill in `.env` before `db:migrate`:

| Name | Value |
|---|---|
| `DATABASE_URL` | Your Postgres address |
| `BETTER_AUTH_SECRET` | Output of `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `OPENROUTER_API_KEY` | Key for the live model |
| `GEMINI_API_KEY` | Optional. If set, Genie uses Gemini instead, for free testing |

```bash
npm test                       # unit tests for the safety rules
GEMINI_API_KEY= npm run evals  # 40 sample requests on the live model, about $0.13
```

## Feature status

| Feature | Status |
|---|---|
| Sign up, login, food profile | Done |
| Search with cuisine, veg, price, rating, spice and delivery time filters | Done in the API, in MCP and on the web page |
| Menus, cart, orders, order status simulator, closed restaurants blocked | Done |
| MCP server: 8 tools, typed inputs and outputs, one token per user | Done |
| Genie: multi-turn edits, one clarifying question, bill and "yes" before ordering | Done |
| Guardrails in server code: allergens, diet, second yes above ₹2,000 or above budget | Done |
| Evals on 40 sample requests | Done |
| Streaming replies with a visible tool trace | Done |
| Usual orders, from the last 3 orders | Done |
| Live order tracking in the chat | Done. The server pushes each change with server-sent events (SSE) |
| My orders page, order numbers, day and night colours, phone layout | Done |
| Bonus: voice in and out | Done |
| Bonus: Hinglish | Done |
| Bonus: suggestions for the time of day and the weather | Done. The weather comes from Open-Meteo |
| Bonus: group orders from a shared link | Done. Friends need no account, and only the host can order |

## Eval results

The script acts as a customer. It sends each request, answers "yes", and checks every dish against the original dataset. Full table: [evals/results.md](evals/results.md).

| Measure | Result |
|---|---|
| Model | Claude Haiku 5.5, the same as the live site |
| Task success | 39 of 40 (98%) |
| Constraint violations | 0 |
| Average tool calls per request | 4.4 |
| Time to the full first reply (median) | 4.6 s |
| Average cost per request | $0.0035 |

The sample file has 40 requests but only 13 different texts, used with different users.

**What I learned from failures.** The first full run scored 26 of 40, with 0 constraint violations.

- Genie often listed many options instead of choosing one, so "yes" did not lead to an order. I changed the instructions to pick the single best match and show the bill.
- My marking was also wrong in places. It demanded an order even when refusing was correct, or when the city had no such dish. I fixed the marking.
- I also changed the model, from Gemini 3.8 Flash to a cheaper one, so the two scores are not a pure before and after comparison.

**The failure left**

- Request 10 asks for Chinese food with a soy allergy. Genie said that it found no open vegetarian Chinese restaurant in Hyderabad and offered other cuisines, but it did not mention the soy allergy.
- Two earlier runs on the same model scored 38, with different failures each time. The model does not answer the same way each time, so the score can move a little.

## Known limits

- "No listed allergens" means that none of the 7 tracked allergens is listed. If a restaurant's data is wrong, the app can't know.
- Our server can't hear the user say yes inside another AI app. It makes sure that an order matches a fresh preview, and Genie also checks the "yes" in code.
- Voice uses the browser's own speech service, so quality depends on the browser.
- Payment, restaurants and riders are simulated.

## AI usage log

I used AI heavily in this project.

| Where | How I used AI |
|---|---|
| Planning | Claude Code helped me break the brief into steps and choose the stack |
| Code | Claude Code wrote most of the code. I added it file by file, ran it, and asked questions until I understood it |
| Design | I chose the yellow theme and asked for the scooter tracking, the order list and night mode. Claude Code researched, wrote and tested them |
| Debugging | I tested the app and reported problems with screenshots, such as the Stop button also sending a message. Claude Code found the causes and suggested fixes |
| Testing | Claude Code helped write the unit tests and the eval script, ran the final 40 requests, and tested the live site |
| Documents | Claude Code drafted this README and ARCHITECTURE.md, and I reviewed them |
| Inside the app | Genie uses a language model through OpenRouter |