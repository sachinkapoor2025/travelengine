import { confirmCryptoPayment } from "@/lib/commerce";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { bookingId?: string; paymentId?: string };
    if (!body.bookingId || !body.paymentId) {
      return Response.json({ error: "bookingId and paymentId are required" }, { status: 400 });
    }
    return Response.json(confirmCryptoPayment(body.bookingId, body.paymentId));
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Crypto payment could not be confirmed" },
      { status: 400 },
    );
  }
}
