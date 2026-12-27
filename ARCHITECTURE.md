# Architecture

## The big picture

```mermaid
flowchart LR
  A[Any AI app] -->|bearer token| M["/mcp: 8 tools"]
  B[Browser] -->|typed or spoken message| C["/api/chat: Genie"]
  B -->|buttons| R["/api: REST"]
  C -->|same tools, same process| M
  C --> L[Language model]
  M --> S[Shop code]
  R --> S
  S --> G[Safety rules]
  S --> D[(Postgres)]
```

There is one copy of the shop logic. The buttons, Genie and outside AI apps all call the same functions, so the safety rules are the same everywhere.

| File | Job |
|---|---|
| `src/lib/rules.ts` | Safety rules, spending limits, travel time, order status |
| `src/lib/catalog.ts` | Search and menus |
| `src/lib/cart.ts` | Cart |
| `src/lib/orders.ts` | Preview, place, track and cancel |
| `src/lib/mcp.ts` | The 8 MCP tools |
| `src/lib/genie.ts` | The agent and its instructions |
| `src/lib/yes.ts` | Checks that the user really said yes |
| `src/lib/group.ts` | Signed links for group orders |
| `src/lib/weather.ts` | The weather now, from Open-Meteo |
| `src/app/food` | Order page with buttons |
| `src/app/chat` | Chat, voice, cart and tracking |
| `src/app/orders` | My orders page, and the order list that every page uses |
| `src/app/api/orders/stream` | Pushes order changes to the page |
| `scripts/evals.ts` | Tests Genie with the sample requests |

## How an order is placed

```mermaid
sequenceDiagram
  participant U as User
  participant G as Genie
  participant S as Server
  U->>G: something spicy under 300
  G->>S: search_restaurants
  S-->>G: safe dishes only
  G->>S: add_to_cart
  G->>S: preview_order
  S-->>G: bill and confirmation id
  G-->>U: ₹272. Shall I order?
  U->>G: yes
  G->>S: place_order with the id
  S-->>G: PLACED
```

`place_order` works only if the confirmation id:

1. exists and belongs to this user,
2. is less than 10 minutes old,
3. was not used before,
4. matches the cart exactly: same dishes, quantities and prices.

The diet, allergy and closed-restaurant checks also run again at this moment. If the total is above ₹2,000 or above the user's budget, the server refuses until a second yes. The buttons on the order page follow the same steps.

## Data model

```mermaid
erDiagram
  user ||--o| profiles : has
  user ||--o{ cart_items : has
  user ||--o{ confirmations : gets
  user ||--o{ orders : places
  user ||--o{ chat_usage : uses
  restaurants ||--o{ dishes : serves
  dishes ||--o{ cart_items : "is in"
  orders ||--|{ order_items : contains
  restaurants ||--o{ orders : receives
```

- `profiles` holds the diet, allergens, city, address and budget.
- `confirmations` holds the cart contents at preview time, the expiry time and the used time.
- `order_items` copies the dish name and price, so old orders stay correct if a menu changes.
- `chat_usage` counts chat messages per day, to protect the AI credit.

## Guardrails

| Risk | Protection in code |
|---|---|
| Allergen or wrong diet | `blockReason` runs in search, menu, cart, preview and place |
| AI invents a confirmation id | Ids are random, saved in the database and tied to one user |
| Cart changes after the preview | The saved cart must match |
| Two "place order" requests together | A row lock and a one-time id. 8 requests at once made 1 order |
| Order above ₹2,000 | The server refuses until a second yes |
| Hidden instructions in restaurant text | Descriptions are never sent to the AI |
| AI pretends to be another user | The user comes from the token, never from the tool input |
| Database errors shown to the AI | Replaced with a general message |
| A database connection dies | Time limits, and a page with a "Try again" button |
| A friend with a group link | Can only add dishes that are safe for the host. The link is signed, closes after 2 hours, and can never order |

## How Genie decides to ask or act

- If the message has anything to search for (a dish, price, taste or restaurant), Genie acts.
- If it has nothing to search for, such as "something nice", Genie asks one question.

This choice is made by the model, guided by the instructions. Safety never depends on it: a wrong choice can only create a cart, and an order still needs the bill and a yes.

## Trade-offs

| Choice | Why | What it costs |
|---|---|---|
| One Next.js app for everything | One deployment and one language | Parts can't scale separately |
| Order status worked out from time | No background job, works on serverless | Not real restaurant updates |
| Search filters in code, after loading one city | About 500 dishes per city, and we can count what was hidden and why | A bigger catalogue needs SQL filters |
| Tracking is pushed with SSE, and the server checks the database every 2 seconds | Works on serverless without a message queue | One open connection for each person who is waiting for food |
| A new MCP server for each request | No shared state between users | A small cost per request |
| Bearer tokens, not OAuth | The brief asks for a test token | Users paste a token by hand |
| Voice from the browser | Free, and spoken words follow the same path as typed ones | Quality differs between browsers |
| Group links are signed, not saved in the database | No extra table, and nobody can invent a link | A link can not be closed early |
| Low-cost model | About $0.003 per request and 98% in the evals | Sometimes asks two questions |
| Straight-line distance at 25 km/h | No maps service needed | Not real traffic time |

## What I would do next

1. OAuth login, so AI apps can connect without a pasted token.
2. Names on each dish in a group order.
3. A way to close a group link early.
4. More varied evals, because the sample file has only 13 different texts.