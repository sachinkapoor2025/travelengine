import { createCryptoPayment, toCryptoQuote } from "./crypto";
import { getOffer } from "./inventory";
import { readSignedPayload, signPayload } from "./sign";
import type { Attribution, Booking, CryptoPayment, Quote } from "./types";

interface QuotePayload extends Quote {
  kind: "quote";
}

interface BookingPayload extends Booking {
  kind: "booking";
}

interface PaymentPayload extends CryptoPayment {
  kind: "payment";
}

export function createQuote(offerId: string, travelers: number): Quote {
  const offer = getOffer(offerId);
  if (!offer) {
    throw new Error("Offer not found");
  }
  const price = offer.price * Math.max(1, travelers);
  const quote: QuotePayload = {
    kind: "quote",
    id: `q_${crypto.randomUUID()}`,
    offerId: offer.id,
    offerTitle: offer.title,
    price,
    currency: "USD",
    crypto: toCryptoQuote(price),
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
  const bookingId = `b_${crypto.randomUUID()}`;
  const payment = createCryptoPayment(bookingId, quote.price);
  const booking: BookingPayload = {
    kind: "booking",
    id: bookingId,
    quoteId,
    offerId: quote.offerId,
    offerTitle: quote.offerTitle,
    status: "awaiting_payment",
    price: quote.price,
    currency: "USD",
    crypto: quote.crypto,
    payment: { ...payment, id: signPayload({ ...payment, kind: "payment" } satisfies PaymentPayload) },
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

export function confirmCryptoPayment(bookingId: string, paymentId: string): Booking {
  const booking = readBooking(bookingId);
  if (!booking) {
    throw new Error("Booking not found");
  }
  const payment = readSignedPayload<PaymentPayload>(paymentId);
  if (!payment || payment.kind !== "payment" || payment.bookingId !== booking.payment.bookingId) {
    throw new Error("Payment invoice is missing or does not match this booking.");
  }
  const paid: BookingPayload = {
    ...booking,
    kind: "booking",
    status: "paid_sandbox",
    payment: {
      ...booking.payment,
      status: "paid_sandbox",
    },
  };
  return { ...paid, id: signPayload(paid) };
}
