import { attributionFromRequest } from "@/lib/attribution";
import { initiateBooking, readBooking } from "@/lib/commerce";
import { readOrCreateSessionId } from "@/lib/memory";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { quoteId?: string; approved?: boolean };
    if (!body.quoteId) {
      return Response.json({ error: "quoteId is required" }, { status: 400 });
    }
    const sessionId = await readOrCreateSessionId();
    const booking = initiateBooking(
      body.quoteId,
      Boolean(body.approved),
      attributionFromRequest(request, sessionId),
    );
    return Response.json(booking);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Booking could not start" },
      { status: 400 },
    );
  }
}

export async function GET(request: Request) {
  const bookingId = new URL(request.url).searchParams.get("id");
  if (!bookingId) {
    return Response.json({ error: "id is required" }, { status: 400 });
  }
  const booking = readBooking(bookingId);
  if (!booking) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }
  return Response.json(booking);
}
