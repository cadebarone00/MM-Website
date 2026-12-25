import { useEffect, useMemo, useRef } from "react";
import { tripChannel, type TripSignal } from "@/lib/platform/tripLive";
import { listenSignal, useLiveSignal } from "./liveSignal.ts";

export { afterQuietReload, mergePlayed, pinnedToRound, withFreshRound } from "@/lib/platform/tripLive";

/** The trip's live connection is the shared one in liveSignal.ts (one per channel, shared by every screen on it). */
function listen(tripId: string, event: TripSignal, listener: (payload: unknown) => void): () => void {
  return listenSignal(tripChannel(tripId), event, listener);
}

/** Calls `onSignal(payload)` whenever the server sends `event` on this trip. Quietly does nothing without a connection. */
export function useTripSignal(tripId: string | null, event: TripSignal, onSignal: (payload: unknown) => void): void {
  const latest = useRef(onSignal);
  latest.current = onSignal;
  useEffect(() => (tripId ? listen(tripId, event, (payload) => latest.current(payload)) : undefined), [tripId, event]);
}

/** Live signal: calls `onRound(n)` whenever the server says round n changed on this trip. Quietly does nothing without a connection. */
export function useRoundChanged(tripId: string | null, onRound: (round: number) => void): void {
  useTripSignal(tripId, "round", (payload) => {
    const round = (payload as { round?: unknown } | undefined)?.round;
    if (typeof round === "number" && Number.isInteger(round) && round > 0) onRound(round);
  });
}

/**
 * Like useTripSignal, for screens that check on a timer (docs/architecture/scaling.md): a burst of signals becomes one
 * call, nothing runs in the background, and it returns true while the connection is up so the screen can slow its
 * own timer down (checkEveryMs).
 */
export function useTripLive(tripId: string | null, event: TripSignal, onSignal: () => void): boolean {
  const target = useMemo(() => tripId ? { channel: tripChannel(tripId), event } : null, [tripId, event]);
  return useLiveSignal(target, onSignal);
}
