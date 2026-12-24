import "server-only";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { insights } from "@/lib/insights/stats";
import { profileHistoryFromJson } from "@/lib/platform/playerRoundsRows";
import { blockedWith, friendRoundAudience, loadPlayerLiveRound } from "@/lib/platform/liveRoundsServer";
import { dueAlerts, type AlertHole, type Baseline } from "@/lib/platform/roundAlerts";
import type { LiveRoundKind } from "@/lib/platform/liveRounds";
import { catalogEntry, type NotificationKind } from "./catalog.ts";
import { sendPush } from "./pushServer.ts";
import { finishKind, roundAlertAudience } from "./roundAlertAudience.ts";
import { HIGHLIGHT_RULE, highlightWords } from "./roundAlertWords.ts";
import { activeHighlights } from "./highlightPushes.ts";

/**
 * Round alerts (Part 2, docs/superpowers/plans/2026-12-24-round-alerts.md): after each hole save, ask the engine
 * (lib/platform/roundAlerts.ts) what this golfer's card has earned, send each once (supabase/round_alerts.sql
 * claim_round_alert) to its audience (roundAlertAudience.ts). Runs after the reply, never makes a save fail, and does
 * nothing for a Private round, before the SQL is run, or while the wording isn't approved yet.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204", "PGRST202", "42883"]);

const later = (work: () => Promise<unknown>) => {
  const task = () => work().catch((error) => console.error("round alerts failed:", error instanceof Error ? error.message : error));
  try { after(task); } catch { void task(); }
};

const link = (username: string | null | undefined, playerId: string) => username ? `/profile/${username}/live` : `/live-round/${playerId}`;

/** Followers of this golfer's round (round_follows_likes.sql). */
async function followersOf(key: string, playerId: string): Promise<string[]> {
  const { data, error } = await db().from("round_follows").select("follower").eq("round_key", key).eq("player", playerId).limit(2000);
  return error ? [] : ((data ?? []) as { follower: string }[]).map((r) => r.follower);
}

/** Everyone in the round's trip / tourney / league (Play rounds have none). */
async function matesOf(kind: LiveRoundKind, sourceId: string): Promise<string[]> {
  const id = sourceId.split(":")[0];
  const reply = kind === "trip" ? await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", id).eq("invitation_status", "accepted").limit(500)
    : kind === "tourney" ? await db().from("code_tournament_players").select("profile_id").eq("tournament_id", id).limit(500)
    : kind === "league" ? await db().from("league_players").select("profile_id").eq("league_id", id).limit(500)
    : null;
  if (!reply || reply.error) return [];
  return ((reply.data ?? []) as { profile_id: string | null }[]).map((r) => r.profile_id).filter((v): v is string => !!v);
}

/** The golfer's numbers for this round: frozen at the first check (round_alert_baseline), so it's one read per hole. */
async function baselineFor(key: string, playerId: string): Promise<Baseline | null> {
  const saved = await db().from("round_alert_baseline").select("average_to_par, scoring_average, best_total, eighteens").eq("round_key", key).eq("player", playerId).maybeSingle();
  if (saved.error && MISSING.has(saved.error.code ?? "")) return null;
  const row = saved.data as { average_to_par: number | null; scoring_average: number | null; best_total: number | null; eighteens: number } | null;
  if (row) return { averageToPar: row.average_to_par === null ? null : Number(row.average_to_par), scoringAverage: row.scoring_average === null ? null : Number(row.scoring_average), best: row.best_total, eighteens: row.eighteens };
  const { data, error } = await db().rpc("list_profile_rounds", { p_viewer: playerId, p_owner: playerId });
  if (error) return null;
  const { overview } = insights(profileHistoryFromJson(data), { range: "all", only18: false, today: new Date().toISOString().slice(0, 10) });
  const baseline: Baseline = { averageToPar: overview.averageToPar, scoringAverage: overview.scoringAverage, best: overview.best?.total ?? null, eighteens: overview.eighteens };
  await db().from("round_alert_baseline").upsert({ round_key: key, player: playerId, average_to_par: baseline.averageToPar, scoring_average: baseline.scoringAverage,
    best_total: baseline.best, eighteens: baseline.eighteens }, { onConflict: "round_key,player", ignoreDuplicates: true });
  return baseline;
}

async function audiences(playerId: string, key: string, kind: LiveRoundKind, sourceId: string) {
  const [followers, friends, mates, blocked, profile] = await Promise.all([
    followersOf(key, playerId), friendRoundAudience(playerId), matesOf(kind, sourceId), blockedWith(playerId),
    db().from("profiles").select("rounds_visibility").eq("id", playerId).maybeSingle(),
  ]);
  const golferPrivate = (profile.data as { rounds_visibility?: string } | null)?.rounds_visibility !== "public";
  return { groups: { followers, friends, mates }, opts: { golfer: playerId, blocked, golferPrivate, friendSet: new Set(friends) } };
}

/** Big plays say what the trip Highlights say (approved in the Highlights Admin), sent as one type. */
const usesHighlights = (kind: string) => kind in HIGHLIGHT_RULE;

/**
 * After a hole is saved (Play, trip, tourney, league; never a correction). `hole` = the hole just saved (the last one of
 * a batch), so a shotgun start's holes 1–9 count; missing = the highest hole scored.
 * Cheap on purpose (docs/architecture/scaling.md): the round, what
 * was sent, and the engine; the baseline only from 6 holes; audiences only when something is due.
 */
export function pushRoundAlerts(playerId: string, hole?: number) {
  later(async () => {
    const round = await loadPlayerLiveRound(playerId);
    if (!round || round.status !== "live") return;
    const key = `${round.kind}:${round.sourceId}`;
    const holes: AlertHole[] = round.holes.map((h) => ({ hole: h.hole, par: round.parsKnown ? h.par : null, strokes: h.strokes }));
    const scored = holes.filter((h) => typeof h.strokes === "number");
    if (!scored.length) return;
    const newest = hole && scored.some((h) => h.hole === hole) ? hole : Math.max(...scored.map((h) => h.hole));
    const [sentRows, settings] = await Promise.all([
      db().from("round_alerts_sent").select("event").eq("round_key", key).eq("player", playerId),
      db().from("live_round_settings").select("round_private, struggling_off").eq("player", playerId).eq("round_key", key).maybeSingle(),
    ]);
    if (sentRows.error) return; // round_alerts.sql not run yet
    const row = settings.error ? null : settings.data as { round_private?: boolean; struggling_off?: boolean } | null;
    if (row?.round_private) return; // a Private round: nothing to anyone
    const sent = new Set(((sentRows.data ?? []) as { event: string }[]).map((r) => r.event));
    // Pace, PR and hot / struggling start at 6 holes; before that the baseline isn't needed.
    const baseline = scored.length >= 6 ? await baselineFor(key, playerId) : null;
    const found = dueAlerts({ name: round.player.name, holes, newest, baseline, sent, strugglingOff: row?.struggling_off === true });
    const highlights = found.some((a) => usesHighlights(a.kind)) ? await activeHighlights() : null;
    // Each alert's words: the Highlights' approved ones for big plays, else the catalog's once the owner approves them.
    const due = found.map((alert) => ({ alert, words: usesHighlights(alert.kind) ? (highlights ? highlightWords(highlights.config, alert.kind, alert.values) : null) : undefined }))
      .filter(({ alert, words }) => usesHighlights(alert.kind) ? !!words : catalogEntry(alert.kind as NotificationKind).approved);
    if (!due.length) return;
    const who = await audiences(playerId, key, round.kind, round.sourceId);
    for (const { alert, words } of due) {
      let to = roundAlertAudience(who.groups, who.opts, alert.audience);
      // A trip round: trip members already get the trip Highlight for a big play, so not this copy too.
      if (words && round.kind === "trip") { const mates = new Set(who.groups.mates); to = to.filter((id) => !mates.has(id)); }
      if (!to.length) continue;
      const claimed = await db().rpc("claim_round_alert", { p_key: key, p_player: playerId, p_event: alert.event });
      if (claimed.error || claimed.data !== true) continue;
      const values = { ...alert.values, Username: round.player.username ?? "", "Profile ID": playerId };
      await sendPush(words ? { to, kind: "followedBigPlay", values, words, link: link(round.player.username, playerId) }
        : { to, kind: alert.kind as NotificationKind, values, link: link(round.player.username, playerId) });
    }
  });
}

/**
 * The finish for followers (with their scoring average, or the 59 / new PR wording). Returns who got it, so the friend
 * finish (friendRoundPushes.ts) leaves them out: never both.
 */
export async function pushFollowerFinish(playerId: string, input: { kind: LiveRoundKind; sourceId: string; name: string; username: string | null; total: number;
  /** finishedWords(): Score, "A Score", ToPar. */ words: Record<string, string> }): Promise<Set<string>> {
  const key = `${input.kind}:${input.sourceId}`;
  const who = await audiences(playerId, key, input.kind, input.sourceId);
  const to = roundAlertAudience({ followers: who.groups.followers, friends: [], mates: [] }, who.opts, "followers");
  if (!to.length) return new Set();
  const baseline = await baselineFor(key, playerId);
  const average = baseline?.scoringAverage === null || baseline?.scoringAverage === undefined ? "" : String(Math.round(baseline.scoringAverage));
  const picked = finishKind(input.total, baseline);
  // No scoring average yet: the plain finish words (they'd read "Their scoring average is ." otherwise).
  const kind: NotificationKind | "followedRoundPr" = picked === "followedRoundFinished" && !average ? "friendRoundFinished" : picked;
  // A new PR says what the trip Highlight says (HL-009); the others wait for the owner's approval.
  const prWords = kind === "followedRoundPr" ? await activeHighlights().then((h) => h ? highlightWords(h.config, "followedRoundPr", { Player: input.name }) : null) : null;
  if (kind === "followedRoundPr" ? !prWords : !catalogEntry(kind).approved) return new Set(); // not approved yet: friends keep getting their usual finish
  const claimed = await db().rpc("claim_round_alert", { p_key: key, p_player: playerId, p_event: "finish" });
  // Not installed / failed: send nothing here, so the friend finish still reaches everyone it would have.
  if (claimed.error) return new Set();
  if (claimed.data !== true) return new Set(to); // already sent to them
  const values = { ...input.words, Player: input.name, Score: `${input.total} (${input.words.ToPar})`, Username: input.username ?? "", "Profile ID": playerId,
    Average: average, Best: baseline?.best ? String(baseline.best) : "" };
  await sendPush(prWords ? { to, kind: "followedBigPlay", values, words: prWords, link: link(input.username, playerId) }
    : { to, kind: kind as NotificationKind, values, link: link(input.username, playerId) });
  return new Set(to);
}
