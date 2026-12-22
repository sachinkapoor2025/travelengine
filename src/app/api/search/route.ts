import { attributionFromRequest } from "@/lib/attribution";
import { readMemory, readOrCreateSessionId, rememberSearch, writeMemory } from "@/lib/memory";
import { searchTravel } from "@/lib/search";

export async function POST(request: Request) {
  const body = (await request.json()) as { query?: string };
  const query = body.query?.trim();
  if (!query) {
    return Response.json({ error: "Tell TRAVLS where you want to go." }, { status: 400 });
  }

  const sessionId = await readOrCreateSessionId();
  const memory = await readMemory();
  const attribution = attributionFromRequest(request, sessionId);
  const result = await searchTravel(query, memory, attribution);

  if (memory.consent) {
    await writeMemory(rememberSearch(memory, result.intent.destination, result.intent.interests));
  }

  return Response.json(result);
}
