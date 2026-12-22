import { cityByCode, placeName } from "./cities";
import { generateDestinationInventory, INVENTORY } from "./inventory";
import { generateItinerary, resolveIntent } from "./llm";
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

const NORWAY_DAYS = [
  ["Arrive in Oslo", "Land in Oslo, walk the harbour, and keep the first evening light."],
  ["Oslo museums and waterfront", "See the Opera House, Aker Brygge, and one museum without rushing."],
  ["Oslo to the fjords", "Take the scenic rail west and settle into a fjord town for the night."],
  ["Fjord cruise day", "Spend the day on the water, with short walks in the villages along the route."],
  ["Bergen harbour and viewpoints", "Walk Bryggen, ride the funicular, and keep dinner close to the harbour."],
  ["Slow scenic day", "Leave space for weather, a short hike, or a second fjord viewpoint."],
  ["Depart Norway", "Return toward Oslo or Bergen airport and leave with a wide buffer."],
];

function buildItinerary(destination: string | undefined, destinationName: string | undefined, nights = 3): ItineraryDay[] {
  const place = destinationName ?? (destination ? placeName(destination) : undefined) ?? "your destination";
  const days = Math.min(Math.max(nights, 2), 10);
  return Array.from({ length: days }, (_, index) => {
    if (destination === "OSL" && NORWAY_DAYS[index]) {
      return { day: index + 1, title: NORWAY_DAYS[index][0], plan: NORWAY_DAYS[index][1] };
    }
    return {
      day: index + 1,
      title: index === 0 ? `Arrive in ${place}` : index === days - 1 ? `Depart ${place}` : `${place} day ${index + 1}`,
      plan:
        index === 0
          ? `Arrive in ${place}, settle in, and keep the first evening light.`
          : index === days - 1
            ? `Leave a buffer for the journey home from ${place}.`
            : `A paced day in ${place}: one local highlight, unhurried meals, and time to wander.`,
    };
  });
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
