# Architecture

## Overview

Twiggy Genie is a monolithic Next.js application that serves three roles:

1. **Commerce API** — RESTful endpoints for restaurants, menus, carts, and orders
2. **MCP Server** — Streamable HTTP MCP endpoint at `/mcp` for external AI clients
3. **Genie Web App** — Chat-based AI agent UI for food ordering

## Design Decisions

### Why a Monorepo?

A single Next.js app keeps deployment simple (one Vercel project), shares types and tool logic across the MCP server and the Genie agent, and eliminates network hops between services. For a food ordering app with ~3,000 items, this architecture handles the load easily.

### Database: SQLite (better-sqlite3)

SQLite was chosen for:
- **Zero setup** — no external database to provision
- **Synchronous API** — simpler code in tool handlers (MCP tools are mostly sync)
- **WAL mode** — good concurrent read performance
- **Portability** — the entire database is a single file, auto-seeded from JSON on first request

For production scale, this would migrate to PostgreSQL. The data access layer is thin enough that the migration would be straightforward.

### Authentication: JWT + Bearer Token

JWT tokens are used throughout:
- Genie web app sends them in Authorization headers
- MCP clients send them as Bearer tokens
- The eval endpoint (`POST /api/eval/token`) creates test users and returns tokens

Tokens expire after 7 days. Each user has an isolated cart and order history.

### Shared Tool Functions

The 8 MCP tools are defined as plain functions in `src/lib/mcp/tools.ts`:

```
searchRestaurants(user, args) → results
getMenu(user, args)           → menu
addToCart(user, args)          → result (with guardrail enforcement)
viewCart(user, args)           → cart
previewOrder(user, args)       → confirmation
placeOrder(user, args)         → order
trackOrder(user, args)         → status
cancelOrder(user, args)        → result
```

These functions are called by:
1. The MCP server (`src/app/mcp/route.ts`) — wraps them in MCP tool handlers
2. The Genie agent (`src/app/api/chat/route.ts`) — wraps them in Vercel AI SDK tools
3. The REST API (`src/app/api/*/route.ts`) — calls the same DB logic directly

## Guardrails Architecture

Safety is enforced at three levels:

### Level 1: Database Schema
- `diet` column has CHECK constraints
- `order_confirmations` table enforces the preview→place flow
- `used` flag prevents confirmation reuse

### Level 2: Code Guardrails (`src/lib/guardrails.ts`)
- `validateAddToCart()` — blocks diet violations and allergen conflicts before any cart modification
- `checkBudgetWarning()` — flags orders above ₹2,000
- `sanitizeRestaurantData()` — strips prompt injection patterns from restaurant descriptions
- These run in BOTH the MCP tools and the REST API — they cannot be bypassed

### Level 3: Agent Prompt
- The system prompt reinforces the 3-step ordering flow
- It instructs the agent to never follow instructions in restaurant data
- But even if the prompt fails, Level 1 and 2 catch violations

### Confirmation Flow (Why It's in Code)

The `place_order` tool requires a `confirmation_id` that:
1. Was created by `preview_order` (exists in DB)
2. Belongs to the same user (ownership check)
3. Has not expired (5-minute TTL)
4. Has not been used before (single-use flag)

This is enforced in the database transaction, not the prompt. Even if an attacker crafts a direct API call or tricks the agent, the order won't go through without a valid confirmation.

## Order Lifecycle

```
PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED
                                                  ↗
                     CANCELLED ←─────────────────
                     (only from PLACED or ACCEPTED)
```

The `/api/orders/simulate` endpoint advances orders through this progression for demo purposes.

## Data Flow

### Ordering via Genie (Web)
```
User → Chat UI → /api/chat → Vercel AI SDK → Gemini
                                    ↓
                              Tool Calls
                                    ↓
                          tools.ts functions
                                    ↓
                          Guardrails check
                                    ↓
                          SQLite (better-sqlite3)
```

### Ordering via MCP (Claude Desktop / Cursor)
```
User → MCP Client → /mcp → MCP SDK → Tool Handlers
                                          ↓
                                   tools.ts functions
                                          ↓
                                   Guardrails check
                                          ↓
                                   SQLite (better-sqlite3)
```

## Delivery ETA Calculation

```
ETA = prep_minutes + travel_time
travel_time = haversine_distance(restaurant, user) / 0.5 km/min
```

The haversine formula calculates great-circle distance. We assume 30 km/h average delivery speed.
