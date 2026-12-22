import { getOffer } from "./inventory";
import { readSignedPayload, signPayload } from "./sign";
import type { Attribution, Booking, Quote } from "./types";

interface QuotePayload extends Quote {
  kind: "quote";
}

interface BookingPayload extends Booking {
  kind: "booking";
}

export function createQuote(offerId: string, travelers: number): Quote {
  const offer = getOffer(offerId);
  if (!offer) {
    throw new Error("Offer not found");
  }
  const quote: QuotePayload = {
    kind: "quote",
    id: `q_${crypto.randomUUID()}`,
    offerId: offer.id,
    offerTitle: offer.title,
    price: offer.price * Math.max(1, travelers),
    currency: "USD",
    travelers: Math.max(1, travelers),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    sandbox: true,
    requiresApproval: true,
  };
  return { ...quote, id: signPayload(quote) };
}

export function readQuote(quoteId: string): Quote | null {
  const payload = readSignedPayload<QuotePayload>(quoteId);
  if (!payload || payload.kind !== "quote") return null;
  if (new Date(payload.expiresAt).getTime() < Date.now()) return null;
  return payload;
}

export function initiateBooking(
  quoteId: string,
  approved: boolean,
  attribution: Attribution,
): Booking {
  if (!approved) {
    throw new Error("Explicit traveller approval is required before booking initiation.");
  }
  const quote = readQuote(quoteId);
  if (!quote) {
    throw new Error("Quote is missing or expired.");
  }
  const booking: BookingPayload = {
    kind: "booking",
    id: `b_${crypto.randomUUID()}`,
    quoteId,
    offerId: quote.offerId,
    offerTitle: quote.offerTitle,
    status: "initiated",
    price: quote.price,
    currency: "USD",
    travelers: quote.travelers,
    sandbox: true,
    createdAt: new Date().toISOString(),
    attribution,
  };
  return { ...booking, id: signPayload(booking) };
}

export function readBooking(bookingId: string): Booking | null {
  const payload = readSignedPayload<BookingPayload>(bookingId);
  if (!payload || payload.kind !== "booking") return null;
  return payload;
}
