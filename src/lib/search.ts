import { cityByCode, placeName } from "./cities";
import { generateDestinationInventory, INVENTORY } from "./inventory";
import { buildItinerary } from "./itinerary";
import { generateItinerary, resolveIntent } from "./llm";
import { SANDBOX_REWARDS } from "./rewards";
import type {
  Attribution,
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

function inventoryForSearch(destination: string, destinationName: string, origin?: string, nights?: number): TravelOffer[] {
  if (cityByCode(destination)) {
    return INVENTORY.filter((offer) => offer.destination === destination);
  }
  return generateDestinationInventory(destination, destinationName, { origin, nights });
}

export async function searchTravel(
  query: string,
  memory: TravelerMemory,
  attribution: Attribution,
): Promise<SearchResponse> {
  const intent = await resolveIntent(query, memory.consent ? memory : undefined);
  const destinationName = intent.destinationName ?? placeName(intent.destination);
  const catalog = intent.destination && destinationName
    ? inventoryForSearch(intent.destination, destinationName, intent.origin, intent.nights)
    : [];

  const ranked = catalog
    .filter((offer) => !offer.sponsored)
    .filter((offer) => intent.productTypes.includes(offer.type))
    .filter((offer) => {
      if (!intent.destination) return false;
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

  const sponsored = catalog
    .filter((offer) => offer.sponsored)
    .filter((offer) => Boolean(intent.destination) && offer.destination === intent.destination)
    .slice(0, 2);

  const generatedItinerary = await generateItinerary(query, destinationName, intent.nights ?? 3);
  const notice = !intent.destination
    ? "Tell TRAVLS the place you want to visit, and results will follow that request."
    : undefined;

  return {
    sandbox: true,
    inventoryLabel: "Sandbox inventory — sample fares, stays and experiences. Live supplier APIs are not connected.",
    intent,
    results: ranked,
    sponsored,
    itinerary: generatedItinerary ?? buildItinerary(intent.destination, destinationName, intent.nights ?? 3),
    rewards: SANDBOX_REWARDS,
    attribution,
    personalizationApplied: Boolean(memory.consent),
    notice,
  };
}
