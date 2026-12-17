import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { sideDistancesFromJson, type SideDistance, type SideKind } from "@/lib/platform/tripSideGames";
import { apiRaw } from "~/lib/api.ts";
import { useTripLive } from "~/lib/tripLive.ts";

/**
 * Longest Drive / Closest to the Pin distances on a trip (supabase/golf_trip_side_distances.sql), shared by the
 * scorecard (where each player types theirs) and Games (the winners). Refreshes like useTripGames.
 */
export function useSideDistances(tripId: string | null, enabled = true) {
  const [distances, setDistances] = useState<SideDistance[]>([]);
  const [error, setError] = useState<string | null>(null);
  const path = tripId && enabled ? `/api/golf-trips/${tripId}/side-games` : null;
  const apply = (body: { distances?: unknown } | null) => { const list = sideDistancesFromJson(body?.distances); if (list) setDistances(list); };
  const load = useCallback(async () => {
    if (!path) return;
    const { status, body } = await apiRaw<{ ok?: boolean; distances?: unknown; error?: string }>(path);
    if (status === 200 && body?.ok) { apply(body); setError(null); }
  }, [path]);
  const signal = useTripLive(path ? tripId : null, "games", () => void load());
  const every = checkEveryMs(signal, 20_000);
  useEffect(() => {
    if (!path) return;
    void load();
    const poll = setInterval(() => void load(), every);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void load(); });
    return () => { clearInterval(poll); sub.remove(); };
  }, [path, load, every]);

  /** Save (a number) or clear (null) one player's distance on a hole. True when it saved. */
  const save = useCallback(async (round: number, hole: number, kind: SideKind, playerId: string, distance: number | null): Promise<boolean> => {
    if (!path) return false;
    setError(null);
    const { status, body } = await apiRaw<{ ok?: boolean; distances?: unknown; error?: string }>(path, { method: "POST", body: { round, hole, kind, playerId, distance } });
    if (status === 200 && body?.ok) { apply(body); return true; }
    setError(status === 0 ? "You're offline. Try again when you're back online." : body?.error ?? "Couldn't save that. Try again.");
    return false;
  }, [path]);

  return { distances, error, save, reload: load };
}
