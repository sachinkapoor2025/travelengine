import type { CryptoPayment, CryptoQuote } from "./types";

export const CRYPTO_GATEWAY = {
  asset: "USDT" as const,
  network: "BSC" as const,
  sandboxAddress: "sandbox-travls-usdt-bsc-do-not-send-funds",
};

export function toCryptoQuote(usdAmount: number): CryptoQuote {
  return {
    asset: CRYPTO_GATEWAY.asset,
    network: CRYPTO_GATEWAY.network,
    amount: Number(usdAmount.toFixed(2)),
    usdReference: usdAmount,
  };
}

export function createCryptoPayment(bookingId: string, usdAmount: number): CryptoPayment {
  const quote = toCryptoQuote(usdAmount);
  return {
    id: `pay_${crypto.randomUUID()}`,
    bookingId,
    asset: quote.asset,
    network: quote.network,
    amount: quote.amount,
    depositAddress: CRYPTO_GATEWAY.sandboxAddress,
    status: "awaiting_payment",
    sandbox: true,
    label: "Sandbox crypto gateway — USDT on BNB Smart Chain. No live funds move.",
  };
}
