import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { golfTripInvitePath } from "@/lib/platform/golfTripInvitations";
import { MOMENTUM_RESPONSES, momentumHeadline, momentumSubheading, type MomentumCause } from "@/lib/platform/momentumCopy";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";
import { notifyFollowersRoundFinal } from "./followPushes.ts";
import { markerSetRecipients } from "./markerSetRecipients.ts";
import { cardSubmitNews, groupPlayers } from "./cardSubmitNews.ts";
import type { HoleMarker } from "@/lib/platform/golfGps/shots/markers";
import { catalogEntry, type NotificationKind } from "./catalog.ts";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import type { Clock } from "@/lib/platform/onTheClock";
import { loadRoundStamped } from "@/lib/platform/roundState/server";
import { tripFinalWaitsForComp } from "@/lib/platform/tripCompetitionServer";

/** Round Moments Step 4 types send only once the owner approves their wording (catalog `approved`). */
const approved = (kind: NotificationKind) => catalogEntry(kind).approved;
/** True only for the first caller (push_reminders_sent): each moment sends once. */
async function claimOnce(key: string): Promise<boolean> {
  const { error } = await db().from("push_reminders_sent").insert({ key });
  return !error;
}

/**
 * Golf Trip phone notifications (project_specs.md "Expo app Step 6", part 6b): each one is sent right after its change
 * saved on the server, fired without waiting (a failure never changes what the person sees), and only to the people
 * the master list says (lib/notifications/catalog.ts). Nothing goes out before supabase/push_devices.sql is run.
 */
const db = () => createSupabaseServiceRoleClient();
const quietly = inBackground; // kept running until sent

async function names(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await db().from("profiles").select("id, display_name").in("id", ids);
  return new Map(((data ?? []) as { id: string; display_name: string | null }[]).map((p) => [p.id, p.display_name?.trim() || "A golfer"]));
}
async function tripName(tripId: string): Promise<string> {
  const { data } = await db().from("golf_trips").select("name").eq("id", tripId).maybeSingle();
  return (data as { name?: string } | null)?.name ?? "your trip";
}

/** Trip invite: someone invited by an email that belongs to a Maroon account gets it, opening the invite (Accept / Decline). */
export function pushTripInvite(tripId: string, organizerId: string, email: string | null | undefined, inviteToken: string) {
  const address = email?.trim().toLowerCase();
  if (!address) return;
  quietly(async () => {
    const { data } = await db().from("profiles").select("id").ilike("email", address.replace(/[\\%_]/g, (c) => `\\${c}`)).limit(1).maybeSingle();
    const invitee = (data as { id?: string } | null)?.id;
    if (invitee) await sendTripInvite(tripId, organizerId, invitee, inviteToken);
  });
}

/** Trip invite sent from someone's profile (Invite → Golf trip, owner 2026-11-30): straight to that profile. */
export function pushTripInviteTo(tripId: string, organizerId: string, inviteeId: string, inviteToken: string) {
  quietly(() => sendTripInvite(tripId, organizerId, inviteeId, inviteToken));
}

async function sendTripInvite(tripId: string, organizerId: string, invitee: string, inviteToken: string) {
  if (invitee === organizerId) return;
  const [who, trip] = await Promise.all([names([organizerId]), tripName(tripId)]);
  await sendPush({ to: [invitee], kind: "invited", values: { Player: who.get(organizerId) ?? "Someone", Trip: trip, "Trip ID": tripId }, groupId: tripId, link: golfTripInvitePath(inviteToken) });
}

/** Import a trip → Lobby → Send (owner 2026-12-14): "{Player} invited you to {Trip} from {Year}", opening the invite. */
export function pushPastTripInvite(tripId: string, organizerId: string, inviteeId: string, inviteToken: string, year: number) {
  quietly(async () => {
    if (inviteeId === organizerId) return;
    const [who, trip] = await Promise.all([names([organizerId]), tripName(tripId)]);
    await sendPush({ to: [inviteeId], kind: "pastTripInvited", values: { Player: who.get(organizerId) ?? "Someone", Trip: trip, Year: String(year), "Trip ID": tripId }, groupId: tripId, link: golfTripInvitePath(inviteToken) });
  });
}

/**
 * Team Draft started (owner 2026-12-15): everyone in the draft hears it's live, except the organizer who started it and
 * the captain on the clock, who hears "You're on the clock" instead (owner 2026-12-24: no doubles).
 */
export function pushDraftLive(tripId: string, playerIds: string[], actorId: string, onClock: string | null = null) {
  const to = [...new Set(playerIds)].filter((id) => id !== actorId && id !== onClock);
  if (!to.length) return;
  quietly(async () => sendPush({ to, kind: "draftLive", values: { Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId }));
}

export { markerSetRecipients };

/** A shared tee or pin was set (owner 2026-12-18): the trip's other pin setters hear "{Name} set Hole {Hole} pin". Only when someone else is listed. */
export function pushMarkerSet(tripId: string, marker: HoleMarker, pinSetters: string[]) {
  const to = markerSetRecipients(pinSetters, marker.setBy.profileId);
  if (!to.length) return;
  quietly(async () => sendPush({
    to, kind: "markerSet", groupId: tripId,
    values: { Name: marker.setBy.name.trim() || "Someone", Hole: marker.hole, What: marker.kind === "tee" ? "tee box" : "pin", Trip: await tripName(tripId), "Trip ID": tripId },
  }));
}

/** A shared tee or pin moved (owner 2026-12-18): players who already finished that hole plotted against the old spot. */
export function pushMarkerMoved(tripId: string, roundId: string, marker: HoleMarker) {
  quietly(async () => {
    const { data } = await db().from("round_hole_shots").select("profile_id, shots").eq("scope", "trip").eq("round_id", roundId).eq("hole", marker.hole);
    const to = ((data ?? []) as { profile_id: string; shots: { ending?: unknown } | null }[])
      .filter((row) => row.shots?.ending && row.profile_id !== marker.setBy.profileId).map((row) => row.profile_id);
    if (to.length) await sendPush({ to, kind: "markerMoved", groupId: tripId, values: { Hole: marker.hole, What: marker.kind === "tee" ? "tee box" : "pin", "Trip ID": tripId } });
  });
}

/** Someone was picked as a pin setter (owner 2026-12-30). */
export function pushPinSettersPicked(tripId: string, to: string[]) {
  if (to.length) quietly(async () => sendPush({ to, kind: "pinSetterPicked", groupId: tripId, values: { Trip: await tripName(tripId), "Trip ID": tripId } }));
}

/**
 * Match selection started (owner 2026-12-16): everyone on the trip but the organizer who started it, and (owner
 * 2026-12-24: no doubles) the captain and co-captains of a team that just went on the clock, who hear "On the clock".
 */
export function pushMatchDraftLive(tripId: string, leaderIds: (string | null)[], actorId: string, clockTeams: number[] = [], captains: (string | null)[] = []) {
  const everyone = [...new Set(leaderIds.filter((id): id is string => !!id))].filter((id) => id !== actorId);
  if (!everyone.length) return;
  quietly(async () => {
    const coCaptains = clockTeams.length ? (await loadCoCaptains(tripId)) ?? [] : [];
    const onClock = new Set([...clockTeams.map((t) => captains[t]), ...coCaptains.filter((c) => clockTeams.includes(c.team)).map((c) => c.profileId)]);
    const to = everyone.filter((id) => !onClock.has(id));
    if (to.length) await sendPush({ to, kind: "matchDraftLive", values: { Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** Match Selection (owner 2026-12-20): each team that just went on the clock — its captain and co-captains. Once per turn. */
export function pushSelectionClocks(tripId: string, clocks: Clock[], captains: [string | null, string | null]) {
  if (!clocks.length) return;
  quietly(async () => {
    const coCaptains = (await loadCoCaptains(tripId)) ?? [];
    const trip = await tripName(tripId);
    for (const clock of clocks) {
      const to = [...new Set([captains[clock.team], ...coCaptains.filter((c) => c.team === clock.team).map((c) => c.profileId)].filter((id): id is string => !!id))];
      if (to.length && await claimOnce(`selection-clock:${tripId}:${clock.key}`.slice(0, 200))) await sendPush({ to, kind: "selectionPick", values: { Trip: trip, "Trip ID": tripId }, groupId: tripId });
    }
  });
}

/** Team Draft: the captain now on the clock (not when they're the one who just picked, e.g. a snake turn). */
export function pushYourPick(tripId: string, captainId: string | null, actorId: string) {
  if (!captainId || captainId === actorId) return;
  quietly(async () => sendPush({ to: [captainId], kind: "yourPick", values: { Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId }));
}

type GroupRow = { id: string; golf_trip_id: string | null; golf_trip_round_id: string | null };
type PlayerRow = { group_id: string; profile_id: string; attester_profile_id: string | null; submitted_at: string | null };

async function roundOf(groupId: string) {
  const { data: group } = await db().from("scoring_groups").select("id, golf_trip_id, golf_trip_round_id").eq("id", groupId).maybeSingle();
  const g = group as GroupRow | null;
  if (!g?.golf_trip_id || !g.golf_trip_round_id) return null;
  const { data: round } = await db().from("golf_trip_rounds").select("round_number, course_name").eq("id", g.golf_trip_round_id).maybeSingle();
  const r = round as { round_number: number; course_name: string | null } | null;
  return r ? { tripId: g.golf_trip_id, roundId: g.golf_trip_round_id, number: r.round_number, course: r.course_name ?? "the course" } : null;
}

/**
 * A golfer submitted their card: everyone in their group who hasn't submitted yet hears "{Player} submitted Round N";
 * if that was the last card of the round, everyone on the trip hears "Round N is final".
 */
/** `side`: a shared ball (Alternate Shot, Scramble, Chapman; owner 2026-12-31): the partners whose one card went in. They
 *  are named together ("Cade & Sam submitted Round 2"), since there is no single player's score. */
export function pushCardSubmitted(groupId: string, golferId: string, side: string[] = []) {
  quietly(async () => {
    const round = await roundOf(groupId);
    if (!round) return;
    const { data: groups } = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", round.roundId);
    const groupIds = ((groups ?? []) as { id: string }[]).map((g) => g.id);
    const { data: players } = await db().from("scoring_group_players").select("group_id, profile_id, attester_profile_id, submitted_at").in("group_id", groupIds);
    const all = (players ?? []) as PlayerRow[];
    const submitters = side.length > 1 ? side : [golferId];
    const who = await names(submitters);
    const base = { Player: submitters.map((id) => who.get(id) ?? "A golfer").join(" & "), Round: round.number, Course: round.course, "Trip ID": round.tripId };
    // "Is my group / the round done?" is lib/platform/roundState's answer (owner 2026-12-30, one truth): a withdrawn or
    // No Show player is never waited on. A database without golf_trip_withdrawals = nobody withdrew.
    const wd = await db().from("golf_trip_withdrawals").select("profile_id, round_number").eq("golf_trip_id", round.tripId);
    const withdrawn = Object.fromEntries((wd.error ? [] : (wd.data ?? []) as { profile_id: string; round_number: number }[]).map((w) => [w.profile_id, w.round_number]));
    const { waiting, groupDone, roundDone } = cardSubmitNews(all, withdrawn, round.number, groupId, golferId);
    const stillOut = waiting.filter((id) => !submitters.includes(id));
    if (stillOut.length) await sendPush({ to: stillOut, kind: "opponentSubmitted", values: base, groupId: round.tripId });
    // Round Moments Step 4: my whole group is in → "Your group is done" (once per group). Owner 2026-12-24 (no doubles):
    // not for the round's last group, whose news is "Round N is final"; on the trip's last round only "The trip is final".
    if (approved("groupDone") && groupDone && await claimOnce(`group-done:${groupId}`) && !roundDone) {
      await sendPush({ to: groupPlayers(all, withdrawn, round.number, groupId), kind: "groupDone", values: base, groupId: round.tripId });
    }
    // Golf context (owner 2026-12-31): the last card going in does not make the round final any more. The organizer does,
    // with Finish Round. So the last card tells the organizer and co-organizers "all cards are in" (once per round), and
    // "Round N is final" goes out when they finish it (pushRoundFinished). If they already finished it (Finish Round with
    // a card still out closes that card through here), it is announced now.
    if (roundDone) {
      if (await loadRoundStamped(round.tripId, round.number)) await announceRoundFinal(round);
      else if (await claimOnce(`cards-in:${round.tripId}:${round.number}`)) {
        const leads = await tripLeads(round.tripId);
        if (leads.length) await sendPush({ to: leads, kind: "finishRound", values: base, groupId: round.tripId });
      }
    }
  });
}

/** The trip's organizer and co-organizers: who finishes a round. */
async function tripLeads(tripId: string): Promise<string[]> {
  const coOrganizers = await db().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", tripId);
  const coIds = new Set(((coOrganizers.data ?? []) as { member_id: string }[]).map((c) => c.member_id));
  const members = await db().from("golf_trip_members").select("id, profile_id, role").eq("golf_trip_id", tripId);
  return ((members.data ?? []) as { id: string; profile_id: string | null; role: string }[])
    .filter((m) => m.profile_id && (m.role === "organizer" || coIds.has(m.id))).map((m) => m.profile_id as string);
}

/**
 * "Round N is final" to everyone on the trip ("The trip is final" on its last round), and Balata Live's followers.
 * Once per round: a withdrawn player who keeps playing can submit after the round is already final, and a round
 * reopened and finished again is not announced twice. (A restart clears the key, see pushRoundRestarted.)
 */
async function announceRoundFinal(round: { tripId: string; number: number; course: string }) {
  if (!await claimOnce(`round-final:${round.tripId}:${round.number}`)) return;
  const base = { Round: round.number, Course: round.course, "Trip ID": round.tripId };
  const { data: members } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", round.tripId).eq("invitation_status", "accepted");
  const everyone = ((members ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : []));
  const last = await db().from("golf_trip_rounds").select("round_number").eq("golf_trip_id", round.tripId).order("round_number", { ascending: false }).limit(1).maybeSingle();
  const lastRound = !last.error && (last.data as { round_number: number } | null)?.round_number === round.number;
  // Golf context (owner 2026-12-31): on a trip with a competition "The trip is final" waits for the organizer's End
  // Trip Comp (pushTripCompEnded), so its last round is announced like any other round. A trip with no competition
  // still ends with its last round.
  if (lastRound && approved("tripFinal") && !(await tripFinalWaitsForComp(round.tripId))) {
    if (await claimOnce(`trip-final:${round.tripId}`)) await sendPush({ to: everyone, kind: "tripFinal", values: { ...base, Trip: await tripName(round.tripId) }, groupId: round.tripId });
  } else await sendPush({ to: everyone, kind: "roundFinal", values: base, groupId: round.tripId });
  await notifyFollowersRoundFinal(round.tripId, round.number, round.course, lastRound); // Balata Live followers (owner 2026-12-16)
}

/** Everyone on the trip with an account. */
async function tripEveryone(tripId: string): Promise<string[]> {
  const { data } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("invitation_status", "accepted");
  return ((data ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : []));
}

/** Start Trip Comp (owner 2026-12-31): everyone but the organizer who pressed it hears the competition is on. Once. */
export function pushTripCompStarted(tripId: string, actorId: string) {
  quietly(async () => {
    if (!approved("compStarted") || !await claimOnce(`comp-started:${tripId}`)) return;
    const to = (await tripEveryone(tripId)).filter((id) => id !== actorId);
    if (to.length) await sendPush({ to, kind: "compStarted", values: { Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** Start Day (owner 2027-01-01): everyone else on the trip hears the day is on. Once per day, even if it is reopened. */
export function pushTripDayStarted(tripId: string, day: number, actorId: string) {
  quietly(async () => {
    if (!approved("dayStarted") || !await claimOnce(`day-started:${tripId}:${day}`)) return;
    const to = (await tripEveryone(tripId)).filter((id) => id !== actorId);
    if (to.length) await sendPush({ to, kind: "dayStarted", values: { Day: day, Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** End Day (owner 2027-01-01): everyone else on the trip hears the day is final. Once per day. */
export function pushTripDayEnded(tripId: string, day: number, actorId: string) {
  quietly(async () => {
    if (!approved("dayEnded") || !await claimOnce(`day-ended:${tripId}:${day}`)) return;
    const to = (await tripEveryone(tripId)).filter((id) => id !== actorId);
    if (to.length) await sendPush({ to, kind: "dayEnded", values: { Day: day, Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** End Trip Comp (owner 2026-12-31): everyone hears "The trip is final". Once, even if it is reopened and ended again. */
export function pushTripCompEnded(tripId: string) {
  quietly(async () => {
    if (!approved("tripFinal") || !await claimOnce(`trip-final:${tripId}`)) return;
    const last = await db().from("golf_trip_rounds").select("round_number, course_name").eq("golf_trip_id", tripId).order("round_number", { ascending: false }).limit(1).maybeSingle();
    const round = last.data as { round_number: number; course_name: string | null } | null;
    const to = await tripEveryone(tripId);
    if (to.length) await sendPush({ to, kind: "tripFinal", values: { Round: round?.round_number ?? 1, Course: round?.course_name ?? "the course", Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** The organizer finished the round (Finish Round, owner 2026-12-31): everyone hears "Round N is final". */
export function pushRoundFinished(tripId: string, roundNumber: number) {
  quietly(async () => {
    const { data } = await db().from("golf_trip_rounds").select("course_name").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
    await announceRoundFinal({ tripId, number: roundNumber, course: (data as { course_name: string | null } | null)?.course_name ?? "the course" });
  });
}

/** Submit for them (owner 2027-01-02): the player hears that the organizer (or a co-organizer) turned in their card. */
export function pushCardSubmittedForYou(groupId: string, golferId: string, actorId: string) {
  quietly(async () => {
    const round = await roundOf(groupId);
    if (!round || golferId === actorId) return;
    const who = await names([actorId]);
    await sendPush({ to: [golferId], kind: "cardSubmittedForYou", values: { Player: who.get(actorId) ?? "The organizer", Round: round.number, Course: round.course, "Trip ID": round.tripId }, groupId: round.tripId });
  });
}

/** A card was refused because it doesn't match the attester's: BOTH players hear which hole to look at (owner decision
 *  2026-11-26), each named the other. */
export function pushCardMismatch(groupId: string, golferId: string, holes: number[]) {
  if (!holes.length) return;
  quietly(async () => {
    const round = await roundOf(groupId);
    if (!round) return;
    const { data } = await db().from("scoring_group_players").select("attester_profile_id").eq("group_id", groupId).eq("profile_id", golferId).maybeSingle();
    const attester = (data as { attester_profile_id?: string | null } | null)?.attester_profile_id;
    if (!attester) return;
    const who = await names([golferId, attester]);
    const hole = Math.min(...holes);
    const values = (other: string) => ({ Hole: hole, Player: who.get(other) ?? "Your partner", Round: round.number, "Trip ID": round.tripId });
    await Promise.all([
      sendPush({ to: [golferId], kind: "cardMismatch", values: values(attester), groupId: round.tripId }),
      sendPush({ to: [attester], kind: "cardMismatch", values: values(golferId), groupId: round.tripId }),
    ]);
  });
}

type MomentRow = { id: string; golf_trip_id: string; actor_id: string | null; cause: MomentumCause | null; subject_name: string | null; result_label: string | null };

/**
 * Big moments (part 6d): the momentum milestones the database records during live scoring (hole in one, 2 / 3 / 4
 * birdies in a row, a match won early) go to everyone else on the trip, in the owner-approved momentum words
 * (lib/platform/momentumCopy.ts), under Settings → Notifications → Big moments. Each moment once (push_reminders_sent),
 * only moments from the last 20 minutes, never one that was withdrawn (a score corrected). Called right after a score
 * saves (that trip) and by the 5-minute timer as a backup (every trip). Returns how many phones got one.
 */
/** Since the Highlights engine went live (part 6e, owner decision 2026-11-27) it sends these; the old alerts would double up. */
// early_match_win (owner 2026-12-24): "Big win" / "Match clinched" say it, so the old "That was quick!" would double up.
const ENGINE_COVERS = new Set<string>(["hole_in_one", "birdie_2", "birdie_3", "birdie_4", "early_match_win"]);

export async function sendMoments(tripId?: string): Promise<number> {
  const since = new Date(Date.now() - 20 * 60_000).toISOString();
  let query = db().from("trip_momentum_events").select("id, golf_trip_id, actor_id, cause, subject_name, result_label")
    .eq("kind", "milestone").not("cause", "is", null).is("withdrawn_at", null).gte("created_at", since).order("created_at").limit(50);
  if (tripId) query = query.eq("golf_trip_id", tripId);
  const { data, error } = await query;
  if (error || !data?.length) return 0;
  let sent = 0;
  for (const moment of data as MomentRow[]) {
    if (!moment.cause || !(moment.cause in MOMENTUM_RESPONSES) || ENGINE_COVERS.has(moment.cause)) continue;
    const { error: taken } = await db().from("push_reminders_sent").insert({ key: `moment:${moment.id}` });
    if (taken) continue;
    const { data: members } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", moment.golf_trip_id).eq("invitation_status", "accepted");
    const to = ((members ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id && m.profile_id !== moment.actor_id ? [m.profile_id] : []));
    if (!to.length) continue;
    const words = { title: momentumHeadline(moment.cause), body: momentumSubheading(moment.cause, moment.subject_name ?? "a golfer", moment.result_label ?? undefined) };
    const result = await sendPush({ to, kind: "highlight", values: { "Trip ID": moment.golf_trip_id }, groupId: moment.golf_trip_id, words });
    if (result.status === "ok") sent += result.sent;
  }
  return sent;
}

/** After a score saves: that trip's new big moments, without waiting. */
export function pushMoments(tripId: string) {
  quietly(() => sendMoments(tripId));
}

/** `scored` = a round a scorekeeper submitted (no trip; `tripName` is the event's name): its own words, and it opens the chat / my rounds. */
export type AppealPushInfo = { tripId: string | null; tripName: string; roundNumber: number; course: string; importedTotal: number; requestedTotal: number; scored?: boolean };

/** Appeal an imported score (owner 2026-12-14): the importer hears it, opening the chat with the Accept / Decline card. */
export function pushRoundAppealed(playerId: string, importerId: string, info: AppealPushInfo) {
  if (playerId === importerId) return;
  quietly(async () => {
    const who = await names([playerId]);
    const player = who.get(playerId) ?? "A player";
    await sendPush({ to: [importerId], kind: "roundAppealed", groupId: info.tripId, values: { Player: player, Trip: info.tripName,
      Round: String(info.roundNumber), Course: info.course, Score: String(info.importedTotal), "New Score": String(info.requestedTotal), "Profile ID": playerId },
      // A scorekeeper's round was never "imported": say what happened.
      ...(info.scored ? { words: { title: `${player} appealed a score`, body: `${info.tripName}: you entered ${info.importedTotal} for them and they say it should be ${info.requestedTotal}. Accept or decline.` } } : {}) });
  });
}

/** The importer answered: the player hears accepted / declined and the score that now counts. */
export function pushRoundAppealAnswered(importerId: string, playerId: string, info: AppealPushInfo & { accepted: boolean }) {
  if (playerId === importerId) return;
  quietly(async () => {
    const who = await names([importerId]);
    const score = info.accepted ? info.requestedTotal : info.importedTotal;
    await sendPush({ to: [playerId], kind: "roundAppealAnswered", groupId: info.tripId, values: { Player: who.get(importerId) ?? "The organizer", Trip: info.tripName,
      Round: String(info.roundNumber), Course: info.course, Score: String(score),
      Answer: info.accepted ? "accepted" : "declined", "Trip ID": info.tripId ?? "" },
      // A scorekeeper's round has no trip page to open: it opens my profile, where the round is.
      ...(info.scored || !info.tripId ? { link: "/profile", words: { title: `Your appeal was ${info.accepted ? "accepted" : "declined"}`, body: `Your score for ${info.tripName} is ${score}.` } } : {}) });
  });
}

/**
 * Round Moments Step 4: the organizer turned a round on → everyone playing it hears "Round N is live" (once per round),
 * except whoever turned it on. Safe to call after any Start: it only sends once the round really is on.
 */
export function pushRoundLive(tripId: string, roundNumber: number) {
  quietly(async () => {
    if (!approved("roundLive")) return;
    const round = await db().from("golf_trip_rounds").select("id, turned_on_at, turned_on_by, course_name").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
    const r = round.data as { id: string; turned_on_at: string | null; turned_on_by: string | null; course_name: string | null } | null;
    if (round.error || !r?.turned_on_at) return;
    const groups = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", r.id);
    const ids = ((groups.data ?? []) as { id: string }[]).map((g) => g.id);
    const players = ids.length ? await db().from("scoring_group_players").select("profile_id").in("group_id", ids) : { data: [], error: null };
    let to = ((players.data ?? []) as { profile_id: string }[]).map((p) => p.profile_id);
    if (!to.length) { // no groups saved yet: everyone on the trip
      const { data: members } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("invitation_status", "accepted");
      to = ((members ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : []));
    }
    to = [...new Set(to)].filter((id) => id !== r.turned_on_by);
    if (!to.length || !await claimOnce(`round-live:${tripId}:${roundNumber}`)) return;
    // The trip's last round (2+ rounds) gets its own wording (owner 2026-12-24: replaces the "Final round begins" Big Moment).
    const last = await db().from("golf_trip_rounds").select("round_number").eq("golf_trip_id", tripId).order("round_number", { ascending: false }).limit(1).maybeSingle();
    const finalRound = roundNumber > 1 && (last.data as { round_number: number } | null)?.round_number === roundNumber;
    await sendPush({ to, kind: finalRound ? "finalRoundLive" : "roundLive", values: { Round: roundNumber, Course: r.course_name ?? "the course", "Trip ID": tripId }, groupId: tripId });
  });
}

/** The same, after a player's own Start (the organizer's Start can turn the round on too): finds the group's round. */
export function pushRoundLiveForGroup(tripId: string, groupId: string) {
  quietly(async () => {
    if (!approved("roundLive")) return;
    const round = await roundOf(groupId);
    if (round && round.tripId === tripId) pushRoundLive(tripId, round.number);
  });
}

/** Everyone in a round's groups (or, with no groups yet, everyone on the trip). */
async function roundPlayers(tripId: string, roundNumber: number): Promise<{ ids: string[]; course: string }> {
  const round = await db().from("golf_trip_rounds").select("id, course_name").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
  const r = round.data as { id: string; course_name: string | null } | null;
  const groups = r ? await db().from("scoring_groups").select("id").eq("golf_trip_round_id", r.id) : null;
  const gids = ((groups?.data ?? []) as { id: string }[]).map((g) => g.id);
  const players = gids.length ? await db().from("scoring_group_players").select("profile_id").in("group_id", gids) : null;
  let ids = ((players?.data ?? []) as { profile_id: string }[]).map((p) => p.profile_id);
  if (!ids.length) {
    const { data: members } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("invitation_status", "accepted");
    ids = ((members ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : []));
  }
  return { ids: [...new Set(ids)], course: r?.course_name ?? "the course" };
}

/**
 * Round Moments Step 5a: a delay started ("Round 2: Rain delay") or ended ("Play has resumed"), to everyone in the
 * round. `delay` null = resumed. Each delay once each way (keyed by the delay's id). Sends only once the wording is approved.
 */
export function pushRoundDelay(tripId: string, roundNumber: number, delayId: string, delay: { kind: "rain" | "frost" | "other"; reason: string | null; since: string } | null) {
  quietly(async () => {
    const kind = delay ? "roundDelay" as const : "roundResume" as const;
    if (!approved(kind)) return;
    if (!await claimOnce(`${delay ? "delay" : "resume"}:${delayId}`)) return;
    const { ids, course } = await roundPlayers(tripId, roundNumber);
    if (!ids.length) return;
    const label = delay ? delay.kind === "rain" ? "Rain delay" : delay.kind === "frost" ? "Frost delay" : delay.reason?.trim() || "Delay" : "";
    await sendPush({ to: ids, kind, values: { Round: roundNumber, Course: course, Delay: label, "Trip ID": tripId }, groupId: tripId });
  });
}

/**
 * Round Moments Step 5b: a round restarted → "Phew, I was getting nervous 😅 Round 2 isn't live yet." to the round's
 * players (everyone on the trip once its groups are cleared), not the organizer who did it. Once per restart.
 */
export function pushRoundRestarted(tripId: string, roundNumber: number, actorId: string) {
  quietly(async () => {
    if (!approved("roundRestarted")) return;
    const { ids, course } = await roundPlayers(tripId, roundNumber);
    const to = ids.filter((id) => id !== actorId);
    if (!to.length || !await claimOnce(`restart:${tripId}:${roundNumber}:${Math.floor(Date.now() / 60_000)}`)) return;
    await sendPush({ to, kind: "roundRestarted", values: { Round: roundNumber, Course: course, "Trip ID": tripId }, groupId: tripId });
    // Turned on again later = a new "Round N is live".
    await db().from("push_reminders_sent").delete().in("key", [`round-live:${tripId}:${roundNumber}`, `round-final:${tripId}:${roundNumber}`, `trip-final:${tripId}`, `cards-in:${tripId}:${roundNumber}`, `finish-remind:${tripId}:${roundNumber}`]);
  });
}

/** Round Moments Step 5b: ended early and counted as is: the same pushes as the round's last card going in. */
export function pushRoundEndedEarly(tripId: string, roundNumber: number) {
  quietly(async () => {
    const round = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
    const id = (round.data as { id: string } | null)?.id;
    if (!id) return;
    const groups = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", id);
    const gids = ((groups.data ?? []) as { id: string }[]).map((g) => g.id);
    if (!gids.length) return;
    const players = await db().from("scoring_group_players").select("group_id, profile_id").in("group_id", gids);
    const rows = (players.data ?? []) as { group_id: string; profile_id: string }[];
    // Every other group hears "Your group is done" (once each); the last one goes through the normal last-card path,
    // which also sends "Round N is final" (and "The trip is final") exactly once.
    for (const gid of gids.slice(0, -1)) {
      const to = rows.filter((p) => p.group_id === gid).map((p) => p.profile_id);
      if (approved("groupDone") && to.length && await claimOnce(`group-done:${gid}`)) {
        await sendPush({ to, kind: "groupDone", values: { Round: roundNumber, Course: "the course", "Trip ID": tripId }, groupId: tripId });
      }
    }
    const last = gids[gids.length - 1];
    const first = rows.find((p) => p.group_id === last);
    if (first) pushCardSubmitted(last, first.profile_id);
  });
}


/** Asked to take over as organizer (owner 2026-12-17): the member asked hears it, so they can accept in Settings. */
export function pushOrganizerOffer(tripId: string, organizerId: string, profileId: string) {
  if (profileId === organizerId) return;
  quietly(async () => {
    const [who, trip] = await Promise.all([names([organizerId]), tripName(tripId)]);
    await sendPush({ to: [profileId], kind: "organizerOffer", values: { Player: who.get(organizerId) ?? "The organizer", Trip: trip, "Trip ID": tripId }, groupId: tripId });
  });
}

/**
 * Penalty Area hand-off (supabase/trip_handoff.sql, owner 2026-12-24): the player asked hears it and accepts on the trip;
 * the organizer hears the answer. Never waits on the reply; a failure never changes the hand-off.
 */
export function pushTripHandoff(tripId: string, fromId: string, toId: string, kind: "tripHandoffAsked" | "tripHandoffAccepted" | "tripHandoffDeclined") {
  const [sender, receiver] = kind === "tripHandoffAsked" ? [fromId, toId] : [toId, fromId];
  quietly(async () => {
    const [who, trip] = await Promise.all([names([sender]), tripName(tripId)]);
    await sendPush({ to: [receiver], kind, values: { Player: who.get(sender) ?? "A player", Trip: trip, "Trip ID": tripId }, groupId: tripId });
  });
}
