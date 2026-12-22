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
];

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
