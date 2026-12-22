import { languageModelStatus } from "@/lib/llm";
import { persistenceStatus } from "@/lib/persistence";

export async function GET() {
  return Response.json({
    ok: true,
    service: "travls-travelengine",
    runtime: "serverless",
    inventory: "sandbox",
    payment: {
      gateway: "crypto",
      asset: "USDT",
      network: "BSC",
      live: false,
    },
    persistence: persistenceStatus(),
    languageModel: languageModelStatus(),
  });
}
