"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createSpeechRecognition, speechErrorMessage, type SpeechRecognitionLike } from "@/lib/speech";
import type {
  Booking,
  Quote,
  SearchResponse,
  TravelOffer,
  TravelerMemory,
} from "@/lib/types";

const PROMPTS = [
  "Weekend in Dubai from Mumbai under 80000 INR",
  "Romantic 5 nights in the Maldives for two",
  "Food trip to Tokyo next week",
  "Family package in Singapore",
];

export function TravelApp() {
  const [query, setQuery] = useState(PROMPTS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [memory, setMemory] = useState<TravelerMemory | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [selected, setSelected] = useState<TravelOffer | null>(null);
  const [quotingId, setQuotingId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const resultsRef = useRef<HTMLElement | null>(null);
  const quoteRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const spokenQueryRef = useRef("");

  useEffect(() => {
    fetch("/api/memory")
      .then((response) => response.json())
      .then(setMemory)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!quote) return;
    quoteRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [quote]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const offers = useMemo(() => {
    if (!result) return [];
    return [...result.sponsored, ...result.results];
  }, [result]);

  async function runSearch(nextQuery = query) {
    setLoading(true);
    setError(null);
    setQuote(null);
    setBooking(null);
    setSelected(null);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: nextQuery }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed");
      setResult(data);
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function toggleConsent() {
    const consent = !memory?.consent;
    const response = await fetch("/api/memory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consent,
        homeAirport: memory?.homeAirport || "BOM",
        interests: memory?.interests?.length ? memory.interests : ["food", "culture"],
      }),
    });
    setMemory(await response.json());
  }

  async function requestQuote(offer: TravelOffer) {
    setSelected(offer);
    setBooking(null);
    setQuote(null);
    setError(null);
    setQuotingId(offer.id);
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: offer.id,
          travelers: result?.intent.travelers ?? 1,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not quote");
        return;
      }
      setQuote(data);
    } catch {
      setError("Could not quote");
    } finally {
      setQuotingId(null);
    }
  }

  async function approveBooking() {
    if (!quote) return;
    const response = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quoteId: quote.id, approved: true }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Booking could not start");
      return;
    }
    setBooking(data);
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function startListening() {
    if (listening) {
      stopListening();
      return;
    }

    const recognition = createSpeechRecognition();
    if (!recognition) {
      setSpeechSupported(false);
      setError("Speaking is not available in this browser. Type the trip instead.");
      return;
    }

    spokenQueryRef.current = "";
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (!transcript) return;
      setQuery(transcript);
      spokenQueryRef.current = transcript;
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== "aborted") setError(speechErrorMessage(event.error));
    };
    recognition.onend = () => {
      setListening(false);
      const spoken = spokenQueryRef.current.trim();
      if (spoken) void runSearch(spoken);
    };

    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    recognition.start();
  }

  async function downloadItinerary() {
    if (!result) return;
    setDownloading(true);
    setError(null);
    try {
      const response = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: result.intent,
          itinerary: result.itinerary,
          offers: [...result.sponsored, ...result.results],
        }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Could not download the itinerary");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const destination = (result.intent.destinationName ?? "trip").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      link.href = url;
      link.download = `travls-${destination}-itinerary.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the itinerary");
    } finally {
      setDownloading(false);
    }
  }

  async function confirmPayment() {
    if (!booking) return;
    const response = await fetch("/api/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: booking.id, paymentId: booking.payment.id }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Crypto payment could not be confirmed");
      return;
    }
    setBooking(data);
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 md:px-8">
      <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--gold)] text-sm font-semibold tracking-[0.18em] text-white">
            T
          </div>
          <div>
            <p className="text-xs tracking-[0.28em] text-[var(--gold)]">TRAVLS</p>
            <h1 className="font-[family-name:var(--font-fraunces)] text-3xl md:text-4xl">
              Ask for the trip. Approve the booking.
            </h1>
          </div>
        </div>
        <nav className="flex items-center gap-3 text-sm text-[var(--muted)]">
          <Link href="/agents" className="rounded-full border border-[var(--line)] px-3 py-1.5 hover:text-[var(--cream)]">
            Agent Gateway
          </Link>
        </nav>
      </header>

      <p className="mt-4 rounded-2xl border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-4 py-3 text-sm text-[var(--gold-2)]">
        Sandbox mode is on. Fares, hotels, bookings and rewards are labelled sample data until live supplier APIs are connected.
      </p>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-[28px] border border-[var(--line)] bg-[var(--panel)] p-5 md:p-7">
          <label className="text-sm text-[var(--muted)]" htmlFor="trip-query">
            Describe the trip
          </label>
          <p className="mt-1 text-sm text-[var(--muted)]">Type the trip, or tap Speak and say it.</p>
          <textarea
            id="trip-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            rows={3}
            className="mt-3 w-full resize-none rounded-2xl border border-[var(--line)] bg-[var(--panel-2)] px-4 py-3 text-lg outline-none focus:border-[var(--gold)]"
          />
          {listening ? (
            <p className="mt-2 text-sm text-[var(--gold-2)]" aria-live="polite">
              Listening… say where you want to go.
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt);
                  void runSearch(prompt);
                }}
                className="rounded-full border border-[var(--line)] px-3 py-1.5 text-sm text-[var(--muted)] hover:border-[var(--gold)] hover:text-[var(--cream)]"
              >
                {prompt}
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void runSearch()}
              disabled={loading || listening}
              className="rounded-full bg-[var(--button)] px-5 py-2.5 font-medium text-[var(--ink)] disabled:opacity-60"
            >
              {loading ? "Searching sandbox inventory…" : "Search TRAVLS"}
            </button>
            <button
              type="button"
              onClick={startListening}
              disabled={loading || !speechSupported}
              aria-pressed={listening}
              className={`rounded-full border px-5 py-2.5 font-medium disabled:opacity-60 ${
                listening
                  ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-2)]"
                  : "border-[var(--line)] text-[var(--ink)]"
              }`}
            >
              {listening ? "Stop listening" : "Speak"}
            </button>
          </div>
          {!speechSupported ? (
            <p className="mt-2 text-sm text-[var(--muted)]">This browser cannot listen. Type the trip instead.</p>
          ) : null}
          {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}
        </div>

        <aside className="rounded-[28px] border border-[var(--line)] bg-[var(--panel)] p-5">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl">Travel memory</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Preferences stay off unless you consent. Returning searches can then reuse home airport, interests and recent destinations.
          </p>
          <button
            type="button"
            onClick={() => void toggleConsent()}
            className="mt-4 rounded-full border border-[var(--line)] px-4 py-2 text-sm"
          >
            {memory?.consent ? "Consent on — turn off" : "Allow preference memory"}
          </button>
          <dl className="mt-4 space-y-2 text-sm text-[var(--muted)]">
            <div>Home airport: {memory?.homeAirport || "Not set"}</div>
            <div>Recent: {memory?.recentDestinations?.join(", ") || "None yet"}</div>
          </dl>
        </aside>
      </section>

      {result ? (
        <section ref={resultsRef} className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
          <div>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-[family-name:var(--font-fraunces)] text-3xl">
                  {result.intent.destination
                    ? `Options for ${result.intent.destinationName ?? result.intent.destination}`
                    : "Open trip ideas"}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">{result.inventoryLabel}</p>
                {result.notice ? <p className="mt-2 text-sm text-[var(--gold-2)]">{result.notice}</p> : null}
                {error ? <p className="mt-2 text-sm text-[var(--danger)]">{error}</p> : null}
              </div>
              <p className="text-sm text-[var(--muted)]">
                {result.intent.travelers === 1 ? "1 traveller" : `${result.intent.travelers} travellers`}
              </p>
            </div>
            <div className="grid gap-3">
              {offers.map((offer) => (
                <article
                  key={offer.id}
                  className={`rounded-3xl border bg-[var(--panel)] p-4 ${
                    selected?.id === offer.id ? "border-[var(--gold)]" : "border-[var(--line)]"
                  }`}
                >
                  <div className="md:flex md:items-center md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--panel-2)] px-2 py-0.5 text-xs uppercase tracking-wide text-[var(--gold)]">
                          {offer.type}
                        </span>
                        {offer.sponsored ? (
                          <span className="rounded-full bg-[var(--gold)]/15 px-2 py-0.5 text-xs text-[var(--gold-2)]">
                            Sponsored · {offer.sponsorName}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 text-xl">{offer.title}</h3>
                      <p className="text-sm text-[var(--muted)]">{offer.subtitle}</p>
                      <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">{offer.summary}</p>
                    </div>
                    <div className="mt-4 flex items-center gap-3 md:mt-0 md:flex-col md:items-end">
                      <p className="text-2xl text-[var(--gold-2)]">{offer.price} USDT</p>
                      <p className="text-xs text-[var(--muted)]">${offer.price} reference</p>
                      <button
                        type="button"
                        onClick={() => void requestQuote(offer)}
                        disabled={quotingId === offer.id}
                        className="rounded-full border border-[var(--gold)] px-4 py-2 text-sm text-[var(--gold-2)] disabled:opacity-60"
                      >
                        {quotingId === offer.id ? "Quoting…" : quote && selected?.id === offer.id ? "Quoted" : "Quote"}
                      </button>
                    </div>
                  </div>
                  {quote && selected?.id === offer.id ? (
                    <div ref={quoteRef} className="mt-4 rounded-[24px] border border-[var(--gold)]/40 bg-[var(--panel-2)] p-5">
                      <h2 className="font-[family-name:var(--font-fraunces)] text-2xl">Approval</h2>
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        {selected.title} · {quote.travelers === 1 ? "1 traveller" : `${quote.travelers} travellers`}
                      </p>
                      <p className="mt-2 text-3xl text-[var(--gold-2)]">{quote.crypto.amount} USDT</p>
                      <p className="text-sm text-[var(--muted)]">
                        ${quote.price} reference · {quote.crypto.network}
                      </p>
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        Booking starts only after you approve. Settlement uses the sandbox crypto gateway in USDT on BNB Smart Chain.
                      </p>
                      {booking ? (
                        <div className="mt-4 space-y-3">
                          <p className="text-sm text-[var(--teal)]">
                            Booking approved. Agent {booking.attribution.agentId} is attributed to this request.
                          </p>
                          <p className="text-sm text-[var(--muted)]">{booking.payment.label}</p>
                          <p className="break-all text-sm">
                            Pay {booking.payment.amount} {booking.payment.asset} to {booking.payment.depositAddress}
                          </p>
                          {booking.status === "paid_sandbox" ? (
                            <p className="text-sm text-[var(--teal)]">Sandbox crypto payment confirmed. No live funds moved.</p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void confirmPayment()}
                              className="rounded-full bg-[var(--button)] px-4 py-2 text-sm font-medium text-[var(--ink)]"
                            >
                              Confirm sandbox USDT payment
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void approveBooking()}
                          className="mt-4 rounded-full bg-[var(--button)] px-4 py-2 text-sm font-medium text-[var(--ink)]"
                        >
                          Approve and open crypto checkout
                        </button>
                      )}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[28px] border border-[var(--line)] bg-[var(--panel)] p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-[family-name:var(--font-fraunces)] text-2xl">Itinerary</h2>
                <button
                  type="button"
                  onClick={() => void downloadItinerary()}
                  disabled={downloading}
                  className="rounded-full bg-[var(--button)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] disabled:opacity-60"
                >
                  {downloading ? "Preparing PDF…" : "Download PDF"}
                </button>
              </div>
              <ol className="mt-4 space-y-4">
                {result.itinerary.map((day) => (
                  <li key={day.day}>
                    <p className="text-sm text-[var(--gold)]">Day {day.day}</p>
                    <p>{day.title}</p>
                    {day.morning || day.afternoon || day.evening ? (
                      <div className="mt-1 space-y-1 text-sm text-[var(--muted)]">
                        {day.morning ? <p>Morning: {day.morning}</p> : null}
                        {day.afternoon ? <p>Afternoon: {day.afternoon}</p> : null}
                        {day.evening ? <p>Evening: {day.evening}</p> : null}
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--muted)]">{day.plan}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-[28px] border border-[var(--line)] bg-[var(--panel)] p-5">
              <h2 className="font-[family-name:var(--font-fraunces)] text-2xl">Rewards</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">Shown as sandbox concepts only.</p>
              <ul className="mt-3 space-y-3">
                {result.rewards.map((reward) => (
                  <li key={reward.id}>
                    <p>{reward.title}</p>
                    <p className="text-sm text-[var(--muted)]">{reward.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
