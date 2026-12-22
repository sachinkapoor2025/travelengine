import { cookies } from "next/headers";
import type { TravelerMemory } from "./types";

export const MEMORY_COOKIE = "travls_memory";
export const SESSION_COOKIE = "travls_session";

export const EMPTY_MEMORY: TravelerMemory = {
  consent: false,
  interests: [],
  recentDestinations: [],
};

export async function readMemory(): Promise<TravelerMemory> {
  const store = await cookies();
  const raw = store.get(MEMORY_COOKIE)?.value;
  if (!raw) return EMPTY_MEMORY;
  try {
    const parsed = JSON.parse(raw) as TravelerMemory;
    return {
      ...EMPTY_MEMORY,
      ...parsed,
      interests: parsed.interests ?? [],
      recentDestinations: parsed.recentDestinations ?? [],
    };
  } catch {
    return EMPTY_MEMORY;
  }
}

export async function writeMemory(memory: TravelerMemory): Promise<void> {
  const store = await cookies();
  store.set(MEMORY_COOKIE, JSON.stringify(memory), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
}

export async function readOrCreateSessionId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(SESSION_COOKIE)?.value;
  if (existing) return existing;
  const sessionId = crypto.randomUUID();
  store.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return sessionId;
}

export function rememberSearch(
  memory: TravelerMemory,
  destination?: string,
  interests: string[] = [],
): TravelerMemory {
  if (!memory.consent) return memory;
  const recentDestinations = destination
    ? [destination, ...memory.recentDestinations.filter((item) => item !== destination)].slice(0, 5)
    : memory.recentDestinations;
  const mergedInterests = [...new Set([...interests, ...memory.interests])].slice(0, 8);
  return { ...memory, recentDestinations, interests: mergedInterests };
}
