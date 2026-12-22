import { createHmac, timingSafeEqual } from "node:crypto";

const encoder = new TextEncoder();

function secret(): string {
  return process.env.TRAVLS_SIGNING_SECRET || "travls-dev-signing-secret";
}

export function signPayload<T>(payload: T): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function readSignedPayload<T>(token: string): T | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const left = encoder.encode(signature);
  const right = encoder.encode(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
