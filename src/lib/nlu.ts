import { canonicalizePlace, findCitiesInOrder } from "./cities";
import type { ProductType, SearchIntent, TravelerMemory } from "./types";

const INTERESTS = [
  "beach",
  "romance",
  "food",
  "culture",
  "family",
  "wellness",
  "nature",
  "shopping",
  "nightlife",
  "adventure",
];

const PLACE_STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "for",
  "to",
  "in",
  "from",
  "of",
  "on",
  "at",
  "and",
  "or",
  "with",
  "my",
  "me",
  "i",
  "we",
  "want",
  "need",
  "please",
  "trip",
  "travel",
  "itinerary",
  "itenary",
  "itineray",
  "itinerry",
  "week",
  "weekend",
  "day",
  "days",
  "night",
  "nights",
  "package",
  "hotel",
  "hotels",
  "flight",
  "flights",
  "stay",
  "holiday",
  "vacation",
  "next",
  "this",
  "under",
  "budget",
  "people",
  "traveller",
  "travellers",
  "traveler",
  "travelers",
  "adults",
  "family",
  "couple",
  "solo",
  "new",
  "year",
  "spend",
  "go",
  "going",
  "plan",
  "show",
  "find",
  "search",
  "best",
  "cheap",
  "luxury",
  "what",
  "when",
  "where",
  "how",
  "why",
  "is",
  "are",
  "was",
  "be",
  "time",
  "visit",
  "visiting",
  "should",
  "can",
  "could",
  "would",
  "do",
  "does",
  "about",
  "some",
  "any",
  "good",
  "nice",
  "please",
]);

function detectCurrency(query: string): SearchIntent["currency"] {
  if (/\b(inr|rs|rupees?)\b/i.test(query) || /₹/.test(query)) return "INR";
  if (/\b(aed|dirhams?)\b/i.test(query)) return "AED";
  return "USD";
}

function detectBudget(query: string, currency: SearchIntent["currency"]): number | undefined {
  const match = query.match(
    /(?:under|below|budget(?: of)?|upto|up to|max)\s*(?:₹|\$)?\s*([\d,]+)\s*(k)?/i,
  );
  if (!match) return undefined;
  const raw = Number(match[1].replace(/,/g, ""));
  const amount = match[2] ? raw * 1000 : raw;
  if (currency === "INR") return Math.round(amount / 83);
  if (currency === "AED") return Math.round(amount / 3.67);
  return amount;
}

function detectTravelers(query: string): number {
  const match = query.match(/(\d+)\s*(?:people|travell?ers|adults|pax|guests)/i);
  if (match) return Math.max(1, Number(match[1]));
  if (/\b(couple|honeymoon|anniversary|for two)\b/i.test(query)) return 2;
  if (/\bfamily\b/i.test(query)) return 4;
  if (/\bsolo\b/i.test(query)) return 1;
  return 1;
}

function detectNights(query: string): number | undefined {
  const match = query.match(/(\d+)\s*(?:nights?|days?)/i);
  if (match) return Number(match[1]);
  if (/\bweekend\b/i.test(query)) return 3;
  if (/\bweek\b/i.test(query)) return 7;
  return undefined;
}

function detectCabin(query: string): SearchIntent["cabin"] | undefined {
  if (/\bbusiness\b/i.test(query)) return "business";
  if (/\bpremium\b/i.test(query)) return "premium";
  if (/\beconomy\b/i.test(query)) return "economy";
  return undefined;
}

function detectProductTypes(query: string): ProductType[] {
  const types: ProductType[] = [];
  if (/\b(flight|fly|airline)\b/i.test(query)) types.push("flight");
  if (/\b(hotel|stay|resort|villa)\b/i.test(query)) types.push("hotel");
  if (/\b(experience|tour|activity|things to do)\b/i.test(query)) types.push("experience");
  if (/\b(package|itinerary|itenary|itineray|itinerry)\b/i.test(query)) {
    types.push("package", "hotel", "experience");
  }
  return types.length ? [...new Set(types)] : ["flight", "hotel", "experience", "package"];
}

function cityAfter(query: string, preposition: string) {
  const match = query.match(new RegExp(`\\b${preposition}\\s+([a-zA-Z][a-zA-Z\\s]{1,40})`, "i"));
  return match ? findCitiesInOrder(match[1])[0] : undefined;
}

function cleanPlace(raw: string): string | undefined {
  const words = raw
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !PLACE_STOPWORDS.has(word) && !/^\d+$/.test(word));
  if (!words.length) return undefined;
  const kept = words.length > 4 ? words.slice(-2) : words;
  const phrase = kept.join(" ");
  if (phrase.length < 3) return undefined;
  return phrase;
}

export function extractUnknownPlace(query: string): string | undefined {
  const patterns = [
    /\b(?:itinerary|itenary|itineray|itinerry|trip|package|holiday|vacation)\s+(?:for|to|in)\s+([a-zA-Z][a-zA-Z\s-]{1,40})/i,
    /^([a-zA-Z][a-zA-Z\s-]{1,40}?)\s+(?:itinerary|itenary|itineray|itinerry|trip|package)\b/i,
    /\b(?:in|to)\s+([a-zA-Z][a-zA-Z\s-]{1,40})/i,
  ];
  for (const pattern of patterns) {
    const match = query.match(pattern);
    const place = match ? cleanPlace(match[1]) : undefined;
    if (place && !findCitiesInOrder(place).length) return place;
    if (place && findCitiesInOrder(place)[0]) return findCitiesInOrder(place)[0].name;
  }
  return cleanPlace(query);
}

function detectDates(query: string): { startDate?: string; endDate?: string } {
  const iso = query.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return { startDate: iso[1] };

  const now = new Date();
  if (/\bthis weekend\b/i.test(query) || /\bweekend\b/i.test(query)) {
    const start = new Date(now);
    start.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7));
    const end = new Date(start);
    end.setDate(start.getDate() + 2);
    return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
  }
  if (/\bnext week\b/i.test(query)) {
    const start = new Date(now);
    start.setDate(now.getDate() + 7);
    return { startDate: start.toISOString().slice(0, 10) };
  }
  return {};
}

export function parseIntent(query: string, memory?: TravelerMemory): SearchIntent {
  const cities = findCitiesInOrder(query);
  const originCity = cityAfter(query, "from");
  const destinationCity = cityAfter(query, "to") ?? cityAfter(query, "in");
  const unknownPlace = canonicalizePlace(extractUnknownPlace(query));

  const origin =
    originCity?.code ??
    (cities.length > 1 ? cities.find((city) => city.code !== destinationCity?.code)?.code : memory?.homeAirport);
  const knownDestination =
    destinationCity ??
    cities.find((city) => city.code !== origin) ??
    cities[0];
  const destinationPlace =
    (knownDestination ? { code: knownDestination.code, name: knownDestination.name } : undefined) ??
    unknownPlace ??
    canonicalizePlace(memory?.recentDestinations[0]);

  const currency = detectCurrency(query);
  const interests = INTERESTS.filter((interest) => query.toLowerCase().includes(interest));
  if (/\bhoneymoon|anniversary|romantic\b/i.test(query) && !interests.includes("romance")) {
    interests.push("romance");
  }

  return {
    query,
    origin,
    originName: originCity?.name,
    destination: destinationPlace?.code,
    destinationName: destinationPlace?.name,
    ...detectDates(query),
    nights: detectNights(query),
    travelers: detectTravelers(query),
    budget: detectBudget(query, currency),
    currency,
    cabin: detectCabin(query) ?? memory?.preferredCabin,
    interests: interests.length ? interests : memory?.consent ? memory.interests : [],
    productTypes: detectProductTypes(query),
  };
}
