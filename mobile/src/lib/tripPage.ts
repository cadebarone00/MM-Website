import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { MomentumEvent } from "@/lib/platform/tripPush";
import type { JoinLink } from "@/lib/platform/golfTripJoinLinks";
import { apiGet, apiRaw } from "./api.ts";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { afterQuietReload, useRoundChanged, useTripLive, withFreshRound } from "./tripLive.ts";
import { inviteLinkState, tripPageState, type InviteLinkState, type TripPageData, type TripPageState } from "./tripPageRules.ts";

export type { InviteLinkState, TripPageState };

/**
 * The trip page: loads now, again on pull-to-refresh, whenever the app comes back to the front, when the server says the
 * trip changed ("trip") or a round changed ("round": just that round), plus a quiet reload every minute while those
 * signals work, every 20 seconds while they don't (owner 2026-12-04: live odds and scores; docs/architecture/scaling.md).
 */
export function useTripPage(tripId: string) {
  const [state, setState] = useState<TripPageState>({ kind: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  /** `skipPlayed`: the quiet reloads ask the server for today's rounds only (earlier days are the slow part) and keep the rest already on screen. */
  const loadPage = useCallback(async (pulled: boolean, skipPlayed: boolean) => {
    if (pulled) setRefreshing(true);
    const next = tripPageState(await apiGet<TripPageData>(`/api/app/golf-trips/${encodeURIComponent(tripId)}${skipPlayed ? "?played=skip" : ""}`));
    // A failed background reload keeps the trip on screen; only the first load shows the problem.
    setState((current) => {
      if (current.kind === "live" && next.kind === "error" && !pulled) return current;
      // Keep the played rounds + net inputs on screen right now (a merge may have landed while this reload was in flight),
      // and keep yesterday's live round when the live round moved on overnight.
      if (next.kind === "live" && skipPlayed && current.kind === "live") return { kind: "live", data: afterQuietReload(current.data, next.data) };
      return next;
    });
    setRefreshing(false);
  }, [tripId]);
  const load = useCallback((pulled = false) => loadPage(pulled, false), [loadPage]);
  useEffect(() => {
    void load();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void loadPage(false, true); });
    return () => { sub.remove(); };
  }, [load, loadPage]);
  // Settings, members, teams or a round start changed: quietly reload. The timer is the backup.
  const signalled = useTripLive(tripId, "trip", () => void loadPage(false, true));
  const every = checkEveryMs(signalled, 20_000);
  useEffect(() => {
    const timer = setInterval(() => { if (AppState.currentState === "active") void loadPage(false, true); }, every);
    return () => { clearInterval(timer); };
  }, [loadPage, every]);

  // Live signal: the server says "round N changed". Taps within half a second become one fetch per round: just that
  // round's scores (the live round swapped in place, any other round merged into played), never the whole page.
  // A failed fetch is tried once more after 2 seconds; the 20-second quiet reload stays the backup.
  const changed = useRef(new Set<number>());
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (debounce.current) clearTimeout(debounce.current); changed.current.clear(); }, [tripId]);
  const fetchRound = useCallback(async (n: number, retry: boolean): Promise<void> => {
    const { status, body } = await apiRaw<{ scoring?: unknown }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring?round=${n}`);
    const fresh = status >= 200 && status < 300 ? tripScoringFromJson(body?.scoring) : null;
    if (!fresh) {
      console.warn(`Trip round ${n} refresh failed (status ${status})${retry ? ", trying again in 2s" : ""}`);
      if (retry) setTimeout(() => void fetchRound(n, false), 2_000);
      return;
    }
    setState((cur) => cur.kind === "live" ? { kind: "live", data: withFreshRound(cur.data, fresh) } : cur);
  }, [tripId]);
  const onRound = useCallback((round: number) => {
    changed.current.add(round);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const rounds = [...changed.current];
      changed.current.clear();
      for (const n of rounds) void fetchRound(n, true);
    }, 500);
  }, [fetchRound]);
  useRoundChanged(tripId, onRound);
  return { state, refreshing, reload: load };
}

/** Momentum highlights for the Big Board, refreshed when a round changes, when the app comes back, and every minute (every 10 seconds without a signal) (website: useTripMomentum). */
export function useTripMomentum(tripId: string | null): { events: MomentumEvent[]; status: "loading" | "ready" | "error" } {
  const [events, setEvents] = useState<MomentumEvent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const refreshRef = useRef<(() => Promise<void>) | null>(null);
  const signalled = useTripLive(tripId, "round", () => void refreshRef.current?.());
  const every = checkEveryMs(signalled, 10_000);
  useEffect(() => {
    if (!tripId) return;
    setEvents([]); setStatus("loading");
    let stopped = false, pending = false;
    const refresh = async () => {
      if (pending || AppState.currentState !== "active") return;
      pending = true;
      const { status, body } = await apiRaw<{ events?: MomentumEvent[] }>(`/api/golf-trips/${encodeURIComponent(tripId)}/momentum`);
      pending = false;
      if (stopped) return;
      if (status >= 200 && status < 300 && Array.isArray(body?.events)) setEvents(body.events);
      else if (status === 401 || status === 404) setEvents([]);
    };
    refreshRef.current = refresh;
    void refresh();
    const timer = setInterval(() => void refresh(), every);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void refresh(); });
    return () => { stopped = true; refreshRef.current = null; clearInterval(timer); sub.remove(); };
  }, [tripId, every]);
  return { events, status };
}

export function useInviteLink(tripId: string | null) {
  const [state, setState] = useState<InviteLinkState>({ status: "loading" });
  const latest = useRef(state);
  latest.current = state;
  const fetchLink = useCallback(async (): Promise<InviteLinkState> => {
    if (!tripId) return { status: "loading" };
    const { status, body } = await apiRaw<Partial<JoinLink> & { error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/join-link`);
    const next = inviteLinkState(status, body);
    setState(next);
    return next;
  }, [tripId]);
  useEffect(() => { void fetchLink(); }, [fetchLink]);
  /** The link right before copying; falls back to the one on screen. */
  const fresh = useCallback(async () => {
    const next = await fetchLink();
    return next.status === "ok" ? next.link : latest.current.status === "ok" ? latest.current.link : null;
  }, [fetchLink]);
  return { state, fresh, tripId };
}
