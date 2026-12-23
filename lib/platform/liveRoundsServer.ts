import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { getSharedRound, myLiveSharedRound } from "./sharedRoundsServer.ts";
import { getCodeTournament, listMyCodeTournaments } from "./codeTournamentsServer.ts";
import { getLeague, listMyLeagues } from "./leaguesServer.ts";
import { getTripRoundScoring } from "./tripScoringServer.ts";
import { buildLiveRound, liveCard, sortCards, type LiveRound, type LiveRoundCard, type LiveRoundInput, type LiveRoundKind, type LiveRoundPlayer } from "./liveRounds.ts";
import { fromCodeTournament, fromLeague, fromSharedRound, fromTripScoring } from "./liveRoundSources.ts";
import { canWatch, eventExtraAllowed, stripEventExtra, type WatchFacts, type WatchReply } from "./liveRoundWatch.ts";
import { pickCurrent, placeLabel } from "./liveRoundPick.ts";
import { DAY_FINAL_HOURS, roundDay } from "./liveRoundDay.ts";
import { livePrivate } from "./liveRoundSettingsServer.ts";
import { hiddenFrom } from "./liveRoundSettings.ts";

/**
 * Friends' live rounds, server side (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md 6c/6d). Reads the
 * existing round tables with the service-role key (no copy of any score), builds the shared shape and applies the
 * watch rule. Anything missing (an SQL file not run, a failed read) counts as "not live", never an error.
 */
const db = () => createSupabaseServiceRoleClient();
/** Finished rounds are looked up this far back; pickCurrent then keeps 60 minutes (or the whole day, liveRoundDay.ts). */
const FINAL_MS = DAY_FINAL_HOURS * 60 * 60_000;
/** Trip groups started within this long can still be showing (a long round + a whole day of Final). */
const TRIP_WINDOW_MS = (16 + DAY_FINAL_HOURS) * 60 * 60_000;
/** Whole day = Final stays the rest of the day + "between rounds" (the app asks with ?day=1). */
export type LiveRoundOptions = { wholeDay?: boolean };
const day = (now: Date, offset: number) => new Date(now.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
/** "Today" in any time zone: yesterday through tomorrow in UTC. */
const aroundToday = (date: string | null | undefined, now: Date) => !!date && date >= day(now, -1) && date <= day(now, 1);

type ProfileRow = { id: string; display_name: string | null; username: string | null; avatar_path: string | null; rounds_visibility?: string | null };

async function players(ids: string[]): Promise<Map<string, LiveRoundPlayer & { visibility: "public" | "private" }>> {
  if (!ids.length) return new Map();
  const { data, error } = await db().from("profiles").select("id, display_name, username, avatar_path, rounds_visibility").in("id", ids).is("deleted_at", null);
  if (error) return new Map();
  return new Map(((data ?? []) as ProfileRow[]).map((p) => [p.id, {
    profileId: p.id, name: p.display_name?.trim() || p.username || "Golfer", username: p.username, photoUrl: profilePhotoUrl(p.avatar_path),
    visibility: p.rounds_visibility === "public" ? "public" : "private",
  }]));
}

/** Total to par + holes played per player, for a leaderboard place. */
function field(par: number[], holes: { profileId: string; hole: number; strokes: number }[]) {
  const by = new Map<string, { id: string; toPar: number; thru: number }>();
  for (const h of holes) {
    const row = by.get(h.profileId) ?? { id: h.profileId, toPar: 0, thru: 0 };
    row.toPar += h.strokes - (par[h.hole - 1] ?? 4);
    row.thru += 1;
    by.set(h.profileId, row);
  }
  return [...by.values()];
}

async function playCandidates(player: LiveRoundPlayer, now: Date): Promise<LiveRoundInput[]> {
  const ids = new Set<string>();
  const live = await myLiveSharedRound(player.profileId);
  if (live.ok && live.value) ids.add(live.value);
  // Submitted in the last hour (shared_round_own_scores.sql): still shows as Final after the whole round ended.
  const recent = await db().from("shared_round_players").select("round_id").eq("profile_id", player.profileId)
    .gte("submitted_at", new Date(now.getTime() - FINAL_MS).toISOString());
  if (!recent.error) for (const r of (recent.data ?? []) as { round_id: string }[]) ids.add(r.round_id);
  const out: LiveRoundInput[] = [];
  for (const id of ids) {
    const round = await getSharedRound(player.profileId, id);
    const input = round.ok && round.value ? fromSharedRound(round.value, player) : null;
    if (input) out.push(input);
  }
  return out;
}

type TripMeta = { tripId: string; tripName: string; roundNumber: number; course: string; tee: string | null; teeRating: number | null; teeSlope: number | null };
async function tripRoundsFor(playerId: string, now: Date): Promise<TripMeta[]> {
  const mine = await db().from("scoring_group_players").select("group_id").eq("profile_id", playerId);
  if (mine.error || !mine.data?.length) return [];
  const groups = await db().from("scoring_groups").select("golf_trip_round_id, started_at")
    .in("id", (mine.data as { group_id: string }[]).map((g) => g.group_id))
    .gte("started_at", new Date(now.getTime() - TRIP_WINDOW_MS).toISOString());
  if (groups.error || !groups.data?.length) return [];
  const rounds = await db().from("golf_trip_rounds").select("id, golf_trip_id, round_number, course_name, par_tee, par_tee_rating, par_tee_slope")
    .in("id", (groups.data as { golf_trip_round_id: string }[]).map((g) => g.golf_trip_round_id));
  if (rounds.error || !rounds.data?.length) return [];
  const rows = rounds.data as { golf_trip_id: string; round_number: number; course_name: string | null; par_tee: string | null; par_tee_rating: number | null; par_tee_slope: number | null }[];
  const trips = await db().from("golf_trips").select("id, name").in("id", rows.map((r) => r.golf_trip_id));
  const nameOf = new Map(((trips.data ?? []) as { id: string; name: string }[]).map((t) => [t.id, t.name]));
  return rows.map((r) => ({ tripId: r.golf_trip_id, tripName: nameOf.get(r.golf_trip_id) ?? "Golf Trip", roundNumber: r.round_number, course: r.course_name ?? "Golf course",
    tee: r.par_tee, teeRating: r.par_tee_rating, teeSlope: r.par_tee_slope }));
}

/** Each trip's rounds by date, for "Round 3 Final, Round 4 Upcoming" (liveRoundDay.ts). Failed read = no schedule. */
async function tripSchedules(tripIds: string[]): Promise<Map<string, { number: number; date: string | null }[]>> {
  const out = new Map<string, { number: number; date: string | null }[]>();
  if (!tripIds.length) return out;
  const { data, error } = await db().from("golf_trip_rounds").select("golf_trip_id, round_number, play_date").in("golf_trip_id", tripIds);
  if (error) return out;
  for (const r of (data ?? []) as { golf_trip_id: string; round_number: number; play_date: string | null }[]) {
    out.set(r.golf_trip_id, [...(out.get(r.golf_trip_id) ?? []), { number: r.round_number, date: r.play_date }]);
  }
  return out;
}

async function tripCandidates(player: LiveRoundPlayer, now: Date): Promise<LiveRoundInput[]> {
  const out: LiveRoundInput[] = [];
  const metas = await tripRoundsFor(player.profileId, now);
  const schedules = await tripSchedules([...new Set(metas.map((m) => m.tripId))]);
  const scheduleFor = (tripId: string, roundNumber: number) => {
    const rounds = schedules.get(tripId) ?? [];
    const date = rounds.find((r) => r.number === roundNumber)?.date ?? null;
    return date ? { date, numbers: rounds.filter((r) => r.date === date).map((r) => r.number) } : null;
  };
  for (const meta of metas) {
    const scoring = await getTripRoundScoring(player.profileId, meta.tripId, meta.roundNumber);
    if (!scoring || scoring === "failed") continue;
    const input = fromTripScoring({
      tripId: meta.tripId, tripName: meta.tripName, scoring, player, course: meta.course, tee: meta.tee, teeRating: meta.teeRating, teeSlope: meta.teeSlope,
      par: scoring.pars?.pars?.length === 18 ? scoring.pars.pars : null, yards: null, match: null, team: null,
    });
    if (input) out.push({ ...input, schedule: scheduleFor(meta.tripId, meta.roundNumber) });
  }
  return out;
}

async function tourneyCandidates(player: LiveRoundPlayer, now: Date): Promise<LiveRoundInput[]> {
  const list = await listMyCodeTournaments(player.profileId);
  if (!list.ok) return [];
  const out: LiveRoundInput[] = [];
  for (const t of list.value.filter((x) => x.status === "live" && (x.firstDate ?? "") <= day(now, 1) && (x.lastDate ?? "9999") >= day(now, -1))) {
    const got = await getCodeTournament(player.profileId, t.id);
    if (!got.ok || !got.value) continue;
    const tourney = got.value;
    for (const round of tourney.rounds.filter((r) => aroundToday(r.date, now))) {
      const holes = tourney.holes.filter((h) => h.round === round.number);
      const place = placeLabel(field(round.setup.course.par, holes), player.profileId);
      const submittedAt = tourney.cards.find((c) => c.profileId === player.profileId && c.round === round.number)?.submittedAt ?? null;
      const input = fromCodeTournament(tourney, round.number, player, place, submittedAt);
      const sameDay = tourney.rounds.filter((r) => r.date === round.date).map((r) => r.number);
      if (input) out.push({ ...input, schedule: { date: round.date ?? null, numbers: sameDay } });
    }
  }
  return out;
}

async function leagueCandidates(player: LiveRoundPlayer, now: Date): Promise<LiveRoundInput[]> {
  const list = await listMyLeagues(player.profileId);
  if (!list.ok) return [];
  const out: LiveRoundInput[] = [];
  for (const l of list.value.filter((x) => x.status === "live" && aroundToday(x.date, now))) {
    const got = await getLeague(player.profileId, l.id);
    if (!got.ok || !got.value) continue;
    const league = got.value;
    // A submitted group has no submit time saved, so it stops showing once submitted.
    if (league.groups.find((g) => g.players.includes(player.profileId))?.submitted) continue;
    const input = fromLeague(league, player, placeLabel(field(league.course.par, league.holes), player.profileId), null);
    if (input) out.push({ ...input, schedule: { date: league.date ?? null, numbers: [] } });
  }
  return out;
}

async function currentRound(player: LiveRoundPlayer, now: Date, opts: LiveRoundOptions = {}): Promise<LiveRound | null> {
  const lists = await Promise.all([playCandidates, tripCandidates, tourneyCandidates, leagueCandidates]
    .map((load) => load(player, now).catch(() => [] as LiveRoundInput[])));
  const all = lists.flat();
  const input = pickCurrent(all, now, opts);
  if (!input) return null;
  const round = buildLiveRound(input);
  return opts.wholeDay ? { ...round, day: roundDay(input, all) } : round;
}

/** This player's live round (no permission check), or null. `wholeDay` adds the day (live / between / final). */
export async function loadPlayerLiveRound(playerId: string, now = new Date(), opts: LiveRoundOptions = {}): Promise<LiveRound | null> {
  const player = (await players([playerId])).get(playerId);
  if (!player) return null;
  return currentRound(stripVisibility(player), now, opts);
}

function stripVisibility(p: LiveRoundPlayer & { visibility?: unknown }): LiveRoundPlayer {
  return { profileId: p.profileId, name: p.name, username: p.username, photoUrl: p.photoUrl };
}

/** Accepted friends + golf-trip mates (the app's Friends list, profile_suggestions.sql profile_friend_ids). */
async function friendIds(profileId: string): Promise<Set<string>> {
  const { data, error } = await db().rpc("profile_friend_ids", { p_profile: profileId });
  if (error || !Array.isArray(data)) return new Set();
  return new Set((data as unknown[]).map((row) => (typeof row === "string" ? row : (row as { profile_friend_ids?: string }).profile_friend_ids ?? "")).filter(Boolean));
}

/** People blocked either way with this profile (direct_messages.sql profile_blocks). */
export async function blockedWith(profileId: string): Promise<Set<string>> {
  const [a, b] = await Promise.all([
    db().from("profile_blocks").select("blocked").eq("blocker", profileId),
    db().from("profile_blocks").select("blocker").eq("blocked", profileId),
  ]);
  const out = new Set<string>();
  for (const r of (a.data ?? []) as { blocked: string }[]) out.add(r.blocked);
  for (const r of (b.data ?? []) as { blocker: string }[]) out.add(r.blocker);
  return out;
}

export async function canWatchFacts(viewerId: string, playerId: string): Promise<WatchFacts | null> {
  const player = (await players([playerId])).get(playerId);
  if (!player) return null;
  const [friends, blocked] = await Promise.all([friendIds(playerId), blockedWith(playerId)]);
  return { viewerId, playerId, visibility: player.visibility, friends: friends.has(viewerId), blocked: blocked.has(viewerId) };
}

/** Is the viewer allowed inside this round's event (match, team, place, its other rounds)? Play rounds have no event. */
export async function extraAllowed(viewerId: string, kind: LiveRoundKind, sourceId: string): Promise<boolean> {
  const id = sourceId.split(":")[0];
  const read = async (table: string, idColumn: string, memberTable: string, memberId: string, organizer: string | null) => {
    const event = await db().from(table).select(organizer ? `live_visibility, ${organizer}` : "live_visibility").eq("id", id).maybeSingle();
    const row = (event.data ?? null) as Record<string, string | null> | null;
    const member = await db().from(memberTable).select(memberId).eq(idColumn, id).eq(memberId, viewerId).limit(1);
    const isMember = (!member.error && !!member.data?.length) || (!!organizer && row?.[organizer] === viewerId);
    const v = row?.live_visibility;
    return eventExtraAllowed({ liveVisibility: v === "public" || v === "link" || v === "private" ? v : null, member: isMember });
  };
  try {
    if (kind === "trip") {
      const event = await db().from("golf_trips").select("live_visibility").eq("id", id).maybeSingle();
      const member = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", id).eq("profile_id", viewerId).eq("invitation_status", "accepted").limit(1);
      const v = (event.data as { live_visibility?: string } | null)?.live_visibility;
      return eventExtraAllowed({ liveVisibility: v === "public" || v === "link" || v === "private" ? v : null, member: !member.error && !!member.data?.length });
    }
    if (kind === "tourney") return await read("code_tournaments", "tournament_id", "code_tournament_players", "profile_id", "organizer");
    if (kind === "league") return await read("leagues", "league_id", "league_players", "profile_id", "organizer");
  } catch {
    return false;
  }
  return false;
}

/** "Show me this player's round": the round (event inside only if allowed), or "not-live" for not playing / not allowed. */
export async function watchPlayer(viewerId: string, playerId: string, now = new Date(), opts: LiveRoundOptions = {}): Promise<WatchReply> {
  const facts = await canWatchFacts(viewerId, playerId);
  if (!facts || !canWatch(facts)) return { status: "not-live" };
  const round = await loadPlayerLiveRound(playerId, now, opts);
  if (!round) return { status: "not-live" };
  // A Private round (the golfer's gear, owner 2026-12-08): only they see it.
  if (viewerId !== playerId && hiddenFrom(await livePrivate(playerId, `${round.kind}:${round.sourceId}`), viewerId, playerId)) return { status: "not-live" };
  if (!round.event) return { status: "live", round };
  const allowed = viewerId === playerId || await extraAllowed(viewerId, round.kind, round.sourceId);
  // The event profile on the live sheet (owner 2026-12-07): only for an event the viewer may see.
  const open = allowed && round.kind !== "play" ? { kind: round.kind, id: round.sourceId.split(":")[0] } : null;
  return { status: "live", round: stripEventExtra(round, allowed), open };
}

/** Friends who might be live right now (supabase/friend_live_rounds.sql friends_live_candidates): one query in the
 *  database, so no long id lists. Not installed / failed = nobody. */
async function liveCandidates(viewerId: string, now: Date): Promise<string[]> {
  const { data, error } = await db().rpc("friends_live_candidates", {
    p_viewer: viewerId, p_since: new Date(now.getTime() - TRIP_WINDOW_MS).toISOString(), p_from: day(now, -1), p_to: day(now, 1),
  });
  if (error || !Array.isArray(data)) return [];
  return (data as unknown[]).map((row) => (typeof row === "string" ? row : (row as { friends_live_candidates?: string }).friends_live_candidates ?? "")).filter(Boolean);
}

/** The Playing tab: my friends in a round right now (or Final in the last hour), furthest along first. */
export async function friendsLive(viewerId: string, now = new Date(), opts: LiveRoundOptions = {}): Promise<LiveRoundCard[]> {
  // Friends + blocks are applied inside friends_live_candidates.
  const people = await players(await liveCandidates(viewerId, now));
  const cards: LiveRoundCard[] = [];
  await Promise.all([...people.values()].map(async (p) => {
    const round = await currentRound(stripVisibility(p), now, opts).catch(() => null);
    // A Private round stays off friends' Playing tab (owner 2026-12-08).
    if (round && !(await livePrivate(p.profileId, `${round.kind}:${round.sourceId}`))) cards.push(liveCard(round));
  }));
  return sortCards(cards);
}

/** Friends of this player who aren't blocked either way: who hears about their round (strangers never do). */
export async function friendRoundAudience(playerId: string): Promise<string[]> {
  const [friends, blocked] = await Promise.all([friendIds(playerId), blockedWith(playerId)]);
  return [...friends].filter((id) => !blocked.has(id) && id !== playerId);
}
