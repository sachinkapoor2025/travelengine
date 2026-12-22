import { findCitiesInOrder } from "./cities";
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
  if (/\b(package|itinerary)\b/i.test(query)) types.push("package");
  return types.length ? types : ["flight", "hotel", "experience", "package"];
}

function cityAfter(query: string, preposition: string) {
  const match = query.match(new RegExp(`\\b${preposition}\\s+([a-zA-Z][a-zA-Z\\s]{1,40})`, "i"));
  return match ? findCitiesInOrder(match[1])[0] : undefined;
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

  const origin =
    originCity?.code ??
    (cities.length > 1 ? cities.find((city) => city.code !== destinationCity?.code)?.code : memory?.homeAirport);
  const destination =
    destinationCity?.code ??
    cities.find((city) => city.code !== origin)?.code ??
    cities[0]?.code ??
    memory?.recentDestinations[0];

  const currency = detectCurrency(query);
  const interests = INTERESTS.filter((interest) => query.toLowerCase().includes(interest));
  if (/\bhoneymoon|anniversary|romantic\b/i.test(query) && !interests.includes("romance")) {
    interests.push("romance");
  }

  return {
    query,
    origin,
    destination,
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
