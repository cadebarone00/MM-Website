import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { MomentumEvent } from "@/lib/platform/tripPush";
import type { JoinLink } from "@/lib/platform/golfTripJoinLinks";
import { apiGet, apiRaw } from "./api.ts";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import { mergePlayed, playedAfterReload, useRoundChanged } from "./tripLive.ts";
import { inviteLinkState, tripPageState, type InviteLinkState, type TripPageData, type TripPageState } from "./tripPageRules.ts";

export type { InviteLinkState, TripPageState };

/** The trip page: loads now, again on pull-to-refresh, whenever the app comes back to the front, and every 20 seconds while open (owner 2026-12-04: live odds and scores). */
export function useTripPage(tripId: string) {
  const [state, setState] = useState<TripPageState>({ kind: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(state);
  latest.current = state;
  /** `skipPlayed`: the quiet reloads ask the server to leave out every played round (the slow part) and keep the ones already on screen. */
  const loadPage = useCallback(async (pulled: boolean, skipPlayed: boolean) => {
    if (pulled) setRefreshing(true);
    const next = tripPageState(await apiGet<TripPageData>(`/api/app/golf-trips/${encodeURIComponent(tripId)}${skipPlayed ? "?played=skip" : ""}`));
    // A failed background reload keeps the trip on screen; only the first load shows the problem.
    setState((current) => {
      if (current.kind === "live" && next.kind === "error" && !pulled) return current;
      // Keep the played rounds on screen right now (a past-round merge may have landed while this reload was in flight).
      if (next.kind === "live" && skipPlayed && current.kind === "live") {
        const played = playedAfterReload(current.data.played, next.data.played);
        if (played) return { kind: "live", data: { ...next.data, played } };
      }
      return next;
    });
    setRefreshing(false);
  }, [tripId]);
  const load = useCallback((pulled = false) => loadPage(pulled, false), [loadPage]);
  useEffect(() => {
    void load();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void loadPage(false, true); });
    // Live: quietly reload every 20 seconds while the app is in front, so scores (and Predict's odds) keep up.
    const timer = setInterval(() => { if (AppState.currentState === "active") void loadPage(false, true); }, 20_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [load, loadPage]);

  // Live signal: the server says "round N changed". Taps within half a second become one refresh.
  const changed = useRef(new Set<number>());
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (debounce.current) clearTimeout(debounce.current); changed.current.clear(); }, [tripId]);
  const onRound = useCallback((round: number) => {
    changed.current.add(round);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const rounds = [...changed.current];
      changed.current.clear();
      const current = latest.current;
      const liveRound = current.kind === "live" ? current.data.scoring?.scoring.roundNumber : undefined;
      if (rounds.some((n) => n === liveRound || liveRound === undefined)) void loadPage(false, true);
      for (const n of rounds) {
        if (n === liveRound || liveRound === undefined) continue;
        void (async () => {
          const { status, body } = await apiRaw<{ scoring?: unknown }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring?round=${n}`);
          const fresh = status >= 200 && status < 300 ? tripScoringFromJson(body?.scoring) : null;
          if (!fresh) return;
          setState((cur) => cur.kind === "live" ? { kind: "live", data: { ...cur.data, played: mergePlayed(cur.data.played ?? [], fresh) } } : cur);
        })();
      }
    }, 500);
  }, [loadPage, tripId]);
  useRoundChanged(tripId, onRound);
  return { state, refreshing, reload: load };
}

/** Momentum highlights for the Big Board, refreshed every 10 seconds and when the app comes back (website: useTripMomentum). */
export function useTripMomentum(tripId: string | null): { events: MomentumEvent[]; status: "loading" | "ready" | "error" } {
  const [events, setEvents] = useState<MomentumEvent[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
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
    void refresh();
    const timer = setInterval(() => void refresh(), 10_000);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void refresh(); });
    return () => { stopped = true; clearInterval(timer); sub.remove(); };
  }, [tripId]);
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
