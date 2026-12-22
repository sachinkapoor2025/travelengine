import { MCP_TOOLS, handleMcp } from "@/lib/mcp";
import { readMemory, readOrCreateSessionId } from "@/lib/memory";

export async function GET() {
  return Response.json({
    name: "TRAVLS Agent Gateway",
    sandbox: true,
    protocol: "mcp-jsonrpc",
    endpoint: "/api/mcp",
    tools: MCP_TOOLS,
    notes: [
      "Compatible clients can POST JSON-RPC to this endpoint.",
      "Booking initiation requires approved: true.",
      "Inventory and rewards are sandbox-labelled until live APIs are connected.",
    ],
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const sessionId = await readOrCreateSessionId();
  const memory = await readMemory();
  const response = await handleMcp(request, body, memory, sessionId);
  return Response.json(response);
}
