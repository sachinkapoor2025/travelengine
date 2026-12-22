import type { SearchResponse, TravelOffer } from "./types";

export interface SpeechRecognitionResultLike {
  0: { transcript: string };
  isFinal: boolean;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<SpeechRecognitionResultLike> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

let speakGeneration = 0;
let keepAliveTimer: number | null = null;

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as SpeechWindow;
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  return Recognition ? new Recognition() : null;
}

export const VOICE_PAUSE_MS = 5000;

const WAKE_WORD =
  /\b(?:hi|hey|hello|ok|okay)[,.]?\s+(?:travy|travvy|travie|travi)\b[,.]?/gi;

export function speechErrorMessage(error: string): string {
  if (error === "not-allowed" || error === "service-not-allowed") {
    return "Microphone access is needed to speak your trip. Allow the microphone, or type instead.";
  }
  if (error === "no-speech") {
    return "I did not hear a trip request. Say Hi Travy and try again.";
  }
  return "Speaking failed. Type the trip, or tap Speak again.";
}

export function hasWakeWord(text: string): boolean {
  WAKE_WORD.lastIndex = 0;
  return WAKE_WORD.test(text);
}

export function stripWakeWord(text: string): string {
  WAKE_WORD.lastIndex = 0;
  return text.replace(WAKE_WORD, " ").replace(/\s+/g, " ").trim();
}

export function joinSpeech(...parts: string[]): string {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function canSpeakAloud(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function unlockSpeech(): void {
  if (!canSpeakAloud()) return;
  window.speechSynthesis.cancel();
  const warm = new SpeechSynthesisUtterance(" ");
  warm.volume = 0;
  window.speechSynthesis.speak(warm);
}

export function stopSpeaking(): void {
  speakGeneration += 1;
  stopKeepAlive();
  if (!canSpeakAloud()) return;
  window.speechSynthesis.cancel();
}

export function speakAloud(text: string, onEnd?: () => void): boolean {
  const spoken = text.trim();
  if (!canSpeakAloud() || !spoken) {
    onEnd?.();
    return false;
  }

  stopSpeaking();
  const generation = speakGeneration;
  const chunks = splitSpeechChunks(spoken);
  startKeepAlive();

  const speakChunk = (index: number) => {
    if (generation !== speakGeneration) return;
    if (index >= chunks.length) {
      stopKeepAlive();
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = navigator.language || "en-US";
    utterance.rate = 1.02;
    utterance.onend = () => speakChunk(index + 1);
    utterance.onerror = () => {
      if (generation !== speakGeneration) return;
      stopKeepAlive();
      onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  window.setTimeout(() => {
    if (generation !== speakGeneration) return;
    speakChunk(0);
  }, 60);
  return true;
}

export function spokenSearchSummary(result: SearchResponse): string {
  const destination = result.intent.destinationName ?? result.intent.destination;
  const offers = [...result.sponsored, ...result.results];
  const parts: string[] = [];

  if (!destination) {
    parts.push(result.notice || "Tell me the place you want to visit, and I will search again.");
    return parts.join(" ");
  }

  const nights = result.intent.nights;
  const travellers =
    result.intent.travelers === 1 ? "1 traveller" : `${result.intent.travelers} travellers`;
  parts.push(
    nights
      ? `I found ${offers.length} options for ${destination}, ${nights} nights, ${travellers}.`
      : `I found ${offers.length} options for ${destination}, ${travellers}.`,
  );

  for (const offer of offers.slice(0, 3)) {
    parts.push(spokenOffer(offer));
  }

  if (offers.length > 3) {
    parts.push(`There are ${offers.length - 3} more options on the page.`);
  }

  if (result.itinerary.length) {
    const days = result.itinerary
      .map((day) => `Day ${day.day}, ${day.title}`)
      .join(". ");
    parts.push(`Here is the itinerary. ${days}.`);
  }

  parts.push("These fares are sandbox sample data.");
  parts.push("Tap Quote on an option when you want to approve a booking.");
  return parts.join(" ");
}

function spokenOffer(offer: TravelOffer): string {
  const sponsored = offer.sponsored ? ` Sponsored by ${offer.sponsorName}.` : "";
  return `${offer.title}, ${offer.price} USDT.${sponsored} ${offer.summary}`;
}

function splitSpeechChunks(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [text];
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const next = `${current} ${sentence}`.trim();
    if (next.length > 180 && current) {
      chunks.push(current);
      current = sentence.trim();
    } else {
      current = next;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function startKeepAlive(): void {
  stopKeepAlive();
  if (!canSpeakAloud()) return;
  keepAliveTimer = window.setInterval(() => {
    if (!window.speechSynthesis.speaking) return;
    window.speechSynthesis.pause();
    window.speechSynthesis.resume();
  }, 10000);
}

function stopKeepAlive(): void {
  if (keepAliveTimer == null) return;
  window.clearInterval(keepAliveTimer);
  keepAliveTimer = null;
}
