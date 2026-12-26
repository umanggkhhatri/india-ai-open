import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { NextRequest } from "next/server";
import { extractBearerToken, verifyToken, type User } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  searchRestaurants,
  getMenu,
  addToCart,
  viewCart,
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder,
} from "@/lib/mcp/tools";

// Session store: maps session IDs to their transport and server instances
const sessions = new Map<
  string,
  { transport: WebStandardStreamableHTTPServerTransport; server: McpServer }
>();

async function authenticateRequest(request: NextRequest): Promise<User | null> {
  const token = extractBearerToken(request.headers.get("authorization"));
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const row = await queryOne<Omit<User, "allergens"> & { allergens: string }>(
    "SELECT * FROM users WHERE id = ?",
    [payload.userId],
  );

  if (!row) return null;

  return {
    ...row,
    allergens: row.allergens ? JSON.parse(row.allergens) : [],
  };
}

function createMcpServer(user: User): McpServer {
  const server = new McpServer(
    { name: "twiggy-food-delivery", version: "1.0.0" },
    { capabilities: { tools: {} } }
  );

  server.tool(
    "search_restaurants",
    "Search for restaurants by city, cuisine, rating, price band, or keyword. Defaults to the user's city if none specified.",
    {
      city: z.string().optional().describe("City to search in"),
      cuisine: z.string().optional().describe("Filter by cuisine type"),
      veg_only: z
        .boolean()
        .optional()
        .describe("Only show restaurants with vegetarian options"),
      min_rating: z
        .number()
        .min(0)
        .max(5)
        .optional()
        .describe("Minimum restaurant rating (0-5)"),
      price_band: z
        .number()
        .int()
        .min(1)
        .max(4)
        .optional()
        .describe("Maximum price band (1=budget, 4=premium)"),
      search: z
        .string()
        .optional()
        .describe("Free-text search across name, cuisine, description"),
    },
    async (args) => {
      const result = await searchRestaurants(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "get_menu",
    "Get the menu for a restaurant. Automatically flags dishes incompatible with the user's diet and allergens.",
    {
      restaurant_id: z.string().describe("Restaurant ID"),
      veg_only: z.boolean().optional().describe("Only show vegetarian dishes"),
      max_price: z.number().optional().describe("Maximum price filter"),
      min_rating: z
        .number()
        .min(0)
        .max(5)
        .optional()
        .describe("Minimum dish rating"),
      jain_only: z
        .boolean()
        .optional()
        .describe("Only show Jain-friendly dishes"),
      max_spice: z
        .number()
        .int()
        .min(0)
        .max(5)
        .optional()
        .describe("Maximum spice level (0-5)"),
      exclude_allergens: z
        .array(z.string())
        .optional()
        .describe("Additional allergens to exclude beyond user profile"),
    },
    async (args) => {
      const result = await getMenu(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "add_to_cart",
    "Add a dish to the user's cart. Validates diet compatibility, allergens, and restaurant availability.",
    {
      dish_id: z.string().describe("Dish ID to add"),
      quantity: z
        .number()
        .int()
        .min(1)
        .optional()
        .describe("Quantity to add (default 1)"),
    },
    async (args) => {
      const result = await addToCart(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "view_cart",
    "View the current contents of the user's cart with item details, quantities, and totals.",
    {},
    async () => {
      const result = await viewCart(user, {} as Record<string, never>);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "preview_order",
    "Preview the order before placing it. Creates a confirmation token (valid 5 minutes) with total, ETA, and budget warnings.",
    {},
    async () => {
      const result = await previewOrder(user, {} as Record<string, never>);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "place_order",
    "Place an order using a confirmation ID from preview_order. Validates the confirmation, creates the order, and clears the cart.",
    {
      confirmation_id: z
        .string()
        .describe("Confirmation ID from preview_order"),
    },
    async (args) => {
      const result = await placeOrder(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "track_order",
    "Track the status of an order. Only returns orders belonging to the authenticated user.",
    {
      order_id: z.string().describe("Order ID to track"),
    },
    async (args) => {
      const result = await trackOrder(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  server.tool(
    "cancel_order",
    "Cancel an order if it is in PLACED or ACCEPTED status.",
    {
      order_id: z.string().describe("Order ID to cancel"),
    },
    async (args) => {
      const result = await cancelOrder(user, args);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    }
  );

  return server;
}

async function handleSessionRequest(
  request: NextRequest,
  user: User
): Promise<Response> {
  const sessionId = request.headers.get("mcp-session-id");

  // Reuse existing session
  if (sessionId && sessions.has(sessionId)) {
    const session = sessions.get(sessionId)!;
    return session.transport.handleRequest(request);
  }

  // Reject non-initialization requests with unknown session ID
  if (sessionId && !sessions.has(sessionId)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Invalid or expired session" },
        id: null,
      }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  // New session: create transport and server
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: () => crypto.randomUUID(),
    onsessioninitialized: (sid) => {
      sessions.set(sid, { transport, server });
    },
  });

  transport.onclose = () => {
    const sid = transport.sessionId;
    if (sid) sessions.delete(sid);
  };

  const server = createMcpServer(user);
  await server.connect(transport);

  return transport.handleRequest(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  ensureSeeded();

  const user = await authenticateRequest(request);
  if (!user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  return handleSessionRequest(request, user);
}

export async function GET(request: NextRequest): Promise<Response> {
  ensureSeeded();

  const user = await authenticateRequest(request);
  if (!user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  const sessionId = request.headers.get("mcp-session-id");
  if (!sessionId || !sessions.has(sessionId)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Session not found. Send an initialization request first." },
        id: null,
      }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  const session = sessions.get(sessionId)!;
  return session.transport.handleRequest(request);
}

export async function DELETE(request: NextRequest): Promise<Response> {
  const user = await authenticateRequest(request);
  if (!user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  const sessionId = request.headers.get("mcp-session-id");
  if (!sessionId || !sessions.has(sessionId)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Session not found" },
        id: null,
      }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  const session = sessions.get(sessionId)!;
  await session.server.close();
  sessions.delete(sessionId);

  return new Response(null, { status: 204 });
}
