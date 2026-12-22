import { attributionFromRequest } from "./attribution";
import { confirmCryptoPayment, createQuote, initiateBooking, readBooking } from "./commerce";
import { SANDBOX_REWARDS } from "./rewards";
import { searchTravel } from "./search";
import type { TravelerMemory } from "./types";

export const MCP_TOOLS = [
  {
    name: "search_travel",
    description: "Search sandbox TRAVLS inventory from a natural-language trip request.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    name: "get_quote",
    description: "Create a sandbox quote for a selected offer. Does not book.",
    inputSchema: {
      type: "object",
      properties: {
        offerId: { type: "string" },
        travelers: { type: "number" },
      },
      required: ["offerId"],
    },
  },
  {
    name: "generate_itinerary",
    description: "Generate a sandbox day-by-day itinerary for a trip request.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    name: "initiate_booking",
    description:
      "Initiate a sandbox booking. Requires explicit traveller approval. Settlement uses the sandbox crypto gateway.",
    inputSchema: {
      type: "object",
      properties: {
        quoteId: { type: "string" },
        approved: { type: "boolean" },
      },
      required: ["quoteId", "approved"],
    },
  },
  {
    name: "confirm_crypto_payment",
    description:
      "Confirm a sandbox USDT payment on BSC after traveller approval. No live funds move.",
    inputSchema: {
      type: "object",
      properties: {
        bookingId: { type: "string" },
        paymentId: { type: "string" },
      },
      required: ["bookingId", "paymentId"],
    },
  },
  {
    name: "get_booking_status",
    description: "Read a sandbox booking record created by this gateway.",
    inputSchema: {
      type: "object",
      properties: { bookingId: { type: "string" } },
      required: ["bookingId"],
    },
  },
  {
    name: "discover_rewards",
    description: "List eligible reward opportunities. All current rewards are sandbox concepts.",
    inputSchema: { type: "object", properties: {} },
  },
] as const;

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function ok(id: JsonRpcRequest["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function fail(id: JsonRpcRequest["id"], message: string, code = -32000) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

export async function handleMcp(
  request: Request,
  body: JsonRpcRequest,
  memory: TravelerMemory,
  sessionId: string,
) {
  const attribution = attributionFromRequest(request, sessionId, "mcp");
  const method = body.method;

  if (method === "initialize") {
    return ok(body.id, {
      protocolVersion: "2024-11-05",
      serverInfo: { name: "travls-agent-gateway", version: "0.1.0" },
      capabilities: { tools: {} },
    });
  }

  if (method === "tools/list") {
    return ok(body.id, { tools: MCP_TOOLS });
  }

  if (method === "tools/call") {
    const name = String(body.params?.name ?? "");
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;
    try {
      if (name === "search_travel") {
        return ok(body.id, {
          content: [{ type: "text", text: JSON.stringify(await searchTravel(String(args.query ?? ""), memory, attribution)) }],
        });
      }
      if (name === "get_quote") {
        return ok(body.id, {
          content: [{ type: "text", text: JSON.stringify(createQuote(String(args.offerId ?? ""), Number(args.travelers ?? 1))) }],
        });
      }
      if (name === "generate_itinerary") {
        const result = await searchTravel(String(args.query ?? ""), memory, attribution);
        return ok(body.id, {
          content: [{ type: "text", text: JSON.stringify({ sandbox: true, itinerary: result.itinerary, intent: result.intent }) }],
        });
      }
      if (name === "initiate_booking") {
        return ok(body.id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                initiateBooking(String(args.quoteId ?? ""), Boolean(args.approved), attribution),
              ),
            },
          ],
        });
      }
      if (name === "confirm_crypto_payment") {
        return ok(body.id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                confirmCryptoPayment(String(args.bookingId ?? ""), String(args.paymentId ?? "")),
              ),
            },
          ],
        });
      }
      if (name === "get_booking_status") {
        const booking = readBooking(String(args.bookingId ?? ""));
        if (!booking) return fail(body.id, "Booking not found");
        return ok(body.id, { content: [{ type: "text", text: JSON.stringify(booking) }] });
      }
      if (name === "discover_rewards") {
        return ok(body.id, {
          content: [{ type: "text", text: JSON.stringify({ sandbox: true, rewards: SANDBOX_REWARDS }) }],
        });
      }
      return fail(body.id, `Unknown tool: ${name}`, -32601);
    } catch (error) {
      return fail(body.id, error instanceof Error ? error.message : "Tool failed");
    }
  }

  return fail(body.id, `Unsupported method: ${method ?? "none"}`, -32601);
}
