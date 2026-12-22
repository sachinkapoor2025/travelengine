import { canonicalizePlace } from "./cities";
import { parseIntent } from "./nlu";
import type { ItineraryDay, SearchIntent, TravelerMemory } from "./types";

export function languageModelStatus() {
  return {
    provider: process.env.OPENAI_API_KEY ? "openai" : "rules",
    keyRequired: "OPENAI_API_KEY",
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
  };
}

async function completeJson(system: string, user: string): Promise<Record<string, unknown> | undefined> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return undefined;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!response.ok) return undefined;
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return JSON.parse(data.choices?.[0]?.message?.content || "{}") as Record<string, unknown>;
}

export async function resolveIntent(query: string, memory?: TravelerMemory): Promise<SearchIntent> {
  const fallback = parseIntent(query, memory);

  try {
    const parsed = (await completeJson(
      "Extract travel search intent as JSON with keys origin, destination, destinationName, travelers, nights, budget, currency, cabin, interests, productTypes. destinationName must be the city, region, or country the traveller asked for, even if it is unfamiliar. Do not drop a destination because it is missing from a known list. productTypes must be from flight, hotel, experience, package.",
      query,
    )) as Partial<SearchIntent> | undefined;
    if (!parsed) return fallback;

    const destinationPlace =
      canonicalizePlace(parsed.destinationName) ??
      canonicalizePlace(parsed.destination) ??
      canonicalizePlace(fallback.destinationName) ??
      canonicalizePlace(fallback.destination);
    const originPlace =
      canonicalizePlace(parsed.origin) ??
      canonicalizePlace(fallback.originName) ??
      canonicalizePlace(fallback.origin);

    return {
      ...fallback,
      ...parsed,
      query,
      origin: originPlace?.code ?? fallback.origin,
      originName: originPlace?.name ?? fallback.originName,
      destination: destinationPlace?.code ?? fallback.destination,
      destinationName: destinationPlace?.name ?? fallback.destinationName,
      travelers: parsed.travelers || fallback.travelers,
      nights: parsed.nights || fallback.nights,
      currency: parsed.currency || fallback.currency,
      interests: parsed.interests?.length ? parsed.interests : fallback.interests,
      productTypes:
        /\b(itinerary|itenary|itineray|itinerry)\b/i.test(query)
          ? fallback.productTypes
          : parsed.productTypes?.length
            ? parsed.productTypes
            : fallback.productTypes,
    };
  } catch {
    return fallback;
  }
}

export async function generateItinerary(
  query: string,
  destinationName: string | undefined,
  nights = 3,
): Promise<ItineraryDay[] | undefined> {
  if (!destinationName) return undefined;
  const days = Math.min(Math.max(nights, 2), 10);

  try {
    const parsed = await completeJson(
      `Create a realistic ${days}-day travel itinerary as JSON: {"days":[{"day":1,"title":"...","morning":"...","afternoon":"...","evening":"...","plan":"..."}]}. Use the traveller's request and the destination. Keep each slot to one sentence. Do not invent live prices or claim a booking is confirmed.`,
      `Request: ${query}\nDestination: ${destinationName}\nDays: ${days}`,
    );
    const rawDays = parsed?.days ?? parsed?.itinerary;
    const items = Array.isArray(rawDays) ? rawDays : [];
    const itinerary = items
      .map((item, index) => {
        const day = item as {
          day?: number;
          title?: string;
          plan?: string;
          summary?: string;
          morning?: string;
          afternoon?: string;
          evening?: string;
        };
        const plan = day.plan || day.summary || [day.morning, day.afternoon, day.evening].filter(Boolean).join(" ");
        if (!day.title || !plan) return undefined;
        const itineraryDay: ItineraryDay = {
          day: day.day || index + 1,
          title: day.title,
          plan,
          morning: day.morning,
          afternoon: day.afternoon,
          evening: day.evening,
        };
        return itineraryDay;
      })
      .filter((item): item is ItineraryDay => Boolean(item))
      .slice(0, days);
    return itinerary.length >= Math.min(days, 2) ? itinerary : undefined;
  } catch {
    return undefined;
  }
}
