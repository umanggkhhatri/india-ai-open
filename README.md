# Twiggy Genie — AI Food Ordering

> **India AI Open 2026, Round 2** — AI Engineer (Build)

**🚀 Live:** https://india-ai-open-alpha.vercel.app

Order food from 120+ restaurants across 6 Indian cities using natural language. Genie, the AI assistant, understands your diet, avoids your allergens, and handles the entire ordering flow through conversation.

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                     Next.js App                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │   Genie UI   │  │  Commerce    │  │   MCP Server   │  │
│  │   (React)    │  │  REST API    │  │   (/mcp)       │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬────────┘  │
│         │                 │                   │           │
│  ┌──────▼─────────────────▼───────────────────▼────────┐ │
│  │            Shared Tool Functions                     │ │
│  │    (src/lib/mcp/tools.ts — 8 tools)                │ │
│  └──────────────────────┬──────────────────────────────┘ │
│                         │                                 │
│  ┌──────────────────────▼──────────────────────────────┐ │
│  │          Code-Level Guardrails                       │ │
│  │  Diet ✓  Allergens ✓  Budget ✓  Injection ✓        │ │
│  └──────────────────────┬──────────────────────────────┘ │
│                         │                                 │
│  ┌──────────────────────▼──────────────────────────────┐ │
│  │            SQLite Database (better-sqlite3)          │ │
│  │  120 restaurants · 3,000 dishes · Users · Orders    │ │
│  └─────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- A Google AI API key (Gemini) — [get one free](https://aistudio.google.com/apikey)

### Setup

```bash
git clone https://github.com/umanggkhhatri/india-ai-open.git
cd india-ai-open
npm install
cp .env.example .env
# Add your GOOGLE_GENERATIVE_AI_API_KEY to .env
npm run dev
```

The database seeds automatically on first request. Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Gemini API key |
| `JWT_SECRET` | No | JWT signing secret (has dev default) |

## 📡 API Reference

### Authentication

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/signup` | POST | Create account |
| `/api/auth/login` | POST | Sign in |
| `/api/auth/me` | GET | Get current user (auth required) |

### Eval Token (for automated tests)

```bash
# Production (use this for evaluation)
curl -X POST https://india-ai-open-alpha.vercel.app/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'

# Local development
curl -X POST http://localhost:3000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# Returns: {"token":"eyJ..."}
```

### Commerce API

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/restaurants` | GET | Optional | Search restaurants |
| `/api/restaurants/[id]/menu` | GET | Optional | Get restaurant menu |
| `/api/cart` | GET/POST/PATCH/DELETE | Required | Cart operations |
| `/api/orders/preview` | POST | Required | Preview order (get confirmation ID) |
| `/api/orders` | GET/POST | Required | List or place orders |
| `/api/orders/[id]` | GET | Required | Track order |
| `/api/orders/[id]/cancel` | POST | Required | Cancel order |

### MCP Server

**Endpoint:** `https://india-ai-open-alpha.vercel.app/mcp` (Streamable HTTP, production)
**Local:** `/mcp`
**Auth:** Bearer token in Authorization header

#### Getting a test token:

```bash
# 1. Create a test user
TOKEN=$(curl -s -X POST http://localhost:3000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":[],"city":"Bengaluru"}' | jq -r .token)

echo $TOKEN
```

#### Connecting from Claude Desktop:

Add to your Claude Desktop config (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "twiggy": {
      "url": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN_HERE"
      }
    }
  }
}
```

#### MCP Tools

| Tool | Description |
|---|---|
| `search_restaurants` | Search by city, cuisine, rating, price, keyword |
| `get_menu` | Browse restaurant menu with filters |
| `add_to_cart` | Add dish to cart (enforces diet/allergen safety) |
| `view_cart` | View current cart |
| `preview_order` | Get order preview + confirmation ID |
| `place_order` | Place order (requires confirmation ID) |
| `track_order` | Track order status |
| `cancel_order` | Cancel order (if PLACED/ACCEPTED) |

## 🛡️ Guardrails (Code-Level, Not Prompt-Level)

All safety checks are enforced programmatically in `src/lib/guardrails.ts`:

1. **Diet Enforcement** — `add_to_cart` rejects dishes incompatible with the user's diet (veg/jain/eggetarian/nonveg)
2. **Allergen Blocking** — `add_to_cart` rejects dishes containing the user's allergens
3. **Budget Warning** — `preview_order` warns when total exceeds ₹2,000
4. **Prompt Injection Defense** — Restaurant descriptions are sanitized via `sanitizeRestaurantData()` before being shown to the agent. Injection patterns are detected and stripped.
5. **Confirmation Flow** — `place_order` requires a valid, unexpired, unused confirmation ID from `preview_order`. This is enforced in the database, not the prompt.

## 🧪 Evaluation

Run the eval script against 30+ sample intents:

```bash
# Start the server first
npm run dev

# In another terminal
npx tsx scripts/eval.ts
```

The script:
- Creates a fresh user per intent via `/api/eval/token`
- Sends the intent to the chat endpoint
- Parses the streaming response (tool calls + text)
- Evaluates against expected outcomes
- Reports pass/fail, tool call count, and latency

Results are saved to `eval-results.json`.

## 📁 Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── login/page.tsx              # Login
│   ├── signup/page.tsx             # Signup with diet/allergen profile
│   ├── chat/page.tsx               # Genie chat interface
│   ├── mcp/route.ts                # MCP server endpoint
│   └── api/
│       ├── eval/token/             # Test token generation
│       ├── auth/                   # Auth endpoints
│       ├── restaurants/            # Restaurant search & menus
│       ├── cart/                   # Cart CRUD
│       ├── orders/                 # Order lifecycle
│       └── chat/                   # Genie streaming endpoint
├── lib/
│   ├── db.ts                       # SQLite database
│   ├── auth.ts                     # JWT authentication
│   ├── guardrails.ts               # Code-level safety
│   ├── utils.ts                    # Haversine, ETA, helpers
│   ├── seed.ts                     # Database seeding
│   ├── mcp/tools.ts                # 8 shared tool functions
│   └── agent/system-prompt.ts      # Genie system prompt
├── components/
│   └── auth-provider.tsx           # Auth context
data/
├── restaurants.json                # 120 restaurants
├── dishes.json                     # 3,000 dishes
└── intents.json                    # 40 test intents
scripts/
└── eval.ts                         # Evaluation script
```

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Database:** SQLite via better-sqlite3
- **Auth:** JWT + bcrypt
- **AI Agent:** Vercel AI SDK + Google Gemini 2.0 Flash
- **MCP Server:** @modelcontextprotocol/sdk (Streamable HTTP)
- **Styling:** Tailwind CSS v4
- **Language:** TypeScript

## 📋 Requirements Checklist

| Req | Description | Status |
|---|---|---|
| M1 | Auth & profile (diet, allergens, budget) | ✅ |
| M2 | Commerce API with filters, ETA, lifecycle | ✅ |
| M3 | MCP server with 8 tools, auth, confirmation flow | ✅ |
| M4 | Genie agent (multi-turn, clarifying questions, confirmation) | ✅ |
| M5 | Guardrails in code (diet, allergens, budget, injection) | ✅ |
| M6 | Eval script (30+ intents, metrics) | ✅ |
| G1 | Streaming replies with tool-call trace | ✅ |
| G2 | Preference memory from past orders | ✅ |
