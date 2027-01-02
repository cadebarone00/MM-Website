import * as Crypto from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import type { FinishItem } from "@/lib/platform/roundState/finished";
import type { CompState } from "@/lib/platform/tripCompetition";
import type { FlowDay, FlowPlayer, FlowRound, Step, TripFlow } from "@/lib/platform/tripFlow";
import { apiRaw } from "~/lib/api.ts";

export { finishButtonLabel, finishHeadline, finishWarning } from "./finishRoundWords.ts";
export type { FinishItem, CompState, TripFlow, FlowDay, FlowRound, FlowPlayer, Step };

/**
 * Running a trip (owner 2026-12-31 and 2027-01-01): the ORGANIZER starts and ends the trip comp, each day and each round,
 * in order; nothing becomes official by itself. Every step is checked on the server (lib/platform/tripFlow.ts), which
 * also answers the whole timeline with what can be pressed now and, if not, what has to happen first.
 */
const base = (tripId: string) => `/api/golf-trips/${encodeURIComponent(tripId)}`;

/**
 * Saves this round's entries in Trip Settings' by-round records on the LATEST settings. Null = saved; else what to tell the person.
 * Since 2027-01-01 the server refuses `roundsFinal` and `endedEarly` this way (they are the ladder's own marks): use
 * finishRound and reopenRound. Kept for callers not yet moved over; they get the server's refusal.
 */
export async function saveRoundFlags(tripId: string, slotKey: string, flags: Partial<Record<"roundsFinal" | "endedEarly", boolean>>): Promise<string | null> {
  const path = `${base(tripId)}/setup`;
  const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
  if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) return latest.status === 0 ? "You're offline. Nothing changed." : "Couldn't save that. Try again.";
  const values = { ...latest.body.values };
  for (const [field, on] of Object.entries(flags)) values[field] = { ...((values[field] as Record<string, boolean> | undefined) ?? {}), [slotKey]: on };
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
  if (reply.status === 200 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again.";
}

/**
 * Ends a round (owner 2026-12-31; the ladder, owner 2027-01-01, lib/platform/tripFlow.ts): the server checks that every
 * card is in, marks the round official itself, tells everyone and pays Predict. Safe to press again. Null = done; else
 * what to tell the organizer (for a card still out: who).
 */
export async function finishRound(tripId: string, item: Pick<FinishItem, "roundNumber">): Promise<string | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber: item.roundNumber, action: "end" } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || `Couldn't end Round ${item.roundNumber}. Try again.`;
}

/**
 * Reopens an ended round so the organizer can fix a score; they end it again afterwards. Its day has to be open (the
 * server says "Reopen Day n first" otherwise). `round` = its number, or its slot key (looked up from the flow). Null = done.
 */
export async function reopenRound(tripId: string, round: number | string): Promise<string | null> {
  let roundNumber = typeof round === "number" ? round : null;
  if (roundNumber === null) {
    const flow = await loadTripFlow(tripId);
    roundNumber = flow?.days.flatMap((day) => day.rounds).find((r) => r.slotKey === round)?.number ?? null;
    if (roundNumber === null) return "Couldn't reach the round. Try again.";
  }
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber, action: "reopen" } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't reopen the round. Try again.";
}

/** The organizer's whole timeline (Trip Control): the trip comp, each golf day, its rounds and their players. Null = not read. */
export async function loadTripFlow(tripId: string): Promise<TripFlow | null> {
  const reply = await apiRaw<{ ok?: boolean; flow?: TripFlow | null }>(`${base(tripId)}/scoring/round-control`);
  return reply.status === 200 && reply.body?.ok ? reply.body.flow ?? null : null;
}

/**
 * Start Day / End Day / Reopen Day (owner 2027-01-01). `dayKey` = the day's `key` from the flow. The server checks the
 * order (a day starts after the trip comp is started and the day before is ended; it ends once every one of its rounds
 * is ended) and answers with what has to happen first. Null = done; else what to tell the organizer.
 */
export async function tripDayAction(tripId: string, action: "startDay" | "endDay" | "reopenDay", dayKey: string): Promise<string | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/competition`, { method: "POST", body: { action, day: dayKey } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again.";
}

/** Turns a round on (its day has to be started). Null = done; else what to tell the organizer. */
export async function turnOnRound(tripId: string, roundNumber: number): Promise<string | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/scoring/start`, { method: "POST", body: { roundNumber, turnOn: true } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || `Couldn't turn on Round ${roundNumber}. Try again.`;
}

/**
 * The Start Day pop-up's two choices (owner 2027-01-01): "Start Day only" (no `roundNumber`), or "Start Day and Round
 * n", which starts the day and then turns that round on. If the day starts and the round does not, the answer says so:
 * the day stays started and the round can be turned on by itself.
 */
export async function startDay(tripId: string, dayKey: string, roundNumber?: number): Promise<string | null> {
  const started = await tripDayAction(tripId, "startDay", dayKey);
  if (started || roundNumber === undefined) return started;
  const on = await turnOnRound(tripId, roundNumber);
  return on ? `The day has started, but Round ${roundNumber} is not on yet: ${on}` : null;
}

/**
 * The rounds waiting for the organizer's Finish Round. Only asked for by an organizer or co-organizer (`on`). It looks
 * again whenever `stamp` changes (a card went in, a round was finished or reopened) and otherwise at most once a
 * minute while the trip keeps refreshing (`tick`), so a card going in on another round is still noticed.
 */
export function useFinishQueue(tripId: string, on: boolean, stamp: string, tick: unknown): { rounds: FinishItem[]; /** Where the trip competition stands (Start / End Trip Comp); null until read. */ comp: CompState | null; /** The whole timeline (owner 2027-01-01); null until read, or from a server without it. */ flow: TripFlow | null; refresh: () => void } {
  const [rounds, setRounds] = useState<FinishItem[]>([]);
  const [comp, setComp] = useState<CompState | null>(null);
  const [flow, setFlow] = useState<TripFlow | null>(null);
  const [again, setAgain] = useState(0);
  const last = useRef({ stamp: "", at: 0, again: -1 });
  useEffect(() => {
    if (!on) { setRounds([]); setComp(null); setFlow(null); return; }
    const now = Date.now();
    if (last.current.stamp === stamp && last.current.again === again && now - last.current.at < 60_000) return;
    last.current = { stamp, at: now, again };
    let active = true;
    void apiRaw<{ ok?: boolean; rounds?: FinishItem[]; comp?: CompState | null; flow?: TripFlow | null }>(`${base(tripId)}/scoring/round-control`).then((reply) => {
      if (active && reply.status === 200 && reply.body?.ok && Array.isArray(reply.body.rounds)) { setRounds(reply.body.rounds); setComp(reply.body.comp ?? null); setFlow(reply.body.flow ?? null); }
    }).catch(() => {});
    return () => { active = false; };
  }, [tripId, on, stamp, tick, again]);
  return { rounds, comp, flow, refresh: () => setAgain((n) => n + 1) };
}

/**
 * Start Trip Comp / End Trip Comp / Reopen (owner 2026-12-31, lib/platform/tripCompetition.ts). The server checks the
 * state and saves it in one go. Null = done; else what to tell the organizer.
 */
/** The tie answers End Trip Comp may need (owner 2027-01-02): a team's place or "tie", a player's id or "tie". */
export type TieAnswers = { teamTieWinner?: 0 | 1 | "tie"; indiTieWinner?: string };
/** What End Trip Comp still has to ask: the two teams finished level, or these players are tied for first. */
export type TieAsk = { kind: "team"; team: [string, string] } | { kind: "individual"; players: { id: string; name: string }[] };

/** End Trip Comp with the tie answers so far: null = ended; a tie question to ask; or what went wrong. */
export async function endTripComp(tripId: string, answers: TieAnswers): Promise<{ ask: TieAsk } | { problem: string } | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string; code?: string; team?: [string, string]; players?: { id: string; name: string }[] }>(`${base(tripId)}/competition`, { method: "POST", body: { action: "end", ...answers } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  if (reply.body?.code === "tied" && reply.body.team) return { ask: { kind: "team", team: reply.body.team } };
  if (reply.body?.code === "tied-individual" && reply.body.players?.length) return { ask: { kind: "individual", players: reply.body.players } };
  return { problem: reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again." };
}

export async function tripCompAction(tripId: string, action: "start" | "end" | "reopen"): Promise<string | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/competition`, { method: "POST", body: { action } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again.";
}
