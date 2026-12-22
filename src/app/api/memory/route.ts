import { EMPTY_MEMORY, readMemory, writeMemory } from "@/lib/memory";
import type { TravelerMemory } from "@/lib/types";

export async function GET() {
  return Response.json(await readMemory());
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<TravelerMemory> & { clear?: boolean };
  if (body.clear) {
    await writeMemory(EMPTY_MEMORY);
    return Response.json(EMPTY_MEMORY);
  }

  const current = await readMemory();
  const next: TravelerMemory = {
    consent: Boolean(body.consent),
    homeAirport: body.homeAirport ?? current.homeAirport,
    preferredCabin: body.preferredCabin ?? current.preferredCabin,
    budgetBand: body.budgetBand ?? current.budgetBand,
    interests: body.interests ?? current.interests,
    recentDestinations: body.consent === false ? [] : current.recentDestinations,
  };

  if (!next.consent) {
    await writeMemory(EMPTY_MEMORY);
    return Response.json(EMPTY_MEMORY);
  }

  await writeMemory(next);
  return Response.json(next);
}
