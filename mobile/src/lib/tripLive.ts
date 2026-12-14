import { useEffect, useRef } from "react";
import { tripChannel } from "@/lib/platform/tripLive";
import { supabase } from "./supabase.ts";

export { afterQuietReload, mergePlayed, withFreshRound } from "@/lib/platform/tripLive";

/** Live signal: calls `onRound(n)` whenever the server says round n changed on this trip. Quietly does nothing without a connection. */
export function useRoundChanged(tripId: string | null, onRound: (round: number) => void): void {
  const latest = useRef(onRound);
  latest.current = onRound;
  useEffect(() => {
    if (!tripId) return;
    try {
      const channel = supabase.channel(tripChannel(tripId))
        .on("broadcast", { event: "round" }, (message) => {
          const round = (message.payload as { round?: unknown } | undefined)?.round;
          if (typeof round === "number" && Number.isInteger(round) && round > 0) latest.current(round);
        })
        .subscribe();
      return () => { void supabase.removeChannel(channel); };
    } catch { return; }
  }, [tripId]);
}
