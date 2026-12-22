import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { SearchIntent, ItineraryDay, TravelOffer } from "./types";

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 48;
const INK = rgb(0.106, 0.141, 0.125);
const MUTED = rgb(0.361, 0.404, 0.373);
const GOLD = rgb(0.553, 0.416, 0.22);
const CREAM = rgb(0.965, 0.953, 0.925);
const LINE = rgb(0.86, 0.84, 0.8);
const WHITE = rgb(1, 1, 1);

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawLogo(page: PDFPage, x: number, y: number) {
  page.drawRectangle({
    x,
    y: y - 28,
    width: 28,
    height: 28,
    color: GOLD,
  });
  page.drawCircle({
    x: x + 14,
    y: y - 14,
    size: 7,
    borderColor: WHITE,
    borderWidth: 1.4,
  });
  page.drawLine({
    start: { x: x + 14, y: y - 8 },
    end: { x: x + 14, y: y - 20 },
    thickness: 1.2,
    color: WHITE,
  });
  page.drawLine({
    start: { x: x + 8, y: y - 14 },
    end: { x: x + 20, y: y - 14 },
    thickness: 1.2,
    color: WHITE,
  });
}

export async function buildItineraryPdf(input: {
  intent: SearchIntent;
  itinerary: ItineraryDay[];
  offers?: TravelOffer[];
}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const destination = input.intent.destinationName ?? input.intent.destination ?? "Your trip";
  const nights = input.intent.nights ?? input.itinerary.length;
  const travelers = input.intent.travelers || 1;
  let page = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height;

  const paintHeader = (target: PDFPage, compact = false) => {
    target.drawRectangle({
      x: 0,
      y: PAGE.height - (compact ? 64 : 168),
      width: PAGE.width,
      height: compact ? 64 : 168,
      color: CREAM,
    });
    drawLogo(target, MARGIN, PAGE.height - 28);
    target.drawText("TRAVLS", {
      x: MARGIN + 38,
      y: PAGE.height - 40,
      size: 12,
      font: sansBold,
      color: GOLD,
    });
    target.drawText("Travel itinerary", {
      x: MARGIN + 38,
      y: PAGE.height - 54,
      size: 9,
      font: sans,
      color: MUTED,
    });
    if (!compact) {
      target.drawText(`${destination}`, {
        x: MARGIN,
        y: PAGE.height - 96,
        size: 28,
        font: serifBold,
        color: INK,
      });
      target.drawText(
        `${nights} day${nights === 1 ? "" : "s"}  ·  ${travelers} traveller${travelers === 1 ? "" : "s"}  ·  Sandbox plan`,
        {
          x: MARGIN,
          y: PAGE.height - 120,
          size: 11,
          font: sans,
          color: MUTED,
        },
      );
      const queryLines = wrap(input.intent.query, sans, 10, PAGE.width - MARGIN * 2);
      queryLines.slice(0, 2).forEach((line, index) => {
        target.drawText(line, {
          x: MARGIN,
          y: PAGE.height - 142 - index * 13,
          size: 10,
          font: sans,
          color: INK,
        });
      });
    }
  };

  paintHeader(page);
  y = PAGE.height - 196;

  const ensureSpace = (needed: number) => {
    if (y - needed > 56) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    paintHeader(page, true);
    y = PAGE.height - 88;
  };

  for (const day of input.itinerary) {
    const blocks = [
      ["Morning", day.morning],
      ["Afternoon", day.afternoon],
      ["Evening", day.evening],
    ].filter((entry): entry is [string, string] => Boolean(entry[1]));
    const body = blocks.length ? blocks : [["Plan", day.plan] as [string, string]];
    const bodyLines = body.flatMap(([label, text]) => [
      label,
      ...wrap(text, sans, 10, PAGE.width - MARGIN * 2 - 16),
    ]);
    ensureSpace(36 + bodyLines.length * 13);

    page.drawRectangle({
      x: MARGIN,
      y: y - 8,
      width: PAGE.width - MARGIN * 2,
      height: 1,
      color: LINE,
    });
    page.drawText(`DAY ${day.day}`, {
      x: MARGIN,
      y: y - 26,
      size: 9,
      font: sansBold,
      color: GOLD,
    });
    page.drawText(day.title, {
      x: MARGIN + 52,
      y: y - 28,
      size: 14,
      font: serifBold,
      color: INK,
    });
    y -= 48;

    for (const [label, text] of body) {
      page.drawText(label.toUpperCase(), {
        x: MARGIN,
        y,
        size: 8,
        font: sansBold,
        color: GOLD,
      });
      y -= 14;
      for (const line of wrap(text, sans, 10, PAGE.width - MARGIN * 2)) {
        page.drawText(line, {
          x: MARGIN,
          y,
          size: 10,
          font: sans,
          color: INK,
        });
        y -= 13;
      }
      y -= 6;
    }
    y -= 8;
  }

  const featured = (input.offers ?? []).slice(0, 3);
  if (featured.length) {
    ensureSpace(40 + featured.length * 18);
    page.drawText("Suggested sandbox options", {
      x: MARGIN,
      y,
      size: 13,
      font: serifBold,
      color: INK,
    });
    y -= 20;
    for (const offer of featured) {
      page.drawText(`${offer.title}  ·  ${offer.price} USDT`, {
        x: MARGIN,
        y,
        size: 10,
        font: sans,
        color: MUTED,
      });
      y -= 16;
    }
  }

  const pages = pdf.getPages();
  pages.forEach((item, index) => {
    item.drawText("TRAVLS  ·  Sandbox itinerary  ·  Live supplier APIs are not connected", {
      x: MARGIN,
      y: 28,
      size: 8,
      font: sans,
      color: MUTED,
    });
    item.drawText(`${index + 1} / ${pages.length}`, {
      x: PAGE.width - MARGIN - 28,
      y: 28,
      size: 8,
      font: sans,
      color: MUTED,
    });
  });

  pdf.setTitle(`TRAVLS itinerary — ${destination}`);
  pdf.setAuthor("TRAVLS");
  pdf.setSubject(input.intent.query);
  return pdf.save();
}
