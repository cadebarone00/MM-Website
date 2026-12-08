import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { LiveRound, LiveRoundKind } from "@/lib/platform/liveRounds";
import type { WatchReply } from "@/lib/platform/liveRoundWatch";
import { roundKey } from "@/lib/platform/liveRoundEngagement";
import { stillToday } from "@/lib/platform/liveRoundDay";
import { apiGet } from "./api.ts";
import { POLL_MS } from "./useLiveRound.ts";

export type WatchState =
  | { status: "loading" }
  | { status: "live"; round: LiveRound; problem: string | null; /** The event the viewer may look inside (owner 2026-12-07). */ open?: { kind: LiveRoundKind; id: string } | null }
  /** No live round now. lastKey = the round this screen was showing before (owner 2026-12-08: it opens as its saved round). */
  | { status: "not-live"; lastKey?: string | null }
  | { status: "error"; message: string };

/**
 * Someone's live round (spec 2026-12-06 friends live rounds), refreshed every POLL_MS while the screen is open and the
 * app is in front, like the players' own round screen. A failed refresh keeps the last round on screen with a note.
 */
export function useWatchRound(profileId: string): WatchState {
  const [state, setState] = useState<WatchState>({ status: "loading" });
  const last = useRef<WatchState>(state);
  last.current = state;

  const load = useCallback(async () => {
    // ?day=1: a round finished earlier today still opens (spec 2026-12-07 live final day status); one from before
    // midnight on this phone counts as not live.
    const reply = await apiGet<WatchReply>(`/api/app/live-rounds/${encodeURIComponent(profileId)}?day=1`);
    if (reply.ok) {
      const data = reply.data;
      setState((before) => data.status === "live" && stillToday(data.round) ? { status: "live", round: data.round, problem: null, open: data.open ?? null }
        : { status: "not-live", lastKey: before.status === "live" ? roundKey(before.round) : before.status === "not-live" ? before.lastKey ?? null : data.status === "live" ? roundKey(data.round) : null });
      return;
    }
    const before = last.current;
    setState(before.status === "live" ? { ...before, problem: "Can't refresh right now. Showing the last scores." } : { status: "error", message: reply.error });
  }, [profileId]);

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), POLL_MS); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [load]));

  useEffect(() => { setState({ status: "loading" }); }, [profileId]);
  return state;
}
