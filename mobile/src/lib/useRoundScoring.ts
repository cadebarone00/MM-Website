import { useCallback, useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import { guestStrokes, playerStrokes } from "@/lib/platform/sharedRoundCards";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { picksByHole } from "@/lib/platform/roundBoard";
import { apiJson } from "./api.ts";
import { nudgeMyLiveActivity } from "./liveActivityNudge.ts";
import { useScoreOutbox } from "./useScoreOutbox.ts";

/** The scorekeeper's own stats, kept on this phone until Submit & Save (website: the scoring sheet's card). */
export type MyStats = { putts: (number | null)[]; fairways: (ShotResult | null)[]; greens: (ShotResult | null)[]; penalties: (HolePenalties | null)[] };
const empty = <T,>() => Array.from({ length: 18 }, () => null as T | null);
export const emptyStats = (): MyStats => ({ putts: empty<number>(), fairways: empty<ShotResult>(), greens: empty<ShotResult>(), penalties: empty<HolePenalties>() });
const statsKey = (roundId: string) => `maroonRoundStats:${roundId}`;

export async function readMyStats(roundId: string): Promise<MyStats> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(statsKey(roundId))) ?? "null") as MyStats | null;
    return saved && Array.isArray(saved.putts) ? { ...emptyStats(), ...saved } : emptyStats();
  } catch { return emptyStats(); }
}
export const saveMyStats = (roundId: string, stats: MyStats | null) =>
  (stats ? AsyncStorage.setItem(statsKey(roundId), JSON.stringify(stats)) : AsyncStorage.removeItem(statsKey(roundId))).catch(() => {});

/**
 * Keeping score in a round with friends (website SharedPlayStep's send / pending): each change shows straight away,
 * is sent to the round, and stays on screen until a refresh has it.
 * A Play round never loses a score (owner 2026-12-30): the saving, resending and "the server said no" rules live in
 * useScoreOutbox.ts, shared with Tourneys. This hook says where a Play round's changes go and how to read them back.
 * Keys: "p:<profile>:<hole>", "g:<guest>:<hole>", "a:<partner>:<hole>" (my attest copy), "pick:<hole>" (hole = index 0–17).
 * Anything else sent through `sendStats` (a friend's live stats, "stats:<hole>") is done once the server took it.
 */
export function useRoundScoring(id: string, round: SharedRound | null, me: string | null,
  /** Whose name my attest copies are saved under: me, or my side's id when a side shares one ball. */ attester: string | null = me) {
  /** What the loaded round has for a key (undefined = nothing in the round to compare with). */
  const saved = useCallback((key: string): unknown => {
    if (!round) return undefined;
    const [kind, who, hole] = key.split(":");
    if (kind === "p") return playerStrokes(round, who)[Number(hole)];
    if (kind === "g") return guestStrokes(round, who)[Number(hole)];
    if (kind === "a") return round.attestHoles?.find((a) => a.attesterId === attester && a.playerId === who && a.hole === Number(hole) + 1)?.strokes ?? null;
    if (kind === "pick") return picksByHole(round.picks)[Number(who)];
    return undefined;
  }, [round, attester]);
  const post = useCallback((body: unknown) => apiJson<unknown>(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body }), [id]);
  const { pending, send, unsent: unsentOf, problem, setProblem, waitingToSend, hasPending } = useScoreOutbox({ storageId: id, me, post, saved, data: round, onSent: nudgeMyLiveActivity });

  const strokesOf = useCallback((profileId: string) => {
    const row = round ? playerStrokes(round, profileId) : empty<number>();
    for (const [key, value] of Object.entries(pending)) { const [kind, who, hole] = key.split(":"); if (kind === "p" && who === profileId) row[Number(hole)] = value as number | null; }
    return row;
  }, [round, pending]);
  const guestRow = useCallback((guestId: string) => {
    const row = round ? guestStrokes(round, guestId) : empty<number>();
    for (const [key, value] of Object.entries(pending)) { const [kind, who, hole] = key.split(":"); if (kind === "g" && who === guestId) row[Number(hole)] = value as number | null; }
    return row;
  }, [round, pending]);
  /** Attesting: my copy of my partner's score, by hole index (what I entered, else what the round has). */
  const attestRow = useCallback((partner: string) => {
    const row = empty<number>();
    for (const a of round?.attestHoles ?? []) if (a.attesterId === attester && a.playerId === partner && a.hole >= 1 && a.hole <= 18) row[a.hole - 1] = a.strokes;
    for (const [key, value] of Object.entries(pending)) { const [kind, who, hole] = key.split(":"); if (kind === "a" && who === partner) row[Number(hole)] = value as number | null; }
    return row;
  }, [round, pending, attester]);
  const inputs = useMemo<HoleInput[]>(() => {
    const base = round ? picksByHole(round.picks) : Array.from({ length: 18 }, () => ({}));
    return base.map((pick, h) => (pending[`pick:${h}`] as HoleInput | undefined) ?? pick);
  }, [round, pending]);
  /** Hole numbers (1 to 18) of a row whose score the round doesn't have yet: "p" a player's, "g" a guest's, "a" my copy of a partner's. */
  const unsent = useCallback((kind: "p" | "g" | "a", who: string) => unsentOf(kind, who), [unsentOf]);

  const isGuest = useCallback((key: string) => (round?.setup.guests ?? []).some((g) => g.id === key), [round]);
  /** Enter a score for anyone in the round (scorekeeper). */
  const setStrokes = useCallback((key: string, hole: number, strokes: number | null) => {
    if (isGuest(key)) void send(`g:${key}:${hole}`, strokes, { action: "guestStrokes", guest: key, hole: hole + 1, strokes });
    else void send(`p:${key}:${hole}`, strokes, { action: "strokes", player: key, hole: hole + 1, strokes });
  }, [isGuest, send]);
  /** Attesting: my copy of my partner's score on a hole. */
  const setAttest = useCallback((partner: string, hole: number, strokes: number | null) =>
    void send(`a:${partner}:${hole}`, strokes, { action: "attest", player: partner, hole: hole + 1, strokes }), [send]);
  /** A hole's game taps (Wolf partner, Double bet, side-game winners…). */
  const setPick = useCallback((hole: number, pick: HoleInput) => void send(`pick:${hole}`, pick, { action: "pick", hole: hole + 1, pick }), [send]);

  return { strokesOf, guestRow, attestRow, unsent, inputs, setStrokes, setAttest, setPick, problem, setProblem, sendStats: send, waitingToSend, hasPending };
}
