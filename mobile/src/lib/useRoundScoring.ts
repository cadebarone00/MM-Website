import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import { guestStrokes, playerStrokes } from "@/lib/platform/sharedRoundCards";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { picksByHole } from "@/lib/platform/roundBoard";
import { apiJson } from "./api.ts";
import { nudgeMyLiveActivity } from "./liveActivityNudge.ts";
import { scoreEditConfirmed } from "./scoreConfirmation.ts";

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
 * is sent to the round, and stays on screen until a refresh has it (or comes back off if the server says no).
 * Keys: "p:<profile>:<hole>", "g:<guest>:<hole>", "pick:<hole>" (hole = index 0–17).
 */
export function useRoundScoring(id: string, round: SharedRound | null, me: string | null) {
  const [pending, setPending] = useState<Record<string, unknown>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [inFlight, setInFlight] = useState(0);
  const sequence = useRef(0);
  const latestByKey = useRef<Record<string, number>>({});
  const acknowledgedByKey = useRef<Record<string, number>>({});
  const failedByKey = useRef<Record<string, string>>({});
  const sendTail = useRef<Promise<void>>(Promise.resolve());

  // A refresh that has a pending change confirms it.
  useEffect(() => {
    if (!round) return;
    setPending((all) => {
      let changed = false;
      const next = { ...all };
      for (const [key, value] of Object.entries(all)) {
        const [kind, who, hole] = key.split(":");
        const server = kind === "p" ? playerStrokes(round, who)[Number(hole)]
          : kind === "g" ? guestStrokes(round, who)[Number(hole)]
          : picksByHole(round.picks)[Number(who)];
        if (scoreEditConfirmed(latestByKey.current[key], acknowledgedByKey.current[key], value, server)) { delete next[key]; changed = true; }
      }
      return changed ? next : all;
    });
  }, [round]);

  const send = useCallback(async (key: string, value: unknown, body: object) => {
    const operation = ++sequence.current;
    latestByKey.current[key] = operation;
    setInFlight((count) => count + 1);
    setPending((all) => ({ ...all, [key]: value }));
    const request = sendTail.current.then(() => apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body }));
    sendTail.current = request.then(() => {}, () => {});
    const reply = await request.catch(() => ({ ok: false as const, code: null, error: "No connection." }));
    setInFlight((count) => count - 1);
    if (!reply.ok) {
      setPending((all) => { if (latestByKey.current[key] !== operation) return all; const next = { ...all }; delete next[key]; return next; });
      failedByKey.current[key] = reply.code === null ? "A change didn't send. Re-enter it when you're back online." : reply.error || "That didn't work. Re-enter it.";
    } else {
      nudgeMyLiveActivity();
      acknowledgedByKey.current[key] = operation;
      delete failedByKey.current[key];
    }
    setProblem(Object.values(failedByKey.current)[0] ?? null);
  }, [id]);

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
  const inputs = useMemo<HoleInput[]>(() => {
    const base = round ? picksByHole(round.picks) : Array.from({ length: 18 }, () => ({}));
    return base.map((pick, h) => (pending[`pick:${h}`] as HoleInput | undefined) ?? pick);
  }, [round, pending]);

  const isGuest = useCallback((key: string) => (round?.setup.guests ?? []).some((g) => g.id === key), [round]);
  /** Enter a score for anyone in the round (scorekeeper). */
  const setStrokes = useCallback((key: string, hole: number, strokes: number | null) => {
    if (isGuest(key)) void send(`g:${key}:${hole}`, strokes, { action: "guestStrokes", guest: key, hole: hole + 1, strokes });
    else void send(`p:${key}:${hole}`, strokes, { action: "strokes", player: key, hole: hole + 1, strokes });
  }, [isGuest, send]);
  /** A hole's game taps (Wolf partner, Double bet, side-game winners…). */
  const setPick = useCallback((hole: number, pick: HoleInput) => void send(`pick:${hole}`, pick, { action: "pick", hole: hole + 1, pick }), [send]);


  return { strokesOf, guestRow, inputs, setStrokes, setPick, problem, setProblem, sendStats: send, hasPending: inFlight > 0 || Object.keys(pending).length > 0 };
}
