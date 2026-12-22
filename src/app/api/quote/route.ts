import { createQuote } from "@/lib/commerce";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { offerId?: string; travelers?: number };
    if (!body.offerId) {
      return Response.json({ error: "offerId is required" }, { status: 400 });
    }
    return Response.json(createQuote(body.offerId, body.travelers ?? 1));
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Could not create quote" },
      { status: 400 },
    );
  }
}
