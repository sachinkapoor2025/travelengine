import type { City } from "./types";

export const CITIES: City[] = [
  { code: "DXB", name: "Dubai", country: "UAE", aliases: ["dubai", "dxb"] },
  { code: "AUH", name: "Abu Dhabi", country: "UAE", aliases: ["abu dhabi", "auh"] },
  { code: "BOM", name: "Mumbai", country: "India", aliases: ["mumbai", "bombay", "bom"] },
  { code: "DEL", name: "Delhi", country: "India", aliases: ["delhi", "new delhi", "del"] },
  { code: "BLR", name: "Bengaluru", country: "India", aliases: ["bengaluru", "bangalore", "blr"] },
  { code: "GOI", name: "Goa", country: "India", aliases: ["goa", "goi"] },
  { code: "JAI", name: "Jaipur", country: "India", aliases: ["jaipur", "jai"] },
  { code: "LHR", name: "London", country: "UK", aliases: ["london", "lhr", "heathrow"] },
  { code: "CDG", name: "Paris", country: "France", aliases: ["paris", "cdg"] },
  { code: "SIN", name: "Singapore", country: "Singapore", aliases: ["singapore", "sin"] },
  { code: "DPS", name: "Bali", country: "Indonesia", aliases: ["bali", "dps", "denpasar"] },
  { code: "NRT", name: "Tokyo", country: "Japan", aliases: ["tokyo", "nrt", "hnd"] },
  { code: "IST", name: "Istanbul", country: "Turkey", aliases: ["istanbul", "ist"] },
  { code: "JFK", name: "New York", country: "USA", aliases: ["new york", "nyc", "jfk"] },
  { code: "MLE", name: "Maldives", country: "Maldives", aliases: ["maldives", "male", "mle"] },
  { code: "BKK", name: "Bangkok", country: "Thailand", aliases: ["bangkok", "bkk"] },
  { code: "OSL", name: "Norway", country: "Norway", aliases: ["norway", "oslo", "osl", "bergen", "fjord", "fjords"] },
  { code: "FCO", name: "Rome", country: "Italy", aliases: ["rome", "fco", "italy"] },
  { code: "BCN", name: "Barcelona", country: "Spain", aliases: ["barcelona", "bcn", "spain"] },
];

export function resolveCity(value?: string): City | undefined {
  if (!value) return undefined;
  const needle = value.trim().toLowerCase();
  return (
    cityByCode(needle) ??
    CITIES.find((city) => city.name.toLowerCase() === needle || city.country.toLowerCase() === needle) ??
    findCity(needle)
  );
}

export function findCity(text: string): City | undefined {
  const haystack = text.toLowerCase();
  return CITIES.find((city) =>
    city.aliases.some((alias) => haystack.includes(alias)),
  );
}

export function findCitiesInOrder(text: string): City[] {
  const haystack = text.toLowerCase();
  return CITIES.map((city) => {
    const index = Math.min(
      ...city.aliases
        .map((alias) => haystack.indexOf(alias))
        .filter((value) => value >= 0),
    );
    return { city, index };
  })
    .filter((entry) => Number.isFinite(entry.index))
    .sort((a, b) => a.index - b.index)
    .map((entry) => entry.city);
}

export function cityByCode(code: string): City | undefined {
  return CITIES.find((city) => city.code === code.toUpperCase());
}

export function slugPlace(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function titlePlace(value: string): string {
  return value
    .trim()
    .replace(/[-_]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

const PLACE_NAMES: Record<string, string> = {
  lasvegas: "Las Vegas",
  "las vegas": "Las Vegas",
  newyork: "New York",
  losangeles: "Los Angeles",
  "los angeles": "Los Angeles",
  sanfrancisco: "San Francisco",
  hongkong: "Hong Kong",
  abudhabi: "Abu Dhabi",
};

export function canonicalizePlace(value?: string): { code: string; name: string } | undefined {
  if (!value?.trim()) return undefined;
  const known = resolveCity(value);
  if (known) return { code: known.code, name: known.name };
  const alias = PLACE_NAMES[value.trim().toLowerCase()] ?? PLACE_NAMES[slugPlace(value).replace(/-/g, "")];
  if (alias) return { code: slugPlace(alias), name: alias };
  const trimmed = value.trim();
  if (/^[A-Za-z]{3}$/.test(trimmed)) return undefined;
  const name = titlePlace(trimmed);
  const code = slugPlace(name);
  if (!name || code.length < 2) return undefined;
  return { code, name };
}

export function placeName(codeOrName?: string, fallbackName?: string): string | undefined {
  if (fallbackName?.trim()) return titlePlace(fallbackName);
  if (!codeOrName) return undefined;
  return cityByCode(codeOrName)?.name ?? titlePlace(codeOrName);
}
