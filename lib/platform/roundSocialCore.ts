import { canWatch, type WatchFacts } from "./liveRoundWatch.ts";
import { actionAllowed, phaseFor, type RoundSocial, type SocialAction, type SocialList, type SocialPerson } from "./roundSocial.ts";
import type { DmRoundCard } from "./roundSend.ts";

/** Counted tables: likes, follows, and sends (who a round was sent to in Messages, supabase/send_round_in_app.sql). */
export type SocialCountTable = SocialList | "sends";

/**
 * Round sheet Like + Follow Round (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md), the rules
 * with the database passed in (roundSocialServer.ts wires Supabase; the tests pass an in-memory one).
 * - Every read and write uses the canonical round key, so a saved round and its live key share one set.
 * - Others need the live round watch rules (Public / friends, not blocked) and a round that isn't Private.
 * - Only the golfer's current round or one of their saved rounds: no made-up keys.
 * - Likes / follows don't depend on the Comments & reactions switch (they're separate from emoji reactions).
 */
export class NotInstalled extends Error {}

/** One golfer's round's likes or follows, newest first. Throws NotInstalled before supabase/round_follows_likes.sql. */
export interface SocialStore {
  list(table: SocialList, key: string, player: string): Promise<{ person: string; createdAt: string }[]>;
  add(table: SocialCountTable, key: string, player: string, person: string): Promise<void>;
  remove(table: SocialList, key: string, player: string, person: string): Promise<void>;
  /** How many, leaving out these people (blocked either way with the golfer). A count query, not a list. */
  count(table: SocialCountTable, key: string, player: string, exclude: string[]): Promise<number>;
  has(table: SocialList, key: string, player: string, person: string): Promise<boolean>;
  people(ids: string[]): Promise<SocialPerson[]>;
}

export type RoundSocialDeps = {
  store: SocialStore;
  canWatchFacts: (viewerId: string, playerId: string) => Promise<WatchFacts | null>;
  loadPlayerLiveRound: (playerId: string) => Promise<{ kind: string; sourceId: string; status: "live" | "final" } | null>;
  canonicalRoundKey: (playerId: string, key: string) => Promise<string>;
  roundIsPrivate: (playerId: string, key: string) => Promise<boolean>;
  savedRoundExists: (playerId: string, key: string) => Promise<boolean>;
  /** A trip round on the schedule that this golfer is on (owner 2026-12-24: likes / follows from the day it's made). Optional: none = no early rounds. */
  scheduledTripRound?: (playerId: string, key: string) => Promise<boolean>;
  blockedWith: (playerId: string) => Promise<Set<string>>;
  /** The round as a Messages card right now (live round, else the saved one). */
  roundCard: (playerId: string, canonicalKey: string) => Promise<DmRoundCard | null>;
  /** Post the card in my chat with `to` (supabase/send_round_in_app.sql dm_post_round); "refused" = Messages said no (blocked, request, limits). */
  postRound: (sender: string, to: string, playerId: string, canonicalKey: string, card: DmRoundCard) => Promise<"ok" | "refused" | "failed">;
};

export type SocialResult<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "signed_out" | "failed"; message?: string };
const refused = (message: string): SocialResult<never> => ({ ok: false, code: "refused", message });
const LIST_MAX = 500;

export function createRoundSocial(deps: RoundSocialDeps) {
  /** Who's asking may see this round: its canonical key and phase, or why not. */
  async function access(viewerId: string | null, playerId: string, key: string): Promise<SocialResult<{ canonical: string; phase: "live" | "after"; mine: boolean; isPrivate: boolean; upcoming: boolean }>> {
    if (!viewerId) return { ok: false, code: "signed_out" };
    const mine = viewerId === playerId;
    const [canonical, live] = await Promise.all([deps.canonicalRoundKey(playerId, key), deps.loadPlayerLiveRound(playerId)]);
    const current = !!live && `${live.kind}:${live.sourceId}` === canonical;
    // The live round needs no saved-round lookup (checked every few seconds while the sheet is open). Not live and not
    // saved: a trip round still on the schedule counts too, and it's before the round, so Follow is open (phase "live").
    let upcoming = false;
    if (!current && !(await deps.savedRoundExists(playerId, key))) {
      upcoming = /^trip:/.test(canonical) && !!deps.scheduledTripRound && await deps.scheduledTripRound(playerId, canonical);
      if (!upcoming) return refused("This round isn't available.");
    }
    const [facts, isPrivate] = await Promise.all([mine ? null : deps.canWatchFacts(viewerId, playerId), deps.roundIsPrivate(playerId, canonical)]);
    if (!mine && (!facts || !canWatch(facts) || isPrivate)) return refused("This round is private.");
    return { ok: true, value: { canonical, phase: upcoming ? "live" : phaseFor(live, current), mine, isPrivate, upcoming } };
  }

  /** Counts leave out people blocked either way with the golfer (they never show or count). One blocks read per request. */
  async function state(viewerId: string, playerId: string, a: { canonical: string; phase: "live" | "after"; mine: boolean; isPrivate: boolean; upcoming: boolean }): Promise<RoundSocial> {
    const blocked = [...await deps.blockedWith(playerId)];
    const [likes, liked, follows, following, sends] = await Promise.all([
      deps.store.count("likes", a.canonical, playerId, blocked), deps.store.has("likes", a.canonical, playerId, viewerId),
      deps.store.count("follows", a.canonical, playerId, blocked), deps.store.has("follows", a.canonical, playerId, viewerId),
      // Before send_round_in_app.sql is run: 0, so likes and follows still work.
      deps.store.count("sends", a.canonical, playerId, blocked).catch((error) => { if (error instanceof NotInstalled) return 0; throw error; }),
    ]);
    return { phase: a.phase, mine: a.mine, signedIn: true, likes, liked, follows, following, sends, privateRound: a.isPrivate, upcoming: a.upcoming };
  }

  async function guarded<T>(work: () => Promise<SocialResult<T>>): Promise<SocialResult<T>> {
    try { return await work(); } catch (error) { return error instanceof NotInstalled ? { ok: false, code: "not_installed" } : { ok: false, code: "failed" }; }
  }

  return {
    load: (viewerId: string | null, playerId: string, key: string) => guarded(async () => {
      const a = await access(viewerId, playerId, key);
      return a.ok ? { ok: true as const, value: await state(viewerId!, playerId, a.value) } : a;
    }),
    change: (viewerId: string | null, playerId: string, key: string, action: SocialAction) => guarded(async () => {
      const a = await access(viewerId, playerId, key);
      if (!a.ok) return a;
      if (!actionAllowed(action, a.value)) return refused(action === "follow" ? "This round is over. Following has ended." : "That's your own round.");
      const table: SocialList = action === "like" || action === "unlike" ? "likes" : "follows";
      if (action === "like" || action === "follow") await deps.store.add(table, a.value.canonical, playerId, viewerId!);
      else await deps.store.remove(table, a.value.canonical, playerId, viewerId!);
      return { ok: true as const, value: await state(viewerId!, playerId, a.value) };
    }),
    /**
     * Send the round in Messages (owner 2026-12-24). I must be allowed to see it, and so must each person: the card holds a
     * score, so anyone who can't watch is left out (never sent). The golfer may send their own round.
     */
    send: (viewerId: string | null, playerId: string, key: string, to: string[]) => guarded(async () => {
      const a = await access(viewerId, playerId, key);
      if (!a.ok) return a;
      // A Private round can't be sent, not even by the golfer (spec): its card would reach people who can't open it.
      if (a.value.isPrivate) return refused("This round is private.");
      const card = await deps.roundCard(playerId, a.value.canonical);
      if (!card) return refused("This round isn't available.");
      const sentTo: string[] = [];
      let leftOut = 0;
      for (const person of to) {
        const facts = await deps.canWatchFacts(person, playerId);
        if (!facts || !canWatch(facts)) { leftOut++; continue; }
        const posted = await deps.postRound(viewerId!, person, playerId, a.value.canonical, card);
        if (posted === "ok") sentTo.push(person);
        else if (posted === "refused") leftOut++;
        else return { ok: false as const, code: "failed" as const };
      }
      return { ok: true as const, value: { sent: sentTo.length, leftOut, sentTo, social: await state(viewerId!, playerId, a.value) } };
    }),
    people: (viewerId: string | null, playerId: string, key: string, list: SocialList) => guarded(async () => {
      const a = await access(viewerId, playerId, key);
      if (!a.ok) return a;
      const [all, blocked] = await Promise.all([deps.store.list(list, a.value.canonical, playerId), deps.blockedWith(playerId)]);
      const ids = all.filter((r) => !blocked.has(r.person)).slice(0, LIST_MAX).map((r) => r.person);
      const found = new Map((await deps.store.people(ids)).map((p) => [p.profileId, p]));
      return { ok: true as const, value: ids.map((id) => found.get(id)).filter((p): p is SocialPerson => !!p) };
    }),
  };
}
