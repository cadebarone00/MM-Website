import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { LiveRound } from "@/lib/platform/liveRounds";
import type { WatchReply } from "@/lib/platform/liveRoundWatch";
import { apiGet } from "./api.ts";
import { POLL_MS } from "./useLiveRound.ts";

export type WatchState =
  | { status: "loading" }
  | { status: "live"; round: LiveRound; problem: string | null }
  | { status: "not-live" }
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
    const reply = await apiGet<WatchReply>(`/api/app/live-rounds/${encodeURIComponent(profileId)}`);
    if (reply.ok) { setState(reply.data.status === "live" ? { status: "live", round: reply.data.round, problem: null } : { status: "not-live" }); return; }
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
