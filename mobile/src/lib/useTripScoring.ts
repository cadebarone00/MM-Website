import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import type { QueuedOp } from "@/lib/platform/scoringQueue";
import { latestGate, tripScoringFromJson, type HoleEntryInput, type TripRoundScoring } from "@/lib/platform/tripScoring";
import { tripScoringCard } from "./tripScoringCard.ts";
import { tripScoringEngine } from "./tripScoringEngine.ts";
import { tripScoringStorage } from "./tripScoringStorage.ts";
import { tripScoringTransport } from "./tripScoringTransport.ts";
import { submitTripCard } from "./tripScoringSubmit.ts";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiRaw } from "./api.ts";
import { useTripLive } from "./tripLive.ts";
import { mockPracticeStorage, mockScoringPractice } from "./mockTripServer.ts";

type Engine = ReturnType<typeof tripScoringEngine>;
/** Account-scoped queue and live data for one trip round. */
export function useTripScoring(tripId: string, profileId: string, initial: TripRoundScoring) {
  const [scoring, setScoring] = useState(initial);
  const [ops, setOps] = useState<QueuedOp[] | null>(null);
  const [connected, setConnected] = useState(false);
  const [problem, setProblem] = useState("");
  const engineRef = useRef<Engine | null>(null);
  const liveRef = useRef(initial);
  const gate = useRef(latestGate());
  const mounted = useRef(false);
  const syncRef = useRef<(() => Promise<void>) | null>(null);
  const apply = useCallback((value: TripRoundScoring, n: number) => {
    if (!mounted.current || !gate.current.accept(n)) return;
    liveRef.current = value; setScoring(value);
  }, []);
  const refresh = useCallback(async () => {
    const n = gate.current.begin();
    const reply = await apiRaw<{ ok?: boolean; scoring?: unknown }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring?round=${initial.roundNumber}`);
    if (!mounted.current) return null;
    const value = reply.status === 200 && reply.body?.ok ? tripScoringFromJson(reply.body.scoring) : null;
    if (!value || value.roundNumber !== initial.roundNumber) { setConnected(false); return null; }
    apply(value, n); setConnected(true); return value;
  }, [tripId, initial.roundNumber, apply]);
  useEffect(() => {
    mounted.current = true;
    const send = tripScoringTransport(tripId, profileId, apiRaw);
    const engine = tripScoringEngine({ scope: { tripId, profileId, roundNumber: initial.roundNumber }, storage: mockScoringPractice(tripId) ? mockPracticeStorage : tripScoringStorage(AsyncStorage), newId: Crypto.randomUUID, now: () => new Date().toISOString(), send,
      onChange: () => { if (mounted.current) setOps([...engine.ops()]); },
      // The server's card comes back with each send: show it straight away, in the same moment the sent scores leave
      // the queue. Waiting for a separate re-read showed the old numbers for about a second (owner 2026-12-20).
      onScoring: (value) => { if (value.roundNumber === initial.roundNumber) apply(value, gate.current.begin()); },
    });
    engineRef.current = engine;
    const sync = async () => { try { await engine.sync(); if (mounted.current) await refresh(); } catch { if (mounted.current) setProblem("Couldn't save scores on this phone. Try again."); } };
    syncRef.current = sync;
    void engine.load().then(sync).catch(() => { if (mounted.current) setProblem("Couldn't load scores saved on this phone."); });
    const listener = AppState.addEventListener("change", state => { if (state === "active") void sync(); else if (mounted.current) setConnected(false); });
    return () => { mounted.current = false; engineRef.current = null; syncRef.current = null; listener.remove(); };
  }, [tripId, profileId, initial.roundNumber, apply, refresh]);
  // Other phones' scores arrive on the trip's "round" signal (docs/architecture/scaling.md). The timer is the backup,
  // and stays every 10 s while scores are waiting on this phone to be sent, or while the signal isn't connected.
  const signalled = useTripLive(mockScoringPractice(tripId) ? null : tripId, "round", () => void syncRef.current?.());
  const waiting = (ops?.length ?? 0) > 0;
  const every = waiting ? 10000 : checkEveryMs(signalled, 10000);
  useEffect(() => {
    const timer = setInterval(() => { if (AppState.currentState === "active") void syncRef.current?.(); }, every);
    return () => clearInterval(timer);
  }, [every]);
  // `keptProfileId`: a Scorekeeper round, kind "keeper": the player in my group whose score I am entering. Their score
  // is saved as THEIR own entry (supabase/golf_trip_scorekeeper.sql), so that is the version a change is based on.
  // Kind "ball": `keptProfileId` is the side's id; `copyBy` is my side's id when it is my copy of the side I keep (Attesting).
  const edit = useCallback(async (kind: "own" | "attest" | "keeper" | "ball", entry: HoleEntryInput, correctionRequestId?: string, keptProfileId?: string, copyBy?: string) => {
    const engine = engineRef.current, current = liveRef.current;
    const view = engine && tripScoringCard(current, profileId, engine.ops());
    const scoredProfileId = kind === "own" ? profileId : kind === "keeper" || kind === "ball" ? keptProfileId : view?.seat.attesteeId;
    if (!engine || !view || !scoredProfileId) return;
    const enteredBy = kind === "ball" ? copyBy ?? scoredProfileId : kind === "keeper" ? scoredProfileId : profileId;
    const version = current.entries.find(e => e.scoredProfileId === scoredProfileId && e.enteredByProfileId === enteredBy && e.hole === entry.hole)?.version ?? 0;
    setConnected(false);
    try {
      await engine.edit({ tripId, profileId, roundNumber: current.roundNumber, groupId: view.seat.groupId, scoredProfileId, kind, entry, ...(correctionRequestId ? { correctionRequestId } : {}) }, version);
    } catch { if (mounted.current) setProblem("Couldn't save scores on this phone. Try again."); return; }
    // Saved on the phone (it shows straight away); sending runs behind, one at a time, so the card never waits on it
    // (owner 2026-12-20: no 2-second lock after each tap).
    void syncRef.current?.();
  }, [tripId, profileId, refresh]);
  const resolve = useCallback(async (key: string, choice: "mine" | "saved") => {
    const engine = engineRef.current; if (!engine) return;
    try { await engine.resolve(key, choice); await engine.sync(); await refresh(); }
    catch { if (mounted.current) setProblem("Couldn't save that choice. Try again."); }
  }, [refresh]);
  const submit = useCallback(async (correctionHoles: number[] = [], statsOn = true) => {
    const engine = engineRef.current;
    if (!engine || problem) return { ok: false, message: "Scores are still loading or couldn't be saved on this phone." };
    const result = await submitTripCard({ engine, tripId, profileId, refresh, request: apiRaw, correctionHoles, statsOn });
    if (result.ok) await refresh();
    return result;
  }, [tripId, profileId, problem, refresh]);
  /** Scorekeeper: send everything waiting on this phone, then say whether it all went (nothing pending, refused or in conflict). */
  const flush = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || problem) return false;
    try { await engine.sync(); } catch { return false; }
    return engine.status() === "synced" && engine.ops().every((op) => op.status === "rejected");
  }, [problem]);
  return { scoring, ops, view: ops ? tripScoringCard(scoring, profileId, ops) : null, connected, problem, edit, resolve, refresh, submit, flush };
}
