import "server-only";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { friendRoundAudience, loadPlayerLiveRound } from "@/lib/platform/liveRoundsServer";
import { livePrivate } from "@/lib/platform/liveRoundSettingsServer";
import type { LiveRoundKind } from "@/lib/platform/liveRounds";
import { getLeague } from "@/lib/platform/leaguesServer";
import { sendPush } from "./pushServer.ts";
import { finishedWords, pushEventKey } from "./friendRoundMoments.ts";
import { pushFollowerFinish } from "./roundAlertPushes.ts";

/**
 * Friends' live rounds pushes (spec 2026-12-06 friends live rounds, 6e): "started a round" and "finished" (the eagle /
 * hole-in-one push was removed by the owner 2026-12-06). Called after a save, without waiting (a failure never changes what the player sees). The player's current
 * live round says which round it is; each push goes out once per round + player + event
 * (supabase/friend_live_rounds.sql claim_friend_round_push; without that file nothing is sent). Only the player's
 * friends (minus blocks) hear about it, and sendPush checks each one's "Friends' rounds" switch.
 */
const db = () => createSupabaseServiceRoleClient();

/** A finished round that's no longer live (a scorekeeper's round that ended, a submitted league group). */
export type FinishedSummary = { kind: LiveRoundKind; sourceId: string; course: string; strokes: number[]; pars: number[] };

async function claim(source: LiveRoundKind, sourceId: string, playerId: string, event: string): Promise<boolean> {
  const { data, error } = await db().rpc("claim_friend_round_push", { p_source: source, p_source_id: sourceId, p_profile: playerId, p_event: event });
  return !error && data === true;
}

/** After the reply is sent (a serverless function stays alive for it, like islandPushServer); outside a request, now. */
const later = (work: () => Promise<unknown>) => {
  const task = () => work().catch(() => undefined);
  try { after(task); } catch { void task(); }
};

/** Their profile with the live round slid up (owner 2026-12-07); no username yet → the live round link, which still works. */
const openLink = (playerId: string, username: string | null | undefined) => username ? `/profile/${username}/live` : `/live-round/${playerId}`;

export function pushFriendRoundStarted(playerId: string) {
  later(async () => {
    const to = await friendRoundAudience(playerId);
    if (!to.length) return;
    const round = await loadPlayerLiveRound(playerId);
    // A Private round (owner 2026-12-08): no "started playing" push.
    if (!round || round.status !== "live" || await livePrivate(playerId, `${round.kind}:${round.sourceId}`) || !(await claim(round.kind, round.sourceId, playerId, pushEventKey("start")))) return;
    await sendPush({ to, kind: "friendRoundStarted", values: { Player: round.player.name, Course: round.course, "Profile ID": playerId, Username: round.player.username ?? "" }, link: openLink(playerId, round.player.username) });
  });
}

export function pushFriendRoundFinished(playerId: string, fallback?: FinishedSummary) {
  later(async () => {
    const friends = await friendRoundAudience(playerId);
    const round = await loadPlayerLiveRound(playerId);
    let summary: FinishedSummary | null = null;
    if (round?.status === "final") {
      const scored = round.holes.filter((h) => h.strokes !== null);
      summary = { kind: round.kind, sourceId: round.sourceId, course: round.course, strokes: scored.map((h) => h.strokes!), pars: scored.map((h) => h.par) };
    } else if (fallback) summary = fallback;
    if (!summary || !summary.strokes.length || await livePrivate(playerId, `${summary.kind}:${summary.sourceId}`) || !(await claim(summary.kind, summary.sourceId, playerId, pushEventKey("finish")))) return;
    const { data } = await db().from("profiles").select("display_name, username").eq("id", playerId).maybeSingle();
    const who = data as { display_name?: string | null; username?: string | null } | null;
    // Round alerts (2026-12-24): followers get their own finish (with the scoring average); friends who follow don't get this one too.
    const name = who?.display_name?.trim() || who?.username || "A golfer";
    const followed = await pushFollowerFinish(playerId, { kind: summary.kind, sourceId: summary.sourceId, name, username: who?.username ?? null,
      total: summary.strokes.reduce((t, n) => t + n, 0), words: finishedWords(summary.strokes, summary.pars) }).catch(() => new Set<string>());
    const to = friends.filter((id) => !followed.has(id));
    if (!to.length) return;
    await sendPush({ to, kind: "friendRoundFinished", values: { Player: who?.display_name?.trim() || who?.username || "A friend", Course: summary.course, "Profile ID": playerId, Username: who?.username ?? "", ...finishedWords(summary.strokes, summary.pars) }, link: openLink(playerId, who?.username) });
  });
}

/** A league group's scorer submitted: "finished" for everyone in the group (a submitted group is no longer live). */
export function pushLeagueGroupFinished(scorerId: string, leagueId: string, group: number) {
  later(async () => {
    const got = await getLeague(scorerId, leagueId);
    if (!got.ok || !got.value) return;
    const league = got.value;
    for (const playerId of league.groups.find((g) => g.number === group)?.players ?? []) {
      const holes = league.holes.filter((h) => h.profileId === playerId);
      pushFriendRoundFinished(playerId, { kind: "league", sourceId: league.id, course: league.course.name, strokes: holes.map((h) => h.strokes), pars: holes.map((h) => league.course.par[h.hole - 1] ?? 4) });
    }
  });
}

/** The organizer started a whole trip round: everyone in its groups. */
export function pushTripRoundStarted(tripId: string, roundNumber: number) {
  later(async () => {
    const round = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
    const id = (round.data as { id?: string } | null)?.id;
    if (!id) return;
    const groups = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", id);
    for (const g of (groups.data ?? []) as { id: string }[]) pushTripGroupStarted(g.id);
  });
}

/** Start round for a trip group: everyone in it. */
export function pushTripGroupStarted(groupId: string) {
  later(async () => {
    const { data } = await db().from("scoring_group_players").select("profile_id").eq("group_id", groupId);
    for (const row of (data ?? []) as { profile_id: string }[]) pushFriendRoundStarted(row.profile_id);
  });
}
