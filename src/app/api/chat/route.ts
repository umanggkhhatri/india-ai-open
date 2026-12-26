import { streamText, tool, isStepCount, zodSchema } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getUserFromRequest } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { getSystemPrompt } from "@/lib/agent/system-prompt";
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

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages } = await request.json();

  await ensureSeeded();

  const result = streamText({
    model: google("gemini-2.0-flash"),
    system: getSystemPrompt(user),
    messages,
    stopWhen: isStepCount(10),
    tools: {
      search_restaurants: tool({
        description:
          "Search for restaurants by city, cuisine, rating, price band, or keyword. Returns top results sorted by rating. Defaults to the user's city if not specified.",
        inputSchema: zodSchema(
          z.object({
            city: z.string().optional().describe("City to search in (defaults to user's city)"),
            cuisine: z.string().optional().describe("Cuisine type, e.g. 'Chinese', 'South Indian', 'Italian'"),
            veg_only: z.boolean().optional().describe("Only show restaurants with vegetarian options"),
            min_rating: z.number().optional().describe("Minimum restaurant rating (1-5)"),
            price_band: z.number().optional().describe("Price band: 1 (budget) to 4 (premium)"),
            search: z.string().optional().describe("Search keyword for restaurant name or cuisine"),
          }),
        ),
        execute: async (args) => searchRestaurants(user, args),
      }),

      get_menu: tool({
        description:
          "Get the menu for a specific restaurant. Can filter by dietary preferences, price, spice level, and allergens. Use this after finding a restaurant via search_restaurants.",
        inputSchema: zodSchema(
          z.object({
            restaurant_id: z.string().describe("Restaurant ID (e.g. 'R001')"),
            veg_only: z.boolean().optional().describe("Only show vegetarian dishes"),
            max_price: z.number().optional().describe("Maximum price in ₹"),
            min_rating: z.number().optional().describe("Minimum dish rating (1-5)"),
            jain_only: z.boolean().optional().describe("Only show Jain-friendly dishes"),
            max_spice: z.number().optional().describe("Maximum spice level (1-5)"),
            exclude_allergens: z
              .array(z.string())
              .optional()
              .describe("Allergens to exclude, e.g. ['peanuts', 'dairy']"),
          }),
        ),
        execute: async (args) => getMenu(user, args),
      }),

      add_to_cart: tool({
        description:
          "Add a dish to the user's cart. The system enforces diet and allergen safety — if the dish violates the user's restrictions, it will be rejected with a reason. Always call this before preview_order.",
        inputSchema: zodSchema(
          z.object({
            dish_id: z.string().describe("Dish ID (e.g. 'D0001')"),
            quantity: z.number().optional().default(1).describe("Number of servings to add (default: 1)"),
          }),
        ),
        execute: async (args) => addToCart(user, args),
      }),

      view_cart: tool({
        description:
          "View the current contents of the user's cart, including items, quantities, prices, and total.",
        inputSchema: zodSchema(z.object({})),
        execute: async () => viewCart(user, {} as Record<string, never>),
      }),

      preview_order: tool({
        description:
          "Generate an order preview with delivery ETA, total, and a confirmation ID. MUST be called before place_order. The confirmation ID expires in 5 minutes.",
        inputSchema: zodSchema(z.object({})),
        execute: async () => previewOrder(user, {} as Record<string, never>),
      }),

      place_order: tool({
        description:
          "Place the order using a confirmation_id from preview_order. ONLY call this after the user has explicitly confirmed they want to place the order (e.g. 'yes', 'confirm', 'place it'). Never call without explicit user confirmation.",
        inputSchema: zodSchema(
          z.object({
            confirmation_id: z.string().describe("Confirmation ID from preview_order"),
          }),
        ),
        execute: async (args) => placeOrder(user, args),
      }),

      track_order: tool({
        description:
          "Track the status of an existing order by its order ID.",
        inputSchema: zodSchema(
          z.object({
            order_id: z.string().describe("Order ID to track"),
          }),
        ),
        execute: async (args) => trackOrder(user, args),
      }),

      cancel_order: tool({
        description:
          "Cancel an order. Only works for orders in PLACED or ACCEPTED status.",
        inputSchema: zodSchema(
          z.object({
            order_id: z.string().describe("Order ID to cancel"),
          }),
        ),
        execute: async (args) => cancelOrder(user, args),
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}
