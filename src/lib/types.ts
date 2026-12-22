export type ProductType = "flight" | "hotel" | "experience" | "package";

export type InventorySource = "sandbox";

export interface City {
  code: string;
  name: string;
  country: string;
  aliases: string[];
}

export interface SearchIntent {
  query: string;
  origin?: string;
  originName?: string;
  destination?: string;
  destinationName?: string;
  startDate?: string;
  endDate?: string;
  nights?: number;
  travelers: number;
  budget?: number;
  currency: "USD" | "AED" | "INR";
  cabin?: "economy" | "premium" | "business";
  interests: string[];
  productTypes: ProductType[];
}

export interface TravelOffer {
  id: string;
  type: ProductType;
  title: string;
  subtitle: string;
  origin?: string;
  destination: string;
  destinationName: string;
  price: number;
  currency: "USD";
  sponsored: boolean;
  sponsorName?: string;
  tags: string[];
  summary: string;
  details: Record<string, string | number>;
  source: InventorySource;
}

export interface ItineraryDay {
  day: number;
  title: string;
  plan: string;
  morning?: string;
  afternoon?: string;
  evening?: string;
}

export interface SearchResponse {
  sandbox: true;
  inventoryLabel: string;
  intent: SearchIntent;
  results: TravelOffer[];
  sponsored: TravelOffer[];
  itinerary: ItineraryDay[];
  rewards: RewardOpportunity[];
  attribution: Attribution;
  personalizationApplied: boolean;
  notice?: string;
}

export interface CryptoQuote {
  asset: "USDT";
  network: "BSC";
  amount: number;
  usdReference: number;
}

export interface Quote {
  id: string;
  offerId: string;
  offerTitle: string;
  price: number;
  currency: "USD";
  crypto: CryptoQuote;
  travelers: number;
  expiresAt: string;
  sandbox: true;
  requiresApproval: true;
}

export interface CryptoPayment {
  id: string;
  bookingId: string;
  asset: "USDT";
  network: "BSC";
  amount: number;
  depositAddress: string;
  status: "awaiting_payment" | "paid_sandbox";
  sandbox: true;
  label: string;
}

export interface Booking {
  id: string;
  quoteId: string;
  offerId: string;
  offerTitle: string;
  status: "awaiting_payment" | "paid_sandbox";
  price: number;
  currency: "USD";
  crypto: CryptoQuote;
  payment: CryptoPayment;
  travelers: number;
  sandbox: true;
  createdAt: string;
  attribution: Attribution;
}

export interface RewardOpportunity {
  id: string;
  title: string;
  description: string;
  tier: "sandbox";
  label: "Sandbox concept";
}

export interface TravelerMemory {
  consent: boolean;
  homeAirport?: string;
  preferredCabin?: SearchIntent["cabin"];
  budgetBand?: "value" | "comfort" | "premium";
  interests: string[];
  recentDestinations: string[];
}

export interface Attribution {
  agentId: string;
  sessionId: string;
  channel: "travls-web" | "mcp" | "external-agent";
}
