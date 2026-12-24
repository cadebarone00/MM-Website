import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { canWatchFacts, loadPlayerLiveRound } from "./liveRoundsServer.ts";
import { savedRoundForKey, setRoundPost } from "./roundPostsServer.ts";
import { liveSettingsRow, saveLiveSettings, deleteAllEngagement, postKeyFor, saveStruggling, strugglingOn } from "./liveRoundSettingsServer.ts";
import { effectiveRoundSettings, settingsRow, type RoundSettings, type RoundSettingsChange } from "./liveRoundSettings.ts";
import {
  COMMENT_MAX, SUMMARY_LATER_GAP_MS, activityLine, activityLineAll, canEngage, effectiveSetting, isEngagementSetting, isMissingColumn, isReaction, isReactionTarget, latestReactions, roundKey, settingChoices, summarize, summaryDue, withRoundSwitch,
  type Engagement, type EngagementSetting, type LiveComment, type Reaction,
} from "./liveRoundEngagement.ts";
import { commentMoment, type CommentPhase } from "./roundCommentMoments.ts";
import { blockedWordsProblem } from "../moderation/wordFilter.ts";
import { alertNewReport, postingBanProblem } from "../moderation/moderationServer.ts";
import type { LiveRound } from "./liveRounds.ts";
import { catalogEntry } from "../notifications/catalog.ts";

/**
 * Live round reactions + comments (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md). Every read
 * and write checks canEngage (the live round watch rules + blocks + the golfer's setting) first; the tables are service
 * role only (supabase/live_round_engagement.sql). Before that file is run everything answers "not installed" / off.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
export type EngagementResult<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "failed"; message?: string };
const refused = (message: string): EngagementResult<never> => ({ ok: false, code: "refused", message });
const failed = (error: { code?: string; message?: string } | null): { ok: false; code: "not_installed" | "failed" } =>
  MISSING.has(error?.code ?? "") ? { ok: false, code: "not_installed" } : { ok: false, code: "failed" };

/** The golfer's setting and profile level. */
async function settingOf(playerId: string): Promise<{ visibility: "public" | "private"; setting: EngagementSetting } | null> {
  const { data, error } = await db().from("profiles").select("rounds_visibility, live_engagement").eq("id", playerId).maybeSingle();
  if (error && MISSING.has(error.code ?? "")) {
    const plain = await db().from("profiles").select("rounds_visibility").eq("id", playerId).maybeSingle();
    const v = (plain.data as { rounds_visibility?: string } | null)?.rounds_visibility === "public" ? "public" : "private";
    return plain.data ? { visibility: v, setting: "off" } : null; // not installed yet: off for everyone
  }
  if (!data) return null;
  const row = data as { rounds_visibility?: string | null; live_engagement?: string | null };
  const visibility = row.rounds_visibility === "public" ? "public" : "private";
  return { visibility, setting: effectiveSetting(row.live_engagement, visibility) };
}

/**
 * Is this round's switch on (owner 2026-12-07)? A Play round: its setup's `engagement` (Start Round, preloaded from Golf
 * Settings). A Trip / Tourney / League round (no player setup): the golfer's Golf Settings default. Missing = on.
 */
async function roundSwitchOn(playerId: string, key: string): Promise<{ on: boolean; private: boolean }> {
  // A saved round (round posts, §5b): its owner's switches on the round page win.
  const saved = await savedRoundForKey(playerId, key).catch(() => null);
  if (saved) {
    const live = await liveSettingsRow(playerId, key);
    return { on: !saved.engagement_off && !live?.engagement_off, private: !!saved.round_private || !!live?.round_private };
  }
  if (key.startsWith("saved:")) return { on: false, private: true };
  // My switches on the live round page (owner 2026-12-08) win over the Play setup / Golf Settings default.
  const live = await liveSettingsRow(playerId, key);
  if (live) return { on: !live.engagement_off, private: live.round_private };
  return { on: await liveSwitchOn(playerId, key), private: false };
}
async function liveSwitchOn(playerId: string, key: string): Promise<boolean> {
  if (key.startsWith("play:")) {
    const { data } = await db().from("shared_rounds").select("setup").eq("id", key.slice(5)).maybeSingle();
    return (data as { setup?: { engagement?: boolean } } | null)?.setup?.engagement !== false;
  }
  const { data } = await db().from("profile_preferences").select("golf_presets").eq("profile_id", playerId).maybeSingle();
  return (data as { golf_presets?: { engagement?: boolean } | null } | null)?.golf_presets?.engagement !== false;
}

/** May the viewer join in on the player's round? Also the effective setting (who, or "off" when this round's switch is off). */
export async function engagementAccess(viewerId: string, playerId: string, key: string): Promise<{ allowed: boolean; setting: EngagementSetting }> {
  const [facts, setting, round] = await Promise.all([canWatchFacts(viewerId, playerId), settingOf(playerId), roundSwitchOn(playerId, key).catch(() => ({ on: true, private: false }))]);
  if (!facts || !setting) return { allowed: false, setting: "off" };
  // A Private round: only its owner (owner 2026-12-07).
  if (round.private && viewerId !== playerId) return { allowed: false, setting: "off" };
  const effective = withRoundSwitch(setting.setting, round.on);
  return { allowed: canEngage(facts, effective), setting: effective };
}

/** The one key a round's likes / follows are saved under (round sheet top bar, 2026-12-23): same as comments. */
export async function canonicalRoundKey(playerId: string, key: string): Promise<string> {
  return (await discussionKeys(playerId, key)).canonical;
}
/** Is this round Private (owner switches on the live or saved round page)? */
export async function roundIsPrivate(playerId: string, key: string): Promise<boolean> {
  return (await roundSwitchOn(playerId, key).catch(() => ({ on: true, private: false }))).private;
}

/** Old saved-only discussions remain part of the same player-scoped round; new writes use the live key. */
async function discussionKeys(playerId: string, key: string): Promise<{ canonical: string; keys: string[] }> {
  const saved = await savedRoundForKey(playerId, key);
  if (!saved) return { canonical: key, keys: [key] };
  const canonical = await postKeyFor(saved);
  return { canonical, keys: [...new Set([canonical, `saved:${saved.id}`])] };
}

/** Reactions + comments on one of the player's rounds, as this viewer sees them. */
export async function loadEngagement(viewerId: string, playerId: string, key: string): Promise<EngagementResult<Engagement>> {
  const discussion = await discussionKeys(playerId, key);
  const access = await engagementAccess(viewerId, playerId, discussion.canonical);
  const off: Engagement = { on: false, setting: access.setting, reactions: {}, comments: [] };
  // Off = hidden from everyone, the golfer too, but kept saved (owner 2026-12-08); turning it back on brings them back.
  if (!access.allowed || access.setting === "off") return { ok: true, value: off };
  type CommentRow = { id: string; author: string; body: string; created_at: string; phase?: string | null; hole?: number | null };
  const commentRows = async (columns: string) => {
    const reply = await db().from("live_round_comments").select(columns).in("round_key", discussion.keys).eq("player", playerId).is("deleted_at", null).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(200);
    return { data: reply.data as unknown as CommentRow[] | null, error: reply.error };
  };
  // Each comment's moment (phase + hole, supabase/live_round_comment_moments.sql); before that file is run, without it.
  const withMoments = async () => {
    const reply = await commentRows("id, author, body, created_at, phase, hole");
    return isMissingColumn(reply.error) ? commentRows("id, author, body, created_at") : reply;
  };
  const [reactions, comments] = await Promise.all([
    db().from("live_round_reactions").select("target, reactor, emoji, created_at").in("round_key", discussion.keys).eq("player", playerId),
    withMoments(),
  ]);
  if (reactions.error || comments.error) {
    const result = failed(reactions.error ?? comments.error);
    return result.code === "not_installed" ? { ok: true, value: off } : result;
  }
  const rows = (comments.data ?? []).reverse();
  const people = await authors([...new Set(rows.map((r) => r.author))]);
  const list: LiveComment[] = rows.map((r) => {
    const who = people.get(r.author);
    const phase: CommentPhase | null = r.phase === "pre" || r.phase === "round" || r.phase === "post" ? r.phase : null;
    return { id: r.id, authorId: r.author, name: who?.name ?? "A golfer", username: who?.username ?? null, photoUrl: who?.photoUrl ?? null, body: r.body, at: r.created_at,
      mine: r.author === viewerId, canDelete: r.author === viewerId || playerId === viewerId, phase, hole: phase === "round" ? r.hole ?? null : null };
  });
  return { ok: true, value: { on: true, setting: access.setting, reactions: summarize(latestReactions(reactions.data ?? []), viewerId), comments: list } };
}

async function authors(ids: string[]) {
  if (!ids.length) return new Map<string, { name: string; username: string | null; photoUrl: string | null }>();
  // The same columns the live round reads (liveRoundsServer players()).
  const { data } = await db().from("profiles").select("id, display_name, username, avatar_path").in("id", ids);
  return new Map(((data ?? []) as { id: string; display_name?: string | null; username?: string | null; avatar_path?: string | null }[])
    .map((p) => [p.id, { name: p.display_name?.trim() || p.username || "A golfer", username: p.username ?? null, photoUrl: profilePhotoUrl(p.avatar_path ?? null) }]));
}

/**
 * Writes only go on the player's current (or just-finished) round, so nobody posts on a made-up round key.
 * The value is that live round as it stands right now (a comment's hole is stamped from it), or null for a saved round.
 */
async function checkWrite(viewerId: string, playerId: string, key: string): Promise<EngagementResult<LiveRound | null>> {
  const access = await engagementAccess(viewerId, playerId, key);
  if (!access.allowed || access.setting === "off") return refused("Reactions and comments are off for this round.");
  // The live round now, or one of their saved rounds (round posts: comments keep going after the round, owner 2026-12-07).
  const round = await loadPlayerLiveRound(playerId);
  if (round && roundKey(round) === key) return { ok: true, value: round };
  if (await savedRoundForKey(playerId, key).catch(() => null)) return { ok: true, value: null };
  return refused("This round isn't live anymore.");
}

/** One emoji per person per spot: a new pick replaces the old one; `emoji` null removes it. */
export async function react(viewerId: string, playerId: string, key: string, target: unknown, emoji: unknown): Promise<EngagementResult<null>> {
  if (!isReactionTarget(target) || (emoji !== null && !isReaction(emoji))) return refused("Pick one of the reactions.");
  const discussion = await discussionKeys(playerId, key);
  const ok = await checkWrite(viewerId, playerId, discussion.canonical);
  if (!ok.ok) return ok;
  const match = { player: playerId, target, reactor: viewerId };
  if (emoji !== null) {
    const { error } = await db().from("live_round_reactions").upsert({ ...match, round_key: discussion.canonical, emoji: emoji as Reaction, created_at: new Date().toISOString() }, { onConflict: "round_key,player,target,reactor" });
    if (error) return failed(error);
  }
  const removeKeys = emoji === null ? discussion.keys : discussion.keys.filter(k => k !== discussion.canonical);
  if (removeKeys.length) {
    const { error } = await db().from("live_round_reactions").delete().match(match).in("round_key", removeKeys);
    if (error) return failed(error);
  }
  return { ok: true, value: null };
}

export async function comment(viewerId: string, playerId: string, key: string, body: unknown): Promise<EngagementResult<null>> {
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) return refused("Write something first.");
  if (text.length > COMMENT_MAX) return refused(`Comments are ${COMMENT_MAX} characters or less.`);
  const words = blockedWordsProblem(text);
  if (words) return refused(words);
  const banned = await postingBanProblem(viewerId);
  if (banned) return refused(banned);
  const discussion = await discussionKeys(playerId, key);
  const ok = await checkWrite(viewerId, playerId, discussion.canonical);
  if (!ok.ok) return ok;
  // The server stamps the moment (owner 2026-12-20): the hole being played right now, or post-round. It never changes later.
  const moment = commentMoment(ok.value);
  const row = { round_key: discussion.canonical, player: playerId, author: viewerId, body: text };
  let { error } = await db().from("live_round_comments").insert({ ...row, phase: moment.phase, hole: moment.hole });
  // supabase/live_round_comment_moments.sql not run yet: save the comment without its moment.
  if (isMissingColumn(error)) ({ error } = await db().from("live_round_comments").insert(row));
  return error ? failed(error) : { ok: true, value: null };
}

/** The golfer can delete any comment on their round; everyone can delete their own. */
export async function deleteComment(viewerId: string, playerId: string, id: unknown): Promise<EngagementResult<null>> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return refused("That comment wasn't found.");
  const { data, error } = await db().from("live_round_comments").select("author, player").eq("id", id).maybeSingle();
  if (error) return failed(error);
  const row = data as { author: string; player: string } | null;
  if (!row || row.player !== playerId || (row.author !== viewerId && row.player !== viewerId)) return refused("You can't delete that comment.");
  const done = await db().from("live_round_comments").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  return done.error ? failed(done.error) : { ok: true, value: null };
}

/** Report a comment (like Messages): saved for review; anyone who can see it may report it once. */
export async function reportComment(viewerId: string, playerId: string, id: unknown): Promise<EngagementResult<null>> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return refused("That comment wasn't found.");
  const found = await db().from("live_round_comments").select("round_key").eq("id", id).eq("player", playerId).maybeSingle();
  const key = (found.data as { round_key?: string } | null)?.round_key;
  if (!key) return refused("That comment wasn't found.");
  const discussion = await discussionKeys(playerId, key);
  const access = await engagementAccess(viewerId, playerId, discussion.canonical);
  if (!access.allowed) return refused("You can't see that comment.");
  const { error } = await db().from("live_round_comment_reports").upsert({ comment_id: id, reporter: viewerId }, { onConflict: "comment_id,reporter" });
  if (error) return failed(error);
  // Email the team (owner 2026-12-21; Apple: act on reports within 24 hours).
  const said = await db().from("live_round_comments").select("body").eq("id", id).maybeSingle();
  await alertNewReport("comment", (said.data as { body?: string } | null)?.body ?? "");
  return { ok: true, value: null };
}

/**
 * My own round's switches (project_specs.md "Round settings gear on my own LIVE round", owner 2026-12-08): only the
 * golfer, only on their round today or one of their saved rounds. A saved round uses its saved page's switches.
 */
async function myRound(viewerId: string, playerId: string, key: string) {
  if (viewerId !== playerId) return null;
  const saved = await savedRoundForKey(playerId, key).catch(() => null);
  if (saved) return { saved, live: await liveSettingsRow(playerId, await postKeyFor(saved)) };
  const round = await loadPlayerLiveRound(playerId).catch(() => null);
  if (!round || roundKey(round) !== key) return null;
  return { saved: null, live: await liveSettingsRow(playerId, key) };
}
export async function myRoundSettings(viewerId: string, playerId: string, key: string): Promise<EngagementResult<RoundSettings>> {
  const found = await myRound(viewerId, playerId, key);
  if (!found) return refused("Only you can change your round.");
  const defaultOn = found.saved || found.live ? true : await liveSwitchOn(playerId, key);
  if (found.saved) return { ok: true, value: { private: !!found.saved.round_private || !!found.live?.round_private, engagementOn: !found.saved.engagement_off && !found.live?.engagement_off } };
  // A live round: the Struggling alerts switch too (round alerts, 2026-12-24).
  return { ok: true, value: { ...effectiveRoundSettings(null, found.live, defaultOn), strugglingOn: await strugglingOn(playerId, key) } };
}
export async function setMyRoundSettings(viewerId: string, playerId: string, key: string, change: RoundSettingsChange): Promise<EngagementResult<RoundSettings>> {
  const found = await myRound(viewerId, playerId, key);
  if (!found) return refused("Only you can change your round.");
  if (found.saved) {
    const result = await setRoundPost(viewerId, found.saved.id, change);
    if (result !== "ok") return result === "refused" ? refused("Only you can change your round.") : { ok: false, code: result };
    return myRoundSettings(viewerId, playerId, key);
  }
  const current = effectiveRoundSettings(null, found.live, found.live ? true : await liveSwitchOn(playerId, key));
  const row = settingsRow(current, change);
  const saved = change.struggling === undefined ? await saveLiveSettings(playerId, key, row) : await saveStruggling(playerId, key, row, change.struggling);
  if (saved !== "ok") return { ok: false, code: saved };
  if (change.deleteAll && change.engagement === false && !(await deleteAllEngagement(playerId, key))) return { ok: false, code: "failed" };
  return { ok: true, value: { private: row.round_private, engagementOn: !row.engagement_off, strugglingOn: change.struggling ?? await strugglingOn(playerId, key) } };
}

/** Settings: the golfer's own setting and the choices their profile allows. */
export async function myEngagementSetting(me: string): Promise<{ setting: EngagementSetting; choices: EngagementSetting[] } | null> {
  const found = await settingOf(me);
  return found ? { setting: found.setting, choices: settingChoices(found.visibility) } : null;
}
export async function setMyEngagementSetting(me: string, value: unknown): Promise<EngagementResult<EngagementSetting>> {
  const found = await settingOf(me);
  if (!found || !isEngagementSetting(value) || !settingChoices(found.visibility).includes(value)) return refused(found?.visibility === "private" ? "Choose Friends only or Off." : "Choose Everyone, Friends only or Off.");
  const { error } = await db().from("profiles").update({ live_engagement: value }).eq("id", me);
  return error ? failed(error) : { ok: true, value };
}

/**
 * The 5-minute timer: each golfer's bundled summary (summaryDue). Looks at rounds with activity in the last 12 hours;
 * the golfer's own reactions / comments don't count. Claimed in live_round_engagement_pushes before sending.
 */
/** trip:<trip>:<n> whose groups haven't started yet (a round followed ahead of time). Anything else: false. */
async function tripRoundNotStarted(key: string): Promise<boolean> {
  const m = /^trip:([0-9a-f-]{36}):(\d+)$/i.exec(key);
  if (!m) return false;
  const round = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", m[1]).eq("round_number", Number(m[2])).maybeSingle();
  const id = (round.data as { id?: string } | null)?.id;
  if (round.error || !id) return false;
  const started = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", id).not("started_at", "is", null).limit(1);
  return !started.error && !started.data?.length;
}

export async function sendEngagementSummaries(send: (to: string, kind: "engagementSummary" | "engagementFinal" | "engagementLater", activity: string) => Promise<number>, now = new Date()): Promise<number> {
  // 36 h: the "later" update (once a day after the round) needs a day of activity (Part 3, 2026-12-24).
  const since = new Date(now.getTime() - 36 * 3_600_000).toISOString();
  type Kind = "comment" | "reaction" | "follow" | "like" | "send";
  type Activity = { key: string; player: string; at: number; kind: Kind };
  // One source: rows by someone other than the golfer. A table that isn't there yet (its SQL not run) counts as none.
  const read = async (table: string, who: string, kind: Kind, liveCommentsOnly = false): Promise<Activity[] | null> => {
    const base = db().from(table).select(`round_key, player, ${who}, created_at`).gte("created_at", since);
    // Newest first, so a busy day cuts off the oldest rows, not random ones.
    const { data, error } = await (liveCommentsOnly ? base.is("deleted_at", null) : base).order("created_at", { ascending: false }).limit(5000);
    if (error) return MISSING.has(error.code ?? "") ? [] : null;
    return ((data ?? []) as unknown as Record<string, string>[]).filter((r) => r[who] !== r.player).map((r) => ({ key: r.round_key, player: r.player, at: Date.parse(r.created_at), kind }));
  };
  const sources = await Promise.all([
    read("live_round_reactions", "reactor", "reaction"),
    read("live_round_comments", "author", "comment", true),
    read("round_follows", "follower", "follow"),
    read("round_likes", "liker", "like"),
    read("round_sends", "sender", "send"),
  ]);
  if (sources[0] === null || sources[1] === null) return 0;
  const all = sources.flatMap((list) => list ?? []);
  const rounds = new Map<string, Activity[]>();
  for (const a of all) rounds.set(`${a.player}|${a.key}`, [...(rounds.get(`${a.player}|${a.key}`) ?? []), a]);
  const count = (list: Activity[], kind: Kind) => list.filter((a) => a.kind === kind).length;
  // Every round's past updates in one read (docs/architecture/scaling.md), not one read per round.
  const golfers = [...new Set(all.map((a) => a.player))];
  const pushRows = golfers.length ? await db().from("live_round_engagement_pushes").select("round_key, player, kind, sent_at").in("player", golfers).limit(5000) : { data: [], error: null };
  if (pushRows.error) return 0;
  const history = new Map<string, { kind: string; sent_at: string }[]>();
  for (const r of (pushRows.data ?? []) as { round_key: string; player: string; kind: string; sent_at: string }[]) history.set(`${r.player}|${r.round_key}`, [...(history.get(`${r.player}|${r.round_key}`) ?? []), r]);
  // The "later" wording waits for the owner: until then nothing is claimed for it, so no day's activity is used up silently.
  const laterOn = catalogEntry("engagementLater").approved;
  let sent = 0;
  for (const [id, list] of rounds) {
    const [player, key] = id.split("|");
    // All of this golfer's past updates (at most a few per round), so an old wrap-up is never sent twice.
    const rows = history.get(id) ?? [];
    const lastSentAt = rows.length ? Math.max(...rows.map((r) => Date.parse(r.sent_at))) : null;
    const fresh = list.filter((a) => lastSentAt === null || a.at > lastSentAt);
    if (!fresh.length) continue;
    const finalSent = rows.some((r) => r.kind === "final");
    // After the wrap-up only a "later" can be due: skip the round lookups until it could be (approved + 24 h).
    if (finalSent && (!laterOn || lastSentAt === null || now.getTime() - lastSentAt < SUMMARY_LATER_GAP_MS)) continue;
    const live = await loadPlayerLiveRound(player, now).catch(() => null);
    const current = !!live && roundKey(live) === key;
    const finished = !current || live!.status === "final";
    // Followed before a trip round starts: no group has started that round yet → wait.
    const upcoming = !current && await tripRoundNotStarted(key);
    const due = summaryDue({ finished, now: now.getTime(), newComments: count(fresh, "comment"), newReactions: count(fresh, "reaction"),
      newFollows: count(fresh, "follow"), newLikes: count(fresh, "like"), newSends: count(fresh, "send"), upcoming,
      lastActivityAt: Math.max(...fresh.map((a) => a.at)), sentDuring: rows.filter((r) => r.kind === "during").length, lastSentAt, finalSent });
    if (!due) continue;
    // The final wrap-up covers the whole round; the others cover what's new.
    const counted = due === "final" ? list : fresh;
    const claim = await db().from("live_round_engagement_pushes").insert({ round_key: key, player, kind: due, sent_at: now.toISOString() });
    if (claim.error) continue;
    const line = activityLineAll({ follows: count(counted, "follow"), likes: count(counted, "like"), comments: count(counted, "comment"), reactions: count(counted, "reaction"), sends: count(counted, "send") });
    sent += await send(player, due === "final" ? "engagementFinal" : due === "later" ? "engagementLater" : "engagementSummary", line);
  }
  return sent;
}
