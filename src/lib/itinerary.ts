import { placeName } from "./cities";
import type { ItineraryDay } from "./types";

type DayPlan = [string, string, string, string];

const HIGHLIGHTS: Record<string, DayPlan[]> = {
  chicago: [
    ["Arrive in Chicago", "Land and settle near the river.", "Walk the Riverwalk and Michigan Avenue.", "Dinner downtown, then an early night."],
    ["Architecture and the lake", "Take the Chicago Architecture Center river cruise.", "Visit Millennium Park and Cloud Gate.", "See the skyline from a high terrace."],
    ["Art and neighbourhoods", "Spend the morning at the Art Institute.", "Walk the West Loop for galleries and lunch.", "Try a classic Chicago deep-dish or tavern-style pizza."],
    ["Lakefront pace", "Cycle or walk the Lakefront Trail.", "Browse Navy Pier or a museum campus.", "Catch sunset over Lake Michigan."],
    ["Culture day", "Visit a neighbourhood market or jazz room.", "Explore Hyde Park or Pilsen murals.", "Keep dinner close to your stay."],
    ["Slow Chicago day", "Leave space for weather and a second museum.", "Shop or rest in the afternoon.", "A final evening walk by the river."],
    ["Depart Chicago", "Breakfast near the hotel.", "Leave a wide buffer for the airport.", "Keep the last hour unhurried."],
  ],
  mexico: [
    ["Arrive in Mexico", "Settle in and keep the first evening light.", "Take a short neighbourhood walk.", "Eat nearby and rest after the journey."],
    ["Historic centre", "Visit the main plaza and cathedral quarter.", "Walk a market for lunch.", "See the old streets after dusk."],
    ["Museums and courtyards", "Choose one major museum in the morning.", "Pause in a shaded courtyard.", "Try regional dishes for dinner."],
    ["Local flavour", "Join a food walk or market morning.", "Leave the afternoon open.", "Watch the city slow down in the evening."],
    ["Day trip or parks", "Take a short trip outside the centre if energy allows.", "Return for a quiet afternoon.", "Keep dinner simple and local."],
    ["Slow Mexico day", "Repeat a favourite street or cafe.", "Leave room for weather.", "Pack without rushing."],
    ["Depart Mexico", "Breakfast near the stay.", "Leave a wide airport buffer.", "Keep the last hour calm."],
  ],
  finland: [
    ["Arrive in Helsinki", "Land and walk the harbour.", "See the Market Square.", "Keep dinner close to the stay."],
    ["Design and sauna", "Visit a design district or museum.", "Try a public sauna if you wish.", "Walk the waterfront at dusk."],
    ["Toward the lakes or north", "Take a scenic transfer.", "Settle into a quieter town.", "Keep the evening slow."],
    ["Nature day", "Walk a forest or lakeside trail.", "Leave weather room.", "Warm dinner indoors."],
    ["Local towns", "Explore a wooden old town or harbour.", "Cafe pause in the afternoon.", "Early night."],
    ["Slow Finland day", "Leave space for snow, light, or a second walk.", "Pack calmly.", "Last local meal."],
    ["Depart Finland", "Return toward the airport.", "Keep a wide buffer.", "Leave unhurried."],
  ],
  "las-vegas": [
    ["Arrive in Las Vegas", "Settle in and keep the first evening light.", "Walk a short stretch of the Strip.", "Dinner nearby, then rest."],
    ["Icons and downtown", "See the main Strip landmarks in daylight.", "Visit downtown or Fremont Street.", "Choose one evening show or stay in."],
    ["Desert edge", "Take a morning trip toward Red Rock.", "Return for a slow afternoon.", "Keep dinner easy."],
    ["Pools and pace", "Leave the morning unhurried.", "One museum or neighbourhood stop.", "Evening walk without a packed schedule."],
    ["Food day", "Brunch away from the busiest rooms.", "Explore a local dining street.", "Keep the night flexible."],
    ["Slow Vegas day", "Rest, shop, or repeat a favourite view.", "Pack in the afternoon.", "Last easy dinner."],
    ["Depart Las Vegas", "Breakfast near the stay.", "Leave a wide airport buffer.", "Keep the last hour calm."],
  ],
  dubai: [
    ["Arrive in Dubai", "Settle in and keep the first evening light.", "Walk a marina or creek edge.", "Dinner nearby."],
    ["Old and new", "Visit Al Fahidi and the creek.", "Cross to a modern district.", "See the skyline after dusk."],
    ["Desert evening", "Keep the morning slow.", "Rest in the afternoon heat.", "Take a desert dinner if you wish."],
    ["Coast and souks", "Walk a beach or harbour.", "Browse a souk.", "Keep dinner local."],
    ["Slow Dubai day", "Pool, cafe, or a second neighbourhood.", "Leave weather room.", "Pack calmly."],
    ["Depart Dubai", "Breakfast near the stay.", "Leave a wide airport buffer.", "Keep the last hour unhurried."],
  ],
  norway: [
    ["Arrive in Oslo", "Land and walk the harbour.", "See the Opera House from outside.", "Keep the first evening light."],
    ["Oslo museums and waterfront", "Visit one museum without rushing.", "Walk Aker Brygge.", "Dinner near the water."],
    ["Oslo to the fjords", "Take the scenic rail west.", "Settle into a fjord town.", "Short evening walk."],
    ["Fjord cruise day", "Spend the day on the water.", "Walk a village along the route.", "Keep dinner close."],
    ["Bergen harbour and viewpoints", "Walk Bryggen.", "Ride the funicular if weather allows.", "Harbour dinner."],
    ["Slow scenic day", "Leave space for weather or a viewpoint.", "Pack calmly.", "Last local meal."],
    ["Depart Norway", "Return toward Oslo or Bergen airport.", "Keep a wide buffer.", "Leave unhurried."],
  ],
};

function genericDays(place: string): DayPlan[] {
  return [
    [`Arrive in ${place}`, `Land in ${place} and settle into your stay.`, "Take a short neighbourhood walk.", "Keep dinner close and the evening light."],
    [`${place} first look`, `Start with the historic centre or waterfront of ${place}.`, "Choose one museum, market, or viewpoint.", "Eat where locals linger after dusk."],
    [`${place} flavour`, "Walk a market or food street in the morning.", "Leave the afternoon open.", "Try one regional dish for dinner."],
    [`${place} outdoors`, "Take a park, coast, or scenic half-day.", "Rest in the afternoon.", "Keep the evening unhurried."],
    [`${place} neighbourhoods`, "Explore a second district at an easy pace.", "Cafe pause in the afternoon.", "Stay close to your hotel for dinner."],
    [`Slow ${place} day`, "Repeat a favourite street or view.", "Leave room for weather.", "Pack without rushing."],
    [`Depart ${place}`, "Breakfast near the stay.", "Leave a wide buffer for the journey home.", "Keep the last hour calm."],
  ];
}

function keyFor(destination?: string, destinationName?: string): string {
  return (destinationName || destination || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toDay(index: number, plan: DayPlan): ItineraryDay {
  const [title, morning, afternoon, evening] = plan;
  return {
    day: index + 1,
    title,
    morning,
    afternoon,
    evening,
    plan: `${morning} ${afternoon} ${evening}`,
  };
}

export function buildItinerary(
  destination: string | undefined,
  destinationName: string | undefined,
  nights = 3,
): ItineraryDay[] {
  const place = destinationName ?? (destination ? placeName(destination) : undefined) ?? "your destination";
  const days = Math.min(Math.max(nights, 2), 10);
  const catalog = HIGHLIGHTS[keyFor(destination, place)] ?? HIGHLIGHTS[keyFor(destination)] ?? genericDays(place);
  const source = catalog.length >= days ? catalog : [...catalog, ...genericDays(place)].slice(0, days);

  return Array.from({ length: days }, (_, index) => {
    if (index === 0) return toDay(index, source[0] ?? genericDays(place)[0]);
    if (index === days - 1) {
      const depart = catalog[catalog.length - 1] ?? genericDays(place)[6];
      return toDay(index, [`Depart ${place}`, depart[1], depart[2], depart[3]]);
    }
    const middle = source[Math.min(index, source.length - 2)] ?? genericDays(place)[Math.min(index, 5)];
    return toDay(index, middle);
  });
}
