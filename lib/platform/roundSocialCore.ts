import { canWatch, type WatchFacts } from "./liveRoundWatch.ts";
import { actionAllowed, phaseFor, type RoundSocial, type SocialAction, type SocialList, type SocialPerson } from "./roundSocial.ts";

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
  add(table: SocialList, key: string, player: string, person: string): Promise<void>;
  remove(table: SocialList, key: string, player: string, person: string): Promise<void>;
  people(ids: string[]): Promise<SocialPerson[]>;
}

export type RoundSocialDeps = {
  store: SocialStore;
  canWatchFacts: (viewerId: string, playerId: string) => Promise<WatchFacts | null>;
  loadPlayerLiveRound: (playerId: string) => Promise<{ kind: string; sourceId: string; status: "live" | "final" } | null>;
  canonicalRoundKey: (playerId: string, key: string) => Promise<string>;
  roundIsPrivate: (playerId: string, key: string) => Promise<boolean>;
  savedRoundExists: (playerId: string, key: string) => Promise<boolean>;
  blockedWith: (playerId: string) => Promise<Set<string>>;
};

export type SocialResult<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "signed_out" | "failed"; message?: string };
const refused = (message: string): SocialResult<never> => ({ ok: false, code: "refused", message });
const LIST_MAX = 500;

export function createRoundSocial(deps: RoundSocialDeps) {
  /** Who's asking may see this round: its canonical key and phase, or why not. */
  async function access(viewerId: string | null, playerId: string, key: string): Promise<SocialResult<{ canonical: string; phase: "live" | "after"; mine: boolean }>> {
    if (!viewerId) return { ok: false, code: "signed_out" };
    const mine = viewerId === playerId;
    const [canonical, live] = await Promise.all([deps.canonicalRoundKey(playerId, key), deps.loadPlayerLiveRound(playerId)]);
    const current = !!live && `${live.kind}:${live.sourceId}` === canonical;
    if (!current && !(await deps.savedRoundExists(playerId, key))) return refused("This round isn't available.");
    if (!mine) {
      const [facts, isPrivate] = await Promise.all([deps.canWatchFacts(viewerId, playerId), deps.roundIsPrivate(playerId, canonical)]);
      if (!facts || !canWatch(facts) || isPrivate) return refused("This round is private.");
    }
    return { ok: true, value: { canonical, phase: phaseFor(live, current), mine } };
  }

  /** Rows minus people blocked either way with the golfer (they never show or count). */
  async function rows(table: SocialList, canonical: string, playerId: string) {
    const [list, blocked] = await Promise.all([deps.store.list(table, canonical, playerId), deps.blockedWith(playerId)]);
    return list.filter((r) => !blocked.has(r.person));
  }

  async function state(viewerId: string, playerId: string, a: { canonical: string; phase: "live" | "after"; mine: boolean }): Promise<RoundSocial> {
    const [likes, follows] = await Promise.all([rows("likes", a.canonical, playerId), rows("follows", a.canonical, playerId)]);
    return { phase: a.phase, mine: a.mine, signedIn: true, likes: likes.length, liked: likes.some((r) => r.person === viewerId),
      follows: follows.length, following: follows.some((r) => r.person === viewerId) };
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
    people: (viewerId: string | null, playerId: string, key: string, list: SocialList) => guarded(async () => {
      const a = await access(viewerId, playerId, key);
      if (!a.ok) return a;
      const ids = (await rows(list, a.value.canonical, playerId)).slice(0, LIST_MAX).map((r) => r.person);
      const found = new Map((await deps.store.people(ids)).map((p) => [p.profileId, p]));
      return { ok: true as const, value: ids.map((id) => found.get(id)).filter((p): p is SocialPerson => !!p) };
    }),
  };
}
