import { CITIES, cityByCode, placeName, slugPlace, titlePlace } from "./cities";
import type { ProductType, TravelOffer } from "./types";

const AIRLINES = ["Emirates", "Etihad", "IndiGo", "Air India", "Qatar Airways", "Singapore Airlines"];
const HOTEL_STYLES = ["boutique", "beach", "city", "family", "wellness"];
const GENERATED_HOTEL_STYLES = ["boutique", "city", "design", "family", "wellness"];

function hash(input: string): number {
  return [...input].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0, 7);
}

function money(seed: string, min: number, max: number): number {
  return min + (hash(seed) % (max - min + 1));
}

function flightOffers(): TravelOffer[] {
  const offers: TravelOffer[] = [];
  for (const origin of CITIES) {
    for (const destination of CITIES) {
      if (origin.code === destination.code) continue;
      const seed = `${origin.code}-${destination.code}`;
      const airline = AIRLINES[hash(seed) % AIRLINES.length];
      const price = money(seed, 180, 1450);
      offers.push({
        id: `flt_${origin.code}_${destination.code}`,
        type: "flight",
        title: `${origin.name} to ${destination.name}`,
        subtitle: `${airline} · ${hash(seed) % 2 === 0 ? "Nonstop" : "1 stop"}`,
        origin: origin.code,
        destination: destination.code,
        destinationName: destination.name,
        price,
        currency: "USD",
        sponsored: false,
        tags: [airline.toLowerCase(), origin.country.toLowerCase(), destination.country.toLowerCase()],
        summary: `Sandbox fare from ${origin.code} to ${destination.code} on ${airline}.`,
        details: {
          airline,
          durationHours: 2 + (hash(seed) % 12),
          stops: hash(seed) % 2,
          cabin: "economy",
        },
        source: "sandbox",
      });
    }
  }
  return offers;
}

function hotelOffers(): TravelOffer[] {
  return CITIES.flatMap((city) =>
    HOTEL_STYLES.map((style) => {
      const seed = `${city.code}-hotel-${style}`;
      const nightly = money(seed, 70, 620);
      return {
        id: `htl_${city.code}_${style}`,
        type: "hotel" as const,
        title: `${city.name} ${style} stay`,
        subtitle: `3 nights · ${city.country}`,
        destination: city.code,
        destinationName: city.name,
        price: nightly * 3,
        currency: "USD" as const,
        sponsored: false,
        tags: [style, city.name.toLowerCase(), "hotel"],
        summary: `Sandbox ${style} hotel in ${city.name}, priced as a 3-night stay.`,
        details: {
          nightly,
          nights: 3,
          rating: 4 + (hash(seed) % 10) / 10,
          style,
        },
        source: "sandbox" as const,
      };
    }),
  );
}

function experienceOffers(): TravelOffer[] {
  const catalog: Array<[string, string, string, number]> = [
    ["DXB", "Desert dinner under the stars", "culture", 145],
    ["DXB", "Old Dubai creek and souk walk", "culture", 55],
    ["AUH", "Louvre Abu Dhabi after hours", "culture", 90],
    ["BOM", "Colaba food and heritage trail", "food", 40],
    ["DEL", "Sunrise at Humayun's Tomb", "culture", 35],
    ["GOI", "Spice farm lunch in South Goa", "food", 48],
    ["JAI", "Amber Fort photo walk", "culture", 42],
    ["DPS", "Ubud rice terrace morning", "nature", 60],
    ["MLE", "Sandbank picnic for two", "romance", 220],
    ["SIN", "Hawker tasting in Maxwell", "food", 50],
    ["NRT", "Tsukiji outer market breakfast", "food", 75],
    ["CDG", "Seine evening cruise", "romance", 85],
    ["LHR", "West End night with supper", "culture", 160],
    ["IST", "Bosphorus sunset ferry", "culture", 45],
    ["BKK", "Canal longtail and temple loop", "culture", 38],
    ["JFK", "Brooklyn food crawl", "food", 95],
    ["BLR", "Nandi Hills sunrise drive", "nature", 44],
    ["OSL", "Oslo fjord evening cruise", "nature", 88],
    ["OSL", "Bergen Bryggen walking tour", "culture", 42],
    ["FCO", "Trastevere evening food walk", "food", 64],
    ["BCN", "Gothic Quarter tapas route", "food", 58],
  ];

  return catalog.map(([code, title, tag, price]) => {
    const city = cityByCode(code)!;
    return {
      id: `exp_${code}_${title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      type: "experience" as const,
      title,
      subtitle: `${city.name} · guided`,
      destination: city.code,
      destinationName: city.name,
      price,
      currency: "USD" as const,
      sponsored: false,
      tags: [tag, city.name.toLowerCase(), "experience"],
      summary: `Sandbox experience in ${city.name}.`,
      details: { durationHours: 3, tag },
      source: "sandbox" as const,
    };
  });
}

function packageOffers(): TravelOffer[] {
  return [
    ["DXB", "Dubai long weekend", 890, ["city", "shopping"]],
    ["MLE", "Maldives overwater escape", 2400, ["romance", "beach"]],
    ["DPS", "Bali wellness week", 1280, ["wellness", "nature"]],
    ["GOI", "Goa beach reset", 640, ["beach", "food"]],
    ["JAI", "Rajasthan heritage circuit", 980, ["culture"]],
    ["NRT", "Tokyo food and design", 1750, ["food", "city"]],
    ["CDG", "Paris anniversary stay", 1620, ["romance", "culture"]],
    ["SIN", "Singapore family stopover", 1100, ["family", "city"]],
    ["OSL", "Norway fjord week", 1890, ["nature", "culture"]],
    ["FCO", "Rome classic week", 1420, ["culture", "food"]],
    ["BCN", "Barcelona city and coast", 1310, ["food", "city"]],
  ].map(([code, title, price, tags]) => {
    const city = cityByCode(code as string)!;
    return {
      id: `pkg_${code}`,
      type: "package" as const,
      title: title as string,
      subtitle: `${city.name} · flights + stay`,
      destination: city.code,
      destinationName: city.name,
      price: price as number,
      currency: "USD" as const,
      sponsored: false,
      tags: [...(tags as string[]), city.name.toLowerCase(), "package"],
      summary: `Sandbox package for ${city.name}, combining travel and stay.`,
      details: { nights: 4, includes: "flight + hotel" },
      source: "sandbox" as const,
    };
  });
}

const SPONSORED: TravelOffer[] = [
  {
    id: "spo_dxb_marina",
    type: "hotel",
    title: "Marina skyline suite",
    subtitle: "Dubai · sponsored stay",
    destination: "DXB",
    destinationName: "Dubai",
    price: 540,
    currency: "USD",
    sponsored: true,
    sponsorName: "Harbour & Palm Collection",
    tags: ["dubai", "hotel", "sponsored"],
    summary: "Disclosed sponsored hotel placement for Dubai searches.",
    details: { nights: 3, rating: 4.8 },
    source: "sandbox",
  },
  {
    id: "spo_mle_villa",
    type: "package",
    title: "Lagoon villa with seaplane",
    subtitle: "Maldives · sponsored escape",
    destination: "MLE",
    destinationName: "Maldives",
    price: 2680,
    currency: "USD",
    sponsored: true,
    sponsorName: "Atoll House",
    tags: ["maldives", "romance", "sponsored"],
    summary: "Disclosed sponsored package for Maldives and honeymoon intent.",
    details: { nights: 5, includes: "villa + seaplane" },
    source: "sandbox",
  },
  {
    id: "spo_goi_villa",
    type: "hotel",
    title: "Assagao garden villa",
    subtitle: "Goa · sponsored stay",
    destination: "GOI",
    destinationName: "Goa",
    price: 410,
    currency: "USD",
    sponsored: true,
    sponsorName: "Coastal Key Homes",
    tags: ["goa", "beach", "sponsored"],
    summary: "Disclosed sponsored villa placement for Goa searches.",
    details: { nights: 3, rating: 4.7 },
    source: "sandbox",
  },
];

export const INVENTORY: TravelOffer[] = [
  ...flightOffers(),
  ...hotelOffers(),
  ...experienceOffers(),
  ...packageOffers(),
  ...SPONSORED,
];

const GENERATED_ORIGINS = ["BOM", "DEL", "DXB", "LHR", "SIN"];

function generatedHotel(
  destination: string,
  destinationName: string,
  style: string,
  nights: number,
): TravelOffer {
  const seed = `${destination}-hotel-${style}-${nights}`;
  const nightly = money(seed, 70, 620);
  return {
    id: `gen_htl_${destination}_${style}_${nights}`,
    type: "hotel",
    title: `${destinationName} ${style} stay`,
    subtitle: `${nights} nights · ${destinationName}`,
    destination,
    destinationName,
    price: nightly * nights,
    currency: "USD",
    sponsored: false,
    tags: [style, destinationName.toLowerCase(), "hotel"],
    summary: `Sandbox ${style} hotel in ${destinationName}, priced as a ${nights}-night stay.`,
    details: {
      nightly,
      nights,
      rating: 4 + (hash(seed) % 10) / 10,
      style,
    },
    source: "sandbox",
  };
}

function generatedExperience(
  destination: string,
  destinationName: string,
  title: string,
  tag: string,
  price: number,
): TravelOffer {
  return {
    id: `gen_exp_${destination}_${slugPlace(title)}`,
    type: "experience",
    title,
    subtitle: `${destinationName} · guided`,
    destination,
    destinationName,
    price,
    currency: "USD",
    sponsored: false,
    tags: [tag, destinationName.toLowerCase(), "experience"],
    summary: `Sandbox experience in ${destinationName}.`,
    details: { durationHours: 3, tag },
    source: "sandbox",
  };
}

function generatedFlight(
  origin: string,
  destination: string,
  destinationName: string,
): TravelOffer {
  const originName = placeName(origin) ?? origin.toUpperCase();
  const seed = `${origin}-${destination}`;
  const airline = AIRLINES[hash(seed) % AIRLINES.length];
  return {
    id: `gen_flt_${slugPlace(origin)}_${destination}`,
    type: "flight",
    title: `${originName} to ${destinationName}`,
    subtitle: `${airline} · ${hash(seed) % 2 === 0 ? "Nonstop" : "1 stop"}`,
    origin,
    destination,
    destinationName,
    price: money(seed, 180, 1450),
    currency: "USD",
    sponsored: false,
    tags: [airline.toLowerCase(), destinationName.toLowerCase()],
    summary: `Sandbox fare from ${originName} to ${destinationName} on ${airline}.`,
    details: {
      airline,
      durationHours: 2 + (hash(seed) % 12),
      stops: hash(seed) % 2,
      cabin: "economy",
    },
    source: "sandbox",
  };
}

export function generateDestinationInventory(
  destination: string,
  destinationName: string,
  options?: { origin?: string; nights?: number },
): TravelOffer[] {
  const nights = Math.min(Math.max(options?.nights ?? 3, 1), 14);
  const origins = [...new Set([options?.origin, ...GENERATED_ORIGINS].filter(Boolean))] as string[];
  const experiences = [
    generatedExperience(destination, destinationName, `${destinationName} old town walk`, "culture", money(`${destination}-walk`, 35, 90)),
    generatedExperience(destination, destinationName, `${destinationName} food trail`, "food", money(`${destination}-food`, 40, 120)),
    generatedExperience(destination, destinationName, `${destinationName} nature half-day`, "nature", money(`${destination}-nature`, 45, 140)),
  ];

  return [
    {
      id: `gen_pkg_${destination}_${nights}`,
      type: "package",
      title: `${destinationName} ${nights}-day escape`,
      subtitle: `${destinationName} · flights + stay`,
      destination,
      destinationName,
      price: money(`${destination}-pkg-${nights}`, 640, 2400),
      currency: "USD",
      sponsored: false,
      tags: [destinationName.toLowerCase(), "package"],
      summary: `Sandbox package for ${destinationName}, combining travel and stay.`,
      details: { nights, includes: "flight + hotel" },
      source: "sandbox",
    },
    ...GENERATED_HOTEL_STYLES.map((style) => generatedHotel(destination, destinationName, style, nights)),
    ...experiences,
    ...origins
      .filter((origin) => origin.toLowerCase() !== destination.toLowerCase())
      .map((origin) => generatedFlight(origin, destination, destinationName)),
  ];
}

function reconstructGeneratedOffer(id: string): TravelOffer | undefined {
  const hotel = id.match(/^gen_htl_([a-z0-9-]+)_([a-z]+)_(\d+)$/);
  if (hotel) {
    const destination = hotel[1];
    return generatedHotel(destination, titlePlace(destination), hotel[2], Number(hotel[3]));
  }

  const pack = id.match(/^gen_pkg_([a-z0-9-]+)_(\d+)$/);
  if (pack) {
    return generateDestinationInventory(pack[1], titlePlace(pack[1]), { nights: Number(pack[2]) }).find(
      (offer) => offer.id === id,
    );
  }

  const experience = id.match(/^gen_exp_([a-z0-9-]+)_(.+)$/);
  if (experience) {
    return generateDestinationInventory(experience[1], titlePlace(experience[1])).find((offer) => offer.id === id);
  }

  const flight = id.match(/^gen_flt_([a-z0-9-]+)_([a-z0-9-]+)$/);
  if (flight) {
    const origin = flight[1].length === 3 ? flight[1].toUpperCase() : flight[1];
    return generatedFlight(origin, flight[2], titlePlace(flight[2]));
  }

  return undefined;
}

export function getOffer(id: string): TravelOffer | undefined {
  return INVENTORY.find((offer) => offer.id === id) ?? reconstructGeneratedOffer(id);
}

export function offersByType(type: ProductType): TravelOffer[] {
  return INVENTORY.filter((offer) => offer.type === type && !offer.sponsored);
}
