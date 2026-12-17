import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { importedRound, type ImportRoundInput } from "@/lib/platform/importRound";
import { PlayerRoundSaveError, playerRoundSaveCode } from "@/lib/platform/playerRoundSaveError";
import type { PlayerRound } from "@/lib/platform/playerRounds";
import { saveMyPlayerRound } from "@/lib/platform/playerRoundsServer";

/** Profile → Rounds → Import Round (owner 2026-11-30): POST ImportRoundInput → saves my round (source "personal"). */
export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  let round: PlayerRound;
  try {
    const body = await request.json() as ImportRoundInput;
    // No future dates; the server runs on UTC, so allow up to the latest time zone's today.
    const serverDay = new Date(Date.now() + 14 * 3600_000).toISOString().slice(0, 10);
    round = importedRound(user.id, body, serverDay);
  } catch (error) {
    return NextResponse.json({ ok: false, code: "bad_round", error: error instanceof Error ? error.message : "Bad round." }, { status: 400 });
  }
  try {
    const saved = await saveMyPlayerRound(user.id, round, null);
    return NextResponse.json({ ok: true, round: saved.round }, { status: 201 });
  } catch (error) {
    console.error("Import round save failed:", error instanceof Error ? error.message : error);
    const notInstalled = error instanceof PlayerRoundSaveError && playerRoundSaveCode(error.databaseCode) === "not_installed";
    return NextResponse.json({ ok: false, code: notInstalled ? "not_installed" : "failed", error: "Couldn't save the round. Try again." }, { status: notInstalled ? 503 : 500 });
  }
}

/** Room for the Predict odds refresh that runs after the reply (lib/platform/predictOddsServer.ts; owner 2026-12-07). */
export const maxDuration = 120; // Predict odds wait up to a minute after the reply (owner 2026-12-16); waiting uses no CPU
