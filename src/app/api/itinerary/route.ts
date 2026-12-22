import { buildItineraryPdf } from "@/lib/pdf";
import type { ItineraryDay, SearchIntent, TravelOffer } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      intent?: SearchIntent;
      itinerary?: ItineraryDay[];
      offers?: TravelOffer[];
    };
    if (!body.intent || !body.itinerary?.length) {
      return Response.json({ error: "Search for a trip before downloading the itinerary." }, { status: 400 });
    }

    const pdf = await buildItineraryPdf({
      intent: body.intent,
      itinerary: body.itinerary,
      offers: body.offers,
    });
    const destination = (body.intent.destinationName ?? body.intent.destination ?? "trip")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="travls-${destination}-itinerary.pdf"`,
      },
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Could not create the itinerary PDF" },
      { status: 400 },
    );
  }
}
