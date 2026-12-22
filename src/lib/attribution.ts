import type { Attribution } from "./types";

export function attributionFromRequest(
  request: Request,
  sessionId: string,
  fallbackChannel: Attribution["channel"] = "travls-web",
): Attribution {
  const agentId = request.headers.get("x-travls-agent") || "travls-web";
  const channelHeader = request.headers.get("x-travls-channel");
  const channel: Attribution["channel"] =
    channelHeader === "mcp" || channelHeader === "external-agent"
      ? channelHeader
      : fallbackChannel;
  return { agentId, sessionId, channel };
}
