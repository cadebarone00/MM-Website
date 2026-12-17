import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { apiJson } from "./api.ts";
import { supabase } from "./supabase.ts";
import { deviceScoreDraftStore } from "./deviceScoreDraftStore.ts";
import { durableScoreDrafts, type ScoreDraft } from "./durableScoreDrafts.ts";
import { isLeagueScoreValue, leagueOperationResult, leagueScoreKey, leagueVersionsFrom, type LeagueScoreValue } from "./leagueDraftTransport.ts";

type Engine = ReturnType<typeof durableScoreDrafts<LeagueScoreValue>>;
const actor = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;
const scopeVersionKey = (account: string, league: string) => `balata.leagueVersions.v1:${encodeURIComponent(account)}:${encodeURIComponent(league)}`;

/** Durable drafts are local; the server's atomic operation is authoritative for score versions. */
export function useLeagueDrafts(leagueId: string, accountId: string | null, onSynced: () => void) {
  const [drafts, setDrafts] = useState<ScoreDraft<LeagueScoreValue>[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const engineRef = useRef<Engine | null>(null);
  const versionsRef = useRef<Map<string, { player: string; hole: number; version: number; strokes: number | null }> | null>(null);
  const workRef = useRef<Promise<void>>(Promise.resolve());
  const onSyncedRef = useRef(onSynced); onSyncedRef.current = onSynced;
  const aliveRef = useRef(false);
  const readyRef = useRef(false);
  const draftWorkRef = useRef(0);
  const setDraftView = useCallback((engine: Engine) => { if (aliveRef.current && engineRef.current === engine) setDrafts(engine.list()); }, []);

  useEffect(() => {
    aliveRef.current = true;
    readyRef.current = false; draftWorkRef.current = 0;
    setReady(false); setDrafts([]); setProblem(null); versionsRef.current = null; engineRef.current = null;
    if (!accountId) return () => { aliveRef.current = false; };
    const account = accountId;
    const scope = { accountId: account, mode: "league" as const, eventId: leagueId, roundId: "1" };
    const path = `/api/app/leagues/${encodeURIComponent(leagueId)}/score-operations`;
    const engine: Engine = durableScoreDrafts<LeagueScoreValue>({ scope, store: deviceScoreDraftStore(AsyncStorage, isLeagueScoreValue), actor,
      send: async draft => {
        const reply = await apiJson<{ result?: { status?: unknown; version?: unknown; strokes?: unknown } }>(path, { method: "POST", expectedAccount: account,
          body: { ...draft.value, baseVersion: draft.baseVersion, operationId: draft.id } });
        if (!reply.ok && reply.code === "refused") return { id: draft.id, status: "rejected" };
        const result = leagueOperationResult(draft, reply);
        if (engineRef.current === engine && result && (result.status === "applied" || result.status === "duplicate") && result.serverVersion !== undefined) {
          versionsRef.current?.set(draft.key, { ...draft.value, version: result.serverVersion });
        }
        return result;
      } });
    engineRef.current = engine;
    const refreshVersions = async () => {
      const reply = await apiJson<{ versions?: unknown }>(path, { expectedAccount: account });
      if (!reply.ok) return false;
      const parsed = leagueVersionsFrom(reply.body.versions);
      if (!parsed) throw new Error("Invalid league score versions");
      await AsyncStorage.setItem(scopeVersionKey(account, leagueId), JSON.stringify(reply.body.versions));
      if (!aliveRef.current || engineRef.current !== engine || await actor() !== account) return false;
      versionsRef.current = parsed; readyRef.current = true; setReady(true); setProblem(null);
      return true;
    };
    const run = async () => {
      try {
        await engine.load();
        const raw = await AsyncStorage.getItem(scopeVersionKey(account, leagueId));
        let cached: ReturnType<typeof leagueVersionsFrom> = null;
        try { if (raw) cached = leagueVersionsFrom(JSON.parse(raw)); } catch { /* a bad cache can be refreshed */ }
        if (!aliveRef.current || engineRef.current !== engine || await actor() !== account) return;
        versionsRef.current = cached;
        setDraftView(engine); readyRef.current = Boolean(cached); setReady(readyRef.current);
        if (!cached) setProblem("Connect to load score versions before editing.");
        await refreshVersions();
      } catch { if (aliveRef.current && engineRef.current === engine) setProblem("Could not load saved scoring drafts. Check device storage and try again."); }
    };
    void run();
    const reconnect = setInterval(() => {
      if (AppState.currentState === "active" && !readyRef.current) void refreshVersions().catch(() => {});
    }, 5000);
    return () => { clearInterval(reconnect); aliveRef.current = false; if (engineRef.current === engine) { readyRef.current = false; engineRef.current = null; } };
  }, [leagueId, accountId, setDraftView]);

  const sync = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !accountId) return;
    workRef.current = workRef.current.then(async () => {
      if (!aliveRef.current || engineRef.current !== engine || engine.list().length === 0) return;
      setBusy(true);
      try { const count = engine.list().length; await engine.sync(); setDraftView(engine); if (aliveRef.current && engineRef.current === engine) setProblem(null); if (count > engine.list().length && engineRef.current === engine) onSyncedRef.current(); }
      catch { if (aliveRef.current && engineRef.current === engine) setProblem("Could not synchronize saved scores. Your drafts remain on this device."); }
      finally { if (aliveRef.current && engineRef.current === engine) setBusy(false); }
    }).catch(() => {});
  }, [accountId, setDraftView]);

  useEffect(() => {
    if (!ready) return;
    sync();
    const timer = setInterval(() => { if (AppState.currentState === "active") sync(); }, 10_000);
    return () => clearInterval(timer);
  }, [ready, sync]);

  const edit = useCallback(async (value: LeagueScoreValue): Promise<boolean> => {
    const engine = engineRef.current, versions = versionsRef.current;
    if (!engine || !versions || !ready || !isLeagueScoreValue(value)) { setProblem("Connect to load score versions before editing."); return false; }
    const key = leagueScoreKey(value);
    draftWorkRef.current++;
    try {
      await engine.edit({ id: Crypto.randomUUID(), key, baseVersion: versions.get(key)?.version ?? 0, value, status: "pending" });
      if (engineRef.current !== engine) return false;
      setDraftView(engine); setProblem(null); sync(); return true;
    } catch { if (engineRef.current === engine) setProblem("Could not save this score on your device, or this hole has an unresolved conflict."); return false; }
    finally { if (engineRef.current === engine) draftWorkRef.current--; }
  }, [ready, setDraftView, sync]);

  const resolve = useCallback(async (key: string, choice: "saved" | "mine") => {
    const engine = engineRef.current; if (!engine) return;
    try {
      const prior = engine.list().find(draft => draft.key === key);
      if (prior?.status === "conflict" && prior.serverValue && prior.serverVersion !== undefined) versionsRef.current?.set(key, { ...prior.serverValue, version: prior.serverVersion });
      await engine.resolve(key, choice, choice === "mine" ? Crypto.randomUUID() : undefined); if (engineRef.current !== engine) return; setDraftView(engine); setProblem(null); onSyncedRef.current(); if (choice === "mine") sync(); }
    catch { if (engineRef.current === engine) setProblem("Could not resolve this saved score. Try again."); }
  }, [setDraftView, sync]);

  const isBlocked = useCallback(() => !readyRef.current || draftWorkRef.current > 0 || !engineRef.current || engineRef.current.blocked(), []);
  return { drafts, ready, busy, problem, edit, sync, resolve, isBlocked, blocked: !ready || busy || drafts.length > 0 || Boolean(problem) };
}
