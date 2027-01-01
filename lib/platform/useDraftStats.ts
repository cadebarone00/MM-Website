"use client";

import { useEffect, useState } from "react";
import type { DraftPlayerStats, DraftStatsReply } from "./draftStats";

/** The trip's player stats for a draft room, loaded once when it opens. Not a saved trip, or it can't load: none (the row shows dashes). */
export function useDraftStats(tripId: string | null | undefined, open: boolean): Record<string, DraftPlayerStats> {
  const [players, setPlayers] = useState<Record<string, DraftPlayerStats>>({});
  useEffect(() => {
    if (!tripId || !open) return;
    let live = true;
    fetch(`/api/golf-trips/${encodeURIComponent(tripId)}/match-selection/stats`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<DraftStatsReply> : null)
      .then((body) => { if (live && body?.players) setPlayers(body.players); })
      .catch(() => {});
    return () => { live = false; };
  }, [tripId, open]);
  return players;
}
