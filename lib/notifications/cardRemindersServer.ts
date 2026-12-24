import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { loadPlayerLiveRound } from "@/lib/platform/liveRoundsServer";
import type { LiveRound } from "@/lib/platform/liveRounds";
import { cardComplete, cardReminderDue, dueLeagueTees, type LeagueTee } from "./eventPushPlans.ts";
import { DEFAULT_TRIP_TIME_ZONE, localNow } from "./reminders.ts";
import { sendPush } from "./pushServer.ts";

/**
 * Two timed reminders for the 5-minute timer (owner-approved 2026-12-06, project_specs.md "More notifications"):
 *  - "Submit your card": 30 minutes after a card has every hole scored, if it still isn't submitted (Trip, Tourney,
 *    League scorer, Play). The first time the timer sees the full card it notes it (push_reminders_sent "…:seen"); 30
 *    minutes later it sends once ("…:sent"). No new table: both notes live in push_reminders_sent.
 *  - League tee time: 30 minutes before a league group's tee time. Leagues save no time zone, so Central time.
 */
const db = () => createSupabaseServiceRoleClient();
const ROUND_WINDOW_MS = 12 * 3_600_000;
const MAX_PLAYERS = 300;

async function claim(key: string): Promise<boolean> {
  const { error } = await db().from("push_reminders_sent").insert({ key: key.slice(0, 200) });
  return !error;
}
async function seenAt(key: string): Promise<string | null> {
  const { data } = await db().from("push_reminders_sent").select("sent_at").eq("key", key.slice(0, 200)).maybeSingle();
  return (data as { sent_at?: string } | null)?.sent_at ?? null;
}
const day = (now: Date, offset: number) => new Date(now.getTime() + offset * 86_400_000).toISOString().slice(0, 10);

/** Players who might have an open card right now (each source's people; the live round decides). */
async function candidates(now: Date): Promise<string[]> {
  const since = new Date(now.getTime() - ROUND_WINDOW_MS).toISOString();
  const ids = new Set<string>();
  const add = (rows: unknown, field: string) => { for (const r of (rows ?? []) as Record<string, string | null>[]) if (r[field]) ids.add(r[field]!); };

  const shared = await db().from("shared_rounds").select("id").eq("status", "live").gte("started_at", since).limit(500);
  const sharedIds = ((shared.data ?? []) as { id: string }[]).map((r) => r.id);
  if (sharedIds.length) add((await db().from("shared_round_players").select("profile_id").in("round_id", sharedIds).eq("status", "joined").is("submitted_at", null)).data, "profile_id");

  const groups = await db().from("scoring_groups").select("id").gte("started_at", since).limit(500);
  const groupIds = ((groups.data ?? []) as { id: string }[]).map((g) => g.id);
  if (groupIds.length) add((await db().from("scoring_group_players").select("profile_id").in("group_id", groupIds)).data, "profile_id");

  const rounds = await db().from("code_tournament_rounds").select("tournament_id").gte("round_date", day(now, -1)).lte("round_date", day(now, 1)).limit(500);
  const tourneyIds = [...new Set(((rounds.data ?? []) as { tournament_id: string }[]).map((r) => r.tournament_id))];
  if (tourneyIds.length) {
    const live = await db().from("code_tournaments").select("id").in("id", tourneyIds).eq("status", "live");
    const liveIds = ((live.data ?? []) as { id: string }[]).map((t) => t.id);
    if (liveIds.length) add((await db().from("code_tournament_players").select("profile_id").in("tournament_id", liveIds)).data, "profile_id");
  }

  // Leagues: the group's scorer submits for the group, so only scorers of groups not yet submitted.
  const leagues = await db().from("leagues").select("id").eq("status", "live").gte("round_date", day(now, -1)).lte("round_date", day(now, 1)).limit(500);
  const leagueIds = ((leagues.data ?? []) as { id: string }[]).map((l) => l.id);
  if (leagueIds.length) add((await db().from("league_groups").select("scorer").in("league_id", leagueIds).is("submitted_at", null)).data, "scorer");

  return [...ids].slice(0, MAX_PLAYERS);
}

/** Where tapping the reminder opens: that round's scorecard (trip round, Play round) or the tourney / league. */
function cardLink(round: LiveRound): string {
  const id = round.sourceId.split(":")[0]; // trip "<tripId>:<round>", tourney "<id>:<round>", league / Play "<id>"
  switch (round.kind) {
    case "trip": return `/golf-trips/${id}/round`;
    case "tourney": return `/tourneys/${id}`;
    case "league": return `/leagues/${id}`;
    default: return `/rounds/${round.sourceId}`;
  }
}

/** True when the player's live trip group has everyone else's card in (so "Your group is waiting" covers them). */
async function groupWaitingOn(playerId: string, now: Date): Promise<boolean> {
  const since = new Date(now.getTime() - ROUND_WINDOW_MS).toISOString();
  const mine = await db().from("scoring_group_players").select("group_id, scoring_groups!inner(started_at)").eq("profile_id", playerId).is("submitted_at", null).gte("scoring_groups.started_at", since).limit(5);
  const groupIds = ((mine.data ?? []) as { group_id: string }[]).map((r) => r.group_id);
  if (mine.error || !groupIds.length) return false;
  const all = await db().from("scoring_group_players").select("group_id, profile_id, submitted_at").in("group_id", groupIds);
  const rows = (all.data ?? []) as { group_id: string; profile_id: string; submitted_at: string | null }[];
  return groupIds.some((g) => { const others = rows.filter((r) => r.group_id === g && r.profile_id !== playerId); return others.length > 0 && others.every((r) => r.submitted_at); });
}

export async function sendCardReminders(now = new Date()): Promise<number> {
  let sent = 0;
  for (const playerId of await candidates(now)) {
    const round = await loadPlayerLiveRound(playerId, now).catch(() => null);
    if (!round || round.status !== "live" || !cardComplete(round.holes)) continue;
    const base = `card:${round.kind}:${round.sourceId}:${playerId}`;
    if (await claim(`${base}:seen`)) continue; // just noticed: remind in 30 minutes if it's still open
    const first = await seenAt(`${base}:seen`);
    if (!first || !cardReminderDue(first, now)) continue;
    // A trip player the rest of the group is waiting on hears "Your group is waiting" instead (owner 2026-12-24: no doubles).
    if (round.kind === "trip" && await groupWaitingOn(playerId, now)) continue;
    if (!await claim(`${base}:sent`)) continue;
    const result = await sendPush({ to: [playerId], kind: "cardReminder", values: { Course: round.course }, link: cardLink(round) });
    if (result.status === "ok") sent += result.sent;
  }
  return sent;
}

export async function sendLeagueTeeTimes(now = new Date()): Promise<number> {
  const nowLocal = localNow(DEFAULT_TRIP_TIME_ZONE, now);
  const today = nowLocal.slice(0, 10);
  const leagues = await db().from("leagues").select("id, name, course, round_date").eq("status", "live").eq("round_date", today).limit(500);
  const rows = (leagues.data ?? []) as { id: string; name: string; course: { name?: string } | null; round_date: string }[];
  if (!rows.length) return 0;
  const groups = await db().from("league_groups").select("league_id, number, tee_time, players").in("league_id", rows.map((l) => l.id)).is("submitted_at", null);
  const tees: LeagueTee[] = ((groups.data ?? []) as { league_id: string; number: number; tee_time: string; players: string[] }[])
    .map((g) => ({ leagueId: g.league_id, date: today, group: g.number, time: g.tee_time, players: g.players ?? [] }));
  let sent = 0;
  for (const tee of dueLeagueTees(tees, nowLocal)) {
    const league = rows.find((l) => l.id === tee.leagueId);
    if (!league || !await claim(`league-tee:${tee.leagueId}:${tee.group}:${tee.date}`)) continue;
    const [h, m] = tee.time.split(":").map(Number);
    const time = `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    const result = await sendPush({ to: tee.players, kind: "leagueTeeTime", values: { League: league.name, Course: league.course?.name ?? "the course", Time: time, "League ID": league.id }, groupId: league.id });
    if (result.status === "ok") sent += result.sent;
  }
  return sent;
}
