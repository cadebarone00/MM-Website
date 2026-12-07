import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { LiveRoundKind } from "@/lib/platform/liveRounds";
import type { WatchView } from "@/lib/platform/watchView";
import { apiGet } from "./api.ts";
import { POLL_MS } from "./useLiveRound.ts";

/**
 * A Trip / Tourney / League's Balata Live view for the live round sheet's event profile (owner 2026-12-07), refreshed
 * like the round itself while the sheet is open and the app is in front. `event` null = nothing to load (a Play round,
 * or an event the viewer can't see). A failed refresh keeps the last view; a first load that fails gives null.
 */
export function useEventView(event: { kind: LiveRoundKind; id: string } | null | undefined): WatchView | null {
  const [view, setView] = useState<WatchView | null>(null);
  const key = event ? `${event.kind}/${event.id}` : null;
  const keyRef = useRef(key);
  keyRef.current = key;

  const load = useCallback(async () => {
    if (!key) return;
    const reply = await apiGet<WatchView>(`/api/app/live-events/${key}`);
    if (keyRef.current === key && reply.ok) setView(reply.data);
  }, [key]);

  useFocusEffect(useCallback(() => {
    if (!key) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), POLL_MS); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [key, load]));

  useEffect(() => { setView(null); }, [key]);
  return view;
}
