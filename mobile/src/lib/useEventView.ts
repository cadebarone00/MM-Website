import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveRoundKind } from "@/lib/platform/liveRounds";
import type { WatchView } from "@/lib/platform/watchView";
import { checkEveryMs, liveEventSignal } from "@/lib/platform/liveSignals";
import { apiGet } from "./api.ts";
import { useCheckWhileOpen, useLiveSignal } from "./liveSignal.ts";
import { POLL_MS } from "./useLiveRound.ts";

/**
 * A Trip / Tourney / League's Balata Live view for the live round sheet's event profile (owner 2026-12-07), refreshed
 * like the round itself: on the trip's "round changed" signal plus a safety check (docs/architecture/scaling.md). `event` null = nothing to load (a Play round,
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

  const signalled = useLiveSignal(event ? liveEventSignal(event) : null, () => void load());
  useCheckWhileOpen(load, checkEveryMs(signalled, POLL_MS), key !== null);

  useEffect(() => { setView(null); }, [key]);
  return view;
}
