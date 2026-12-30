import { answerFromBody, isEventKind, isId } from "@/lib/platform/eventInvites";
import { answerEventInvite } from "@/lib/platform/eventInvitesServer";
import { inviteJoinView } from "@/lib/platform/inviteJoinServer";
import { badRequest, json, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { pushEventInviteAccepted } from "@/lib/notifications/acceptPushes";
import { pushRoundAppealAnswered } from "@/lib/notifications/tripPushes";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { refreshPredictOddsForPlayerAfter } from "@/lib/platform/predictOddsServer";

/** GET: the Join page for one of my friend invites (spec "Join pages", 2026-12-16): the event, open / member / closed, who's in. */
export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { kind, id } = await params;
  if (!isEventKind(kind) || !isId(id)) return badRequest();
  return reply(await inviteJoinView(me, kind, id), (view) => ({ view }));
}

/**
 * POST { accept, handicap? }: answer one of my invites. Accept → { eventId } (the trip / tourney / league); decline → null.
 * kind "appeal" (owner 2026-12-14, supabase/imported_round_appeals.sql): the trip's importer accepts / declines a score appeal.
 */
export async function POST(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { kind, id } = await params;
  const answer = answerFromBody(await request.json().catch(() => null));
  if (kind === "appeal" && isId(id) && answer) return answerAppeal(me, id, answer.accept);
  if (!isEventKind(kind) || !isId(id) || !answer) return badRequest();
  const result = await answerEventInvite(me, kind, id, answer.accept, answer.handicap);
  if (result.ok && answer.accept && kind === "trip") refreshPredictOddsForPlayerAfter(me); // an imported trip's rounds may have just landed
  if (result.ok && answer.accept) pushEventInviteAccepted(me, kind, id); // "accepted" notification to whoever invited me
  return reply(result, (eventId) => ({ eventId: eventId ?? null }));
}

async function answerAppeal(me: string, appealId: string, accept: boolean) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("decide_imported_round_appeal", { p_profile: me, p_appeal: appealId, p_accept: accept });
  if (error) {
    const said = error.code === "22023" || error.code === "42501";
    if (!said) console.error(error.message);
    return json({ ok: false, error: said ? error.message : "Couldn't answer. Try again." }, said ? 400 : 500);
  }
  // tripId is null for a round a scorekeeper submitted (supabase/scored_round_appeals.sql).
  const d = data as { playerId: string; accepted: boolean; tripId: string | null; tripName: string; roundNumber: number; course: string; requestedTotal: number; importedTotal: number };
  refreshPredictOddsForPlayerAfter(d.playerId); // the corrected / restored round counts again
  pushRoundAppealAnswered(me, d.playerId, { ...d, scored: d.tripId === null });
  return json({ ok: true, eventId: null });
}
