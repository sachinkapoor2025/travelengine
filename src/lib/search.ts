import { cityByCode } from "./cities";
import { INVENTORY } from "./inventory";
import { parseIntent } from "./nlu";
import { SANDBOX_REWARDS } from "./rewards";
import type {
  Attribution,
  ItineraryDay,
  SearchResponse,
  TravelOffer,
  TravelerMemory,
} from "./types";

function scoreOffer(offer: TravelOffer, destination: string | undefined, interests: string[], budget?: number): number {
  let score = 10;
  if (destination && offer.destination === destination) score += 40;
  if (destination && offer.origin === destination) score -= 20;
  for (const interest of interests) {
    if (offer.tags.includes(interest) || offer.title.toLowerCase().includes(interest)) score += 8;
  }
  if (budget) {
    if (offer.price <= budget) score += 12;
    else score -= Math.min(30, Math.round((offer.price - budget) / 40));
  }
  if (offer.type === "package") score += 4;
  return score;
}

function buildItinerary(destination: string | undefined, nights = 3): ItineraryDay[] {
  const city = destination ? cityByCode(destination) : undefined;
  const place = city?.name ?? "your destination";
  return Array.from({ length: Math.min(Math.max(nights, 2), 6) }, (_, index) => ({
    day: index + 1,
    title: index === 0 ? `Arrive in ${place}` : index === nights - 1 ? `Depart ${place}` : `${place} day ${index + 1}`,
    plan:
      index === 0
        ? `Settle in, take a short neighbourhood walk, and keep the evening light.`
        : `A paced day in ${place}: one anchor experience, unhurried meals, and time to wander.`,
  }));
}

export function searchTravel(
  query: string,
  memory: TravelerMemory,
  attribution: Attribution,
): SearchResponse {
  const intent = parseIntent(query, memory.consent ? memory : undefined);
  const ranked = INVENTORY.filter((offer) => !offer.sponsored)
    .filter((offer) => intent.productTypes.includes(offer.type))
    .filter((offer) => {
      if (!intent.destination) return true;
      if (offer.type === "flight") {
        return (
          offer.destination === intent.destination &&
          (!intent.origin || offer.origin === intent.origin)
        );
      }
      return offer.destination === intent.destination;
    })
    .map((offer) => ({
      offer,
      score: scoreOffer(offer, intent.destination, intent.interests, intent.budget),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((entry) => entry.offer);

  const sponsored = INVENTORY.filter((offer) => offer.sponsored)
    .filter((offer) => !intent.destination || offer.destination === intent.destination)
    .slice(0, 2);

  return {
    sandbox: true,
    inventoryLabel: "Sandbox inventory — sample fares, stays and experiences. Live supplier APIs are not connected.",
    intent,
    results: ranked,
    sponsored,
    itinerary: buildItinerary(intent.destination, intent.nights ?? 3),
    rewards: SANDBOX_REWARDS,
    attribution,
    personalizationApplied: Boolean(memory.consent),
  };
}
