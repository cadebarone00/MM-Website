import { buildLiveRound, liveCard, sortCards, type LiveRoundKind } from "@/lib/platform/liveRounds";
import { eventExtraAllowed, stripEventExtra } from "@/lib/platform/liveRoundWatch";
import { localDate, type LiveRoundDay } from "@/lib/platform/liveRoundDay";
import { sampleLiveLeague, sampleLiveTournament, sampleLiveTrip } from "@/lib/dev/sampleLive";
import { sampleProfileRounds } from "@/lib/dev/sampleProfileRounds";
import { canEngage, isReaction, isReactionTarget, summarize, type Engagement, type EngagementSetting } from "@/lib/platform/liveRoundEngagement";
import { commentMoment, type CommentPhase } from "@/lib/platform/roundCommentMoments";
import type { ProfileModel } from "./profileTypes.ts";
import { sample, type Mode } from "./liveRoundSamples.ts";
import { actionAllowed, parseSocialAction, type RoundSocial, type SocialPerson } from "@/lib/platform/roundSocial";

/**
 * Live round simulator (project_specs.md "Live round sheet", owner 2026-12-07): a pretend server INSIDE the app so the
 * REAL Friends → Playing tab and the REAL profile page show made-up friends who are playing. While the simulator is open
 * it answers only: the Playing list, those friends' live rounds, their profiles, and the made-up event behind a Trip /
 * Tourney / League round (the Balata Live samples), following the real access rule (member or Public event). Every
 * other call still goes to the real server. Nothing is saved.
 */
type Reply = { status: number; text: string };
export type SimSheetState = "live" | "refresh" | "notLive" | "cantView";
export type SimAccess = "member" | "public" | "link" | "private";
/** Reactions + comments (owner 2026-12-07): the golfer's setting and who I'm watching as. */
export type SimViewer = "friend" | "stranger" | "golfer";
/** The golfer's day (spec 2026-12-07 live final day status): one round, between two rounds, playing the 2nd, done. */
export type SimDay = "one" | "between" | "second" | "done";
/** The comments on the made-up round (owner 2026-12-20 round graph): tagged with their holes, old ones with no tag, none, or with pre-round ones too. */
export type SimCommentsMix = "tagged" | "old" | "none" | "pre";
export type LiveSim = { kind: LiveRoundKind; mode: Mode; state: SimSheetState; friends: 0 | 2; access: SimAccess; engage?: EngagementSetting; viewer?: SimViewer; day?: SimDay; commentsMix?: SimCommentsMix;
  /** true = My Friends list is the made-up golfers (so LIVE / FINAL order shows); off = my real friends. */ fakeFriends?: boolean;
  /** Round sheet top bar (owner 2026-12-23): Like + Follow Round as the sim sets them; "off" = not switched on yet (503). */
  social?: SimSocial | "off" };
export type SimSocial = Omit<RoundSocial, "mine" | "privateRound">;
let social: SimSocial | "off" = "off";
/** Who the made-up round was sent to (the paper plane): each person counts once. */
let sentTo = new Set<string>();
/** A made-up friend who can't see the round, so the "couldn't see" toast shows (owner rule: every state gets a sim). */
export const SIM_CANT_SEE = "00000000-0000-4000-8000-00000000dead";
const SIM_ME = "00000000-0000-4000-8000-0000000000ee";
type SimComment = { id: string; author: string; name: string; body: string; at: string; phase: CommentPhase | null; hole: number | null };
let reactions: { target: string; reactor: string; emoji: string }[] = [];
let comments: SimComment[] = [];
/** Round posts (owner 2026-12-07): the owner's switches per saved round, in memory. */
let posts = new Map<string, { private: boolean; engagementOn: boolean }>();
/** Sample activity so the box and the spots aren't empty (kept in memory until the simulator closes). */
function seedEngagement() {
  posts = new Map();
  const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
  reactions = [["card", "a", "🔥"], ["card", "b", "🔥"], ["card", "c", "👏"], ["card", "d", "🤩"], ["stat:par4", "a", "👏"], ["stat:par4", "b", "🔥"], ["stat:putts", "c", "😰"], ["stat:scoring", "d", "😬"]]
    .map(([target, reactor, emoji]) => ({ target, reactor, emoji }));
  const mix = sim?.commentsMix ?? "tagged";
  let n = 0;
  const say = (author: string, name: string, body: string, minutes: number, phase: CommentPhase | null, hole: number | null): SimComment =>
    ({ id: `00000000-0000-4000-8000-00000000c${String(++n).padStart(3, "0")}`, author, name, body, at: ago(minutes), phase, hole });
  if (mix === "none") { comments = []; return; }
  if (mix === "old") {
    comments = [say("a", "Jake Hill", "Birdie on 3?? Who are you", 42, null, null), say("b", "Cam Latto", "Keep it in the short grass on 12 🙏", 9, null, null)];
    return;
  }
  // Spread over the holes the made-up round has played (plus the one being played), each stamped like the server would.
  const round = roundFor(SIM_PLAYER.id);
  const holes = round?.holes ?? [];
  const last = holes.reduce((far, h, i) => (h.strokes !== null ? i : far), -1);
  const playing = Math.min(holes.length - 1, last + 1);
  const spread: [number, string, string, string][] = [
    [0, "b", "Cam Latto", "Let's go Cade"], [2, "c", "Alex Moore", "Fairway finder"], [3, "a", "Jake Hill", "Birdie on 3?? Who are you"],
    [3, "d", "Ben Ortiz", "He's heating up"], [6, "b", "Cam Latto", "Stuffed it"], [8, "c", "Alex Moore", "Red numbers at the turn?"],
    [11, "b", "Cam Latto", "Keep it in the short grass on 12 🙏"], [14, "a", "Jake Hill", "Don't look at the leaderboard"], [17, "d", "Ben Ortiz", "Bring it home"],
  ];
  const during = spread.filter(([index]) => index <= playing);
  comments = [
    ...(mix === "pre" ? [say("b", "Cam Latto", "Big day. Go low", 300, "pre", null), say("a", "Jake Hill", "Loser buys lunch", 240, "pre", null)] : []),
    ...during.map(([index, author, name, text], i) => say(author, name, text, 200 - i * 20, "round", holes[index].hole)),
    ...(round?.status === "final" ? [say("c", "Alex Moore", "What a round", 5, "post", null)] : []),
  ];
}
const SIM_EVENT_ID = "00000000-0000-4000-8000-0000000e7e47";

export const SIM_PLAYER = { id: "00000000-0000-4000-8000-00000000c0de", name: "Cade Barone", username: "simcade" };
const SIM_FRIEND = { id: "00000000-0000-4000-8000-00000000ca11", name: "Cam Latto", username: "simcam" };

let sim: LiveSim | null = null;
let watchCalls = 0;

export function startMockLiveRounds(options: LiveSim): void {
  // Fresh sample comments when the simulator opens, when its Comments pick changes, and when the round goes live ↔ final.
  const fresh = !sim || sim.commentsMix !== options.commentsMix || (sim.mode === "final") !== (options.mode === "final");
  sim = { ...options }; watchCalls = 0;
  const nextSocial: SimSocial | "off" = options.social === undefined ? { phase: options.mode === "final" ? "after" : "live", signedIn: true, likes: 12, liked: false, follows: 8, following: false, sends: 0 } : options.social === "off" ? "off" : { ...options.social };
  // A new starting count from the sim's controls resets who it was sent to.
  if (nextSocial === "off" || social === "off" || nextSocial.sends !== social.sends) sentTo = new Set();
  social = nextSocial;
  if (fresh) seedEngagement();
}
export function stopMockLiveRounds(): void { sim = null; }

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });

function roundFor(id: string) {
  if (!sim) return null;
  const who = id === SIM_FRIEND.id ? SIM_FRIEND : SIM_PLAYER;
  const kind = who === SIM_FRIEND ? "trip" : sim.kind, day = who === SIM_FRIEND ? "one" : sim.day ?? "one";
  // Between rounds / done for the day = a finished round; playing the 2nd = mid-round.
  const picked = who === SIM_FRIEND ? "teeing" : sim.mode;
  const mode = day === "between" || day === "done" ? "final" : day === "second" && picked === "final" ? "mid" : picked;
  const built = buildLiveRound(sample(kind, mode, who.name, who.id, who.username));
  const round = { ...built, finishedAt: built.finishedAt ? new Date().toISOString() : null, day: simDay(kind, day, built.status) };
  return mode === "hidden" || (round.event && !eventAllowed()) ? stripEventExtra(round, false) : round;
}

/** The made-up day: rounds 3 and 4 today for a Trip / Tourney; Play and League are one round (live → final). */
function simDay(kind: LiveRoundKind, day: SimDay, status: "live" | "final"): LiveRoundDay {
  const date = localDate(new Date());
  if (kind === "play" || kind === "league" || day === "one") return { state: status === "final" ? "final" : "live", date, rounds: [] };
  if (day === "between") return { state: "between", date, rounds: [{ number: 3, status: "final" }, { number: 4, status: "upcoming" }] };
  if (day === "second") return { state: "live", date, rounds: [{ number: 3, status: "final" }, { number: 4, status: "live" }] };
  return { state: "final", date, rounds: [{ number: 3, status: "final" }, { number: 4, status: "final" }] };
}

/** The same rule as the server (lib/platform/liveRoundWatch.ts eventExtraAllowed): a member, or a Public event. */
const eventAllowed = () => !!sim && eventExtraAllowed({ liveVisibility: sim.access === "member" ? "private" : sim.access, member: sim.access === "member" });

function profileFor(who: typeof SIM_PLAYER): ProfileModel {
  return {
    isOwner: false, access: "public",
    identity: { displayName: who.name, username: who.username, avatarSrc: null, bio: "Dallas. Weekend hacker,\nweekday range rat.", canEditBio: false, links: [] },
    // Made-up saved rounds, so a Play round's sheet has an Overall to compare Today with (owner 2026-12-07).
    rounds: { status: "ok", value: sampleProfileRounds(23, 8) }, trips: { status: "ok", value: { current: [], past: [] } }, tournaments: { status: "ok", value: [] }, teamHistory: [],
    modernStats: { handicapIndex: 8.4, roundsPlayed: 23 },
  };
}

/** The pretend server's answer for this call, or null when it isn't one the simulator answers (or none is open). */
export function mockLiveRoundReply(path: string, method: string): Reply | null {
  if (!sim || method !== "GET") return null;
  const [route, query = ""] = path.split("?");

  if (route === "/api/app/live-rounds/friends") {
    const cards = sim.friends === 0 ? [] : sortCards([SIM_PLAYER.id, SIM_FRIEND.id].map((id) => liveCard(roundFor(id)!)));
    return json(200, { ok: true, data: { status: "ok", cards } });
  }

  // After the day (owner 2026-12-08): the finished round's saved round, from the made-up rounds library.
  const savedFor = /^\/api\/app\/live-rounds\/([^/]+)\/saved$/.exec(route);
  if (savedFor && (savedFor[1] === SIM_PLAYER.id || savedFor[1] === SIM_FRIEND.id)) {
    const who = savedFor[1] === SIM_PLAYER.id ? SIM_PLAYER : SIM_FRIEND;
    if (sim.state === "cantView") return json(200, { ok: true, data: { status: "private" } });
    return json(200, { ok: true, data: { status: "saved", round: sampleProfileRounds(1, 8)[0], owner: { profileId: who.id, name: who.name, username: who.username, photoUrl: null } } });
  }
  const watch = /^\/api\/app\/live-rounds\/([^/]+)$/.exec(route);
  if (watch && (watch[1] === SIM_PLAYER.id || watch[1] === SIM_FRIEND.id)) {
    if (sim.state === "cantView") return json(403, { ok: false, error: "You can't view this round." });
    if (sim.state === "notLive") return json(200, { ok: true, data: { status: "not-live" } });
    // "Can't refresh": the first look works, every refresh after it fails (the last scores stay with a note).
    if (sim.state === "refresh" && watchCalls++ > 0) return json(500, { ok: false, error: "Couldn't refresh." });
    const round = roundFor(watch[1])!;
    const open = round.kind !== "play" && round.event && eventAllowed() && sim.mode !== "hidden" ? { kind: round.kind, id: SIM_EVENT_ID } : null;
    return json(200, { ok: true, data: { status: "live", round, open } });
  }

  const event = /^\/api\/app\/live-events\/(trip|tourney|league)\/([^/]+)$/.exec(route);
  if (event && event[2] === SIM_EVENT_ID) {
    if (!eventAllowed()) return json(403, { ok: false, error: "This event is private." });
    const view = event[1] === "trip" ? sampleLiveTrip() : event[1] === "tourney" ? sampleLiveTournament() : sampleLiveLeague();
    return json(200, { ok: true, data: view });
  }

  const socialFor = /^\/api\/app\/live-rounds\/([^/]+)\/social$/.exec(route);
  if (socialFor && (socialFor[1] === SIM_PLAYER.id || socialFor[1] === SIM_FRIEND.id)) {
    if (social === "off") return json(503, { ok: false, code: "not_installed", error: "Likes and follows aren't switched on yet." });
    if (!social.signedIn) return json(401, { ok: false, code: "signed_out", error: "Create an account to follow." });
    const list = new URLSearchParams(query).get("list");
    if (list === "likes" || list === "follows") return json(200, { ok: true, data: simPeople(list === "likes" ? social.likes : social.follows, list === "likes" ? social.liked : social.following) });
    return json(200, { ok: true, data: simSocialState() });
  }

  const engage = /^\/api\/app\/live-rounds\/([^/]+)\/engagement$/.exec(route);
  if (engage && (engage[1] === SIM_PLAYER.id || engage[1] === SIM_FRIEND.id)) return json(200, { ok: true, data: simEngagement(new URLSearchParams(query).get("key") ?? undefined) });

  // A saved round's page (round posts): the pretend profile's sample rounds.
  const post = /^\/api\/app\/rounds\/([^/]+)\/post$/.exec(route);
  if (post && sim.state !== "notLive") {
    const saved = posts.get(post[1]) ?? { private: false, engagementOn: true };
    const golfer = (sim.viewer ?? "friend") === "golfer";
    if (saved.private && !golfer) return json(404, { ok: false, error: "This round isn't available." });
    return json(200, { ok: true, data: { roundId: post[1], ownerId: SIM_PLAYER.id, key: `saved:${post[1]}`, isOwner: golfer, ...saved } });
  }

  // Send in Messages (owner 2026-12-24): three made-up recent chats for the picker, only with the made-up friends on.
  if (route === "/api/app/messages" && sim.fakeFriends && new URLSearchParams(query).get("box") === "inbox") {
    const chat = (id: string, name: string, username: string, mins: number) => ({ other: { id, name, username, photoUrl: null }, box: "inbox",
      lastText: "See you on the first tee", lastAt: new Date(Date.now() - mins * 60_000).toISOString(), lastFromMe: false, unread: false });
    return json(200, { ok: true, data: { threads: [chat(SIM_FRIEND.id, SIM_FRIEND.name, SIM_FRIEND.username, 5),
      chat("00000000-0000-4000-8000-00000000a002", "Ben Ortiz", "simben", 60), chat("00000000-0000-4000-8000-00000000a004", "Jess Hale", "simjess", 600)],
      counts: { unread: 0, requests: 0 }, signalChannel: null } });
  }

  if (route === "/api/app/profile") {
    const params = new URLSearchParams(query);
    // My Friends list (spec 2026-12-07 live final day status): the two made-up golfers + a few who aren't playing, A–Z,
    // so the REAL list shows who floats to the top with LIVE / FINAL.
    if (params.get("view") === "friends" && sim.fakeFriends) {
      const person = (id: string, name: string, username: string) => ({ id, name, username, photoUrl: null, tripMate: false });
      const list = [person(SIM_PLAYER.id, SIM_PLAYER.name, SIM_PLAYER.username), person(SIM_FRIEND.id, SIM_FRIEND.name, SIM_FRIEND.username),
        person("00000000-0000-4000-8000-00000000a001", "Alex Moore", "simalex"), person("00000000-0000-4000-8000-00000000a002", "Ben Ortiz", "simben"),
        person("00000000-0000-4000-8000-00000000a003", "Drew Park", "simdrew"),
        // Can't see the round (Send in Messages sim, owner 2026-12-24): picking them shows "1 couldn't see this round".
        person(SIM_CANT_SEE, "Pat Lane", "simpat")].sort((a, b) => a.name.localeCompare(b.name));
      return json(200, { ok: true, data: { status: "ok", friends: list } });
    }
    const who = [SIM_PLAYER, SIM_FRIEND].find((p) => p.username === params.get("username"));
    if (params.get("view") !== "user" || !who) return null;
    return json(200, { ok: true, data: { status: "ok", profile: profileFor(who), friends: 42, friendship: { profileId: who.id, relation: "friends", tripMate: false }, liveNow: sim.state !== "notLive",
      ...(sim.state !== "notLive" ? { liveDay: (({ status, finishedAt, day }) => ({ status, finishedAt, day }))(roundFor(who.id)!) } : {}) } });
  }
  return null;
}

/** What the pretend viewer sees: the real rule (canEngage) on the simulator's setting and viewer. */
function simEngagement(key?: string): Engagement {
  const saved = key?.startsWith("saved:") ? posts.get(key.slice(6)) : undefined;
  const setting = saved && !saved.engagementOn ? "off" : sim?.engage ?? "everyone";
  const viewer = sim?.viewer ?? "friend";
  const me = viewer === "golfer" ? SIM_PLAYER.id : SIM_ME;
  const allowed = canEngage({ viewerId: me, playerId: SIM_PLAYER.id, visibility: "public", friends: viewer === "friend", blocked: false }, setting);
  if (!allowed) return { on: false, setting, reactions: {}, comments: [] };
  return { on: setting !== "off" || viewer === "golfer", setting, reactions: summarize(reactions, me),
    comments: comments.map((c) => ({ id: c.id, authorId: c.author, name: c.name, username: null, photoUrl: null, body: c.body, at: c.at, mine: c.author === me, canDelete: c.author === me || viewer === "golfer", phase: c.phase, hole: c.hole })) };
}

/** Writes from the simulator (react / comment / delete / report), kept in memory. Null = not one of ours. */
export function mockLiveRoundWrite(path: string, method: string, body: unknown): Reply | null {
  if (!sim) return null;
  const post = /^\/api\/app\/rounds\/([^/]+)\/post$/.exec(path.split("?")[0]);
  if (post && method === "PATCH") {
    if ((sim.viewer ?? "friend") !== "golfer") return json(403, { ok: false, error: "Only you can change your round." });
    const change = (body ?? {}) as { private?: unknown; engagement?: unknown };
    const saved = posts.get(post[1]) ?? { private: false, engagementOn: true };
    posts.set(post[1], { private: typeof change.private === "boolean" ? change.private : saved.private, engagementOn: typeof change.engagement === "boolean" ? change.engagement : saved.engagementOn });
    return json(200, { ok: true, data: null });
  }
  if (method !== "POST") return null;
  const socialFor = /^\/api\/app\/live-rounds\/([^/]+)\/social$/.exec(path.split("?")[0]);
  if (socialFor && (socialFor[1] === SIM_PLAYER.id || socialFor[1] === SIM_FRIEND.id)) {
    if (social === "off") return json(503, { ok: false, code: "not_installed", error: "Likes and follows aren't switched on yet." });
    if ((body as { action?: unknown } | null)?.action === "send") {
      if (!social.signedIn) return json(401, { ok: false, code: "signed_out", error: "Create an account to send." });
      const to = (body as { to?: unknown }).to;
      if (!Array.isArray(to) || !to.length) return json(400, { ok: false, error: "Bad request." });
      let sent = 0; let leftOut = 0;
      for (const id of to as string[]) {
        if (id === SIM_CANT_SEE) { leftOut++; continue; }
        sent++;
        if (!sentTo.has(id)) { sentTo.add(id); social = { ...social, sends: social.sends + 1 }; }
      }
      return json(200, { ok: true, data: { sent, leftOut, social: simSocialState() } });
    }
    const action = parseSocialAction((body as { action?: unknown } | null)?.action);
    if (!action) return json(400, { ok: false, error: "Bad request." });
    if (!social.signedIn) return json(401, { ok: false, code: "signed_out", error: action.endsWith("like") ? "Create an account to like." : "Create an account to follow." });
    const state = simSocialState();
    if (!actionAllowed(action, state)) return json(403, { ok: false, code: "refused", error: action === "follow" ? "This round is over. Following has ended." : "That's your own round." });
    if (action === "like" && !social.liked) social = { ...social, liked: true, likes: social.likes + 1 };
    if (action === "unlike" && social.liked) social = { ...social, liked: false, likes: social.likes - 1 };
    if (action === "follow" && !social.following) social = { ...social, following: true, follows: social.follows + 1 };
    if (action === "unfollow" && social.following) social = { ...social, following: false, follows: social.follows - 1 };
    return json(200, { ok: true, data: simSocialState() });
  }
  const engage = /^\/api\/app\/live-rounds\/([^/]+)\/engagement$/.exec(path.split("?")[0]);
  if (!engage || (engage[1] !== SIM_PLAYER.id && engage[1] !== SIM_FRIEND.id)) return null;
  const view = simEngagement();
  if (!view.on) return json(403, { ok: false, error: "Reactions and comments are off for this round." });
  const me = (sim.viewer ?? "friend") === "golfer" ? SIM_PLAYER.id : SIM_ME;
  const input = (body ?? {}) as { action?: string; target?: unknown; emoji?: unknown; body?: unknown; id?: unknown };
  if (input.action === "react" && isReactionTarget(input.target) && (input.emoji === null || isReaction(input.emoji))) {
    reactions = reactions.filter((r) => !(r.target === input.target && r.reactor === me));
    if (input.emoji) reactions.push({ target: input.target, reactor: me, emoji: input.emoji });
    return json(200, { ok: true, data: null });
  }
  if (input.action === "comment" && typeof input.body === "string" && input.body.trim()) {
    comments.push({ id: `00000000-0000-4000-8000-${String(Date.now()).slice(-12)}`, author: me, name: me === SIM_PLAYER.id ? SIM_PLAYER.name : "You", body: input.body.trim().slice(0, 280), at: new Date().toISOString(), ...commentMoment(roundFor(SIM_PLAYER.id)) });
    return json(200, { ok: true, data: null });
  }
  if (input.action === "delete") { comments = comments.filter((c) => c.id !== input.id); return json(200, { ok: true, data: null }); }
  if (input.action === "report") return json(200, { ok: true, data: null });
  return json(400, { ok: false, error: "Bad request." });
}

/** The made-up round's Like / Follow state for whoever the sim says I am. */
function simSocialState(): RoundSocial {
  const s = social === "off" ? { phase: "live" as const, signedIn: true, likes: 0, liked: false, follows: 0, following: false, sends: 0 } : social;
  const mine = (sim?.viewer ?? "friend") === "golfer";
  return { ...s, mine, liked: mine ? false : s.liked, following: mine ? false : s.following, privateRound: false };
}
const SIM_NAMES = ["Cam Latto", "Jack Reed", "Luke Hart", "Sam Cole", "Owen Pike", "Max Dunn", "Ben Ivey", "Eli Shaw"];
/** N made-up people for the Liked by / Followers list; me first when I'm in it. */
function simPeople(count: number, meIn: boolean): SocialPerson[] {
  const shown = Math.min(count, 40);
  const out: SocialPerson[] = Array.from({ length: shown }, (_, i) => ({ profileId: `00000000-0000-4000-8000-${String(900000000000 + i)}`, name: SIM_NAMES[i % SIM_NAMES.length], username: null, photoUrl: null }));
  if (meIn && shown > 0) out[0] = { profileId: SIM_ME, name: "You", username: null, photoUrl: null };
  return out;
}
