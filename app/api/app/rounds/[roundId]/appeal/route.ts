import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { appealFromBody, type AppealInfo } from "@/lib/platform/roundAppeals";
import { pushRoundAppealed } from "@/lib/notifications/tripPushes";
import { refreshPredictOddsForPlayerAfter } from "@/lib/platform/predictOddsServer";

const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Appeal an imported score (owner 2026-12-14, supabase/imported_round_appeals.sql), my own rounds only.
 *   GET                  what the Appeal button needs (data: null = not a round of mine that can be appealed)
 *   POST { holes | total }  send the appeal to the trip's importer (chat card + notification); the importer's own is applied at once
 * A round a scorekeeper submitted for me (owner 2026-12-30) works the same way and goes to that scorekeeper.
 */
async function me(request: Request) {
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  return current?.status === "ok" ? current.profile.profileId : null;
}
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

async function info(profileId: string, roundId: string) {
  const db = createSupabaseServiceRoleClient();
  const missing = (code?: string) => code === "PGRST202" || code === "42883";
  const { data, error } = await db.rpc("imported_round_appeal_info", { p_profile: profileId, p_round: roundId });
  // Every own round asks now, so a database without the appeals file must answer "nothing to appeal", not an error.
  if (error && !missing(error.code)) throw new Error(error.message);
  if (data) return data as AppealInfo;
  // Not an imported trip's round: one a scorekeeper submitted for me (supabase/scored_round_appeals.sql; before that
  // file is run there is simply nothing to appeal).
  const scored = await db.rpc("scored_round_appeal_info", { p_profile: profileId, p_round: roundId });
  if (scored.error) {
    if (missing(scored.error.code)) return null;
    throw new Error(scored.error.message);
  }
  return (scored.data ?? null) as AppealInfo | null;
}

export async function GET(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return fail("Log in first.", 401);
  const { roundId } = await params;
  if (!UUID.test(roundId)) return NextResponse.json({ ok: true, data: null }, { headers });
  try {
    return NextResponse.json({ ok: true, data: await info(viewer, roundId) }, { headers });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return fail("Couldn't load the round. Try again.", 500);
  }
}

/** DELETE: I take my own waiting appeal back (a scorekeeper's round only); the round counts again as it did. */
export async function DELETE(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return fail("Log in first.", 401);
  const { roundId } = await params;
  if (!UUID.test(roundId)) return fail("That round isn't one of yours.", 404);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("withdraw_scored_round_appeal", { p_profile: viewer, p_round: roundId });
  if (error) { console.error(error.message); return fail("Couldn't take the appeal back. Try again.", 500); }
  if (data !== true) return fail("There's no appeal waiting on this round.", 409);
  refreshPredictOddsForPlayerAfter(viewer);
  return NextResponse.json({ ok: true }, { headers });
}

export async function POST(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return fail("Log in first.", 401);
  const { roundId } = await params;
  if (!UUID.test(roundId)) return fail("That round isn't one of yours.", 404);
  try {
    const round = await info(viewer, roundId);
    if (!round) return fail("This round can't be appealed.", 404);
    const scored = round.kind === "scored";
    const body = appealFromBody(await request.json().catch(() => null), round.holes ? round.holesPlayed : null);
    if (!body) return fail(round.holes ? "Enter a score from 1 to 20 on every hole." : "Enter a score from 18 to 200.", 400);
    const { data, error } = await createSupabaseServiceRoleClient().rpc(scored ? "submit_scored_round_appeal" : "submit_imported_round_appeal",
      { p_profile: viewer, p_round: roundId, p_total: body.total, p_holes: body.holes });
    if (error) {
      const said = error.code === "22023" || error.code === "42501";
      if (!said) console.error(error.message);
      return fail(said ? error.message : "Couldn't send the appeal. Try again.", said ? 409 : 500);
    }
    const sent = data as { appealId: string; importerId: string; applied: boolean };
    const requested = body.holes ? body.holes.reduce((a, b) => a + b, 0) : body.total!;
    if (sent.applied) refreshPredictOddsForPlayerAfter(viewer);
    if (!sent.applied) {
      pushRoundAppealed(viewer, sent.importerId, { tripId: round.tripId, tripName: round.tripName, roundNumber: round.roundNumber, course: round.course, importedTotal: round.total, requestedTotal: requested, scored });
    }
    return NextResponse.json({ ok: true, data: { applied: sent.applied } }, { headers });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return fail("Couldn't send the appeal. Try again.", 500);
  }
}
