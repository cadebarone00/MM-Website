import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { TripGame } from "@/lib/platform/tripGames";
import { savedTripGamesFromJson, tripGameFromSaved, type TripGameAction } from "@/lib/platform/tripGamesRows";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiRaw } from "~/lib/api.ts";
import { useTripLive } from "~/lib/tripLive.ts";

export type LiveTripGame = TripGame & { mine?: boolean };

/**
 * A trip's saved games (supabase/golf_trip_games.sql) for the signed-in player, shared by the Games screen and the
 * scorecard (owner 2026-12-02: picks are made where scores are entered). Refreshes when the server says games or scores
 * changed (docs/architecture/scaling.md), on return to the app, and every 15s only while that signal isn't connected.
 */
export function useTripGames(tripId: string | null) {
  const [games, setGames] = useState<LiveTripGame[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const path = tripId ? `/api/golf-trips/${tripId}/games` : null;

  const apply = useCallback((body: unknown) => {
    const list = savedTripGamesFromJson((body as { games?: unknown } | null)?.games);
    if (list) { setGames(list.map(tripGameFromSaved)); setLoaded(true); loadedRef.current = true; }
  }, []);
  const load = useCallback(async () => {
    if (!path) return;
    const { status, body } = await apiRaw<{ ok?: boolean; games?: unknown; error?: string }>(path);
    if (status === 200 && body?.ok) { apply(body); setError(null); }
    else if (status === 0) setError("You're offline. Games refresh when you're back online.");
    else if (!loadedRef.current) setError(body?.error ?? "Couldn't load games.");
  }, [path, apply]);
  const gamesSignal = useTripLive(tripId, "games", () => void load());
  const roundSignal = useTripLive(tripId, "round", () => void load());
  const every = checkEveryMs(gamesSignal && roundSignal, 30_000);
  useEffect(() => {
    if (!path) return;
    void load();
    const poll = setInterval(() => void load(), every);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void load(); });
    return () => { clearInterval(poll); sub.remove(); };
  }, [path, load, every]);

  const send = useCallback(async (action: TripGameAction): Promise<boolean> => {
    if (!path) return false;
    setError(null);
    const { status, body } = await apiRaw<{ ok?: boolean; games?: unknown; error?: string }>(path, { method: "POST", body: action });
    if (status === 200 && body?.ok) { apply(body); return true; }
    setError(status === 0 ? "You're offline. Try again when you're back online." : body?.error ?? "Couldn't save that. Try again.");
    return false;
  }, [path, apply]);

  /** A hole's pick: shown straight away, then saved. */
  const pick = useCallback((gameKey: string, hole: number, next: HoleInput) => {
    setGames((list) => list.map((g) => (g.key !== gameKey ? g : { ...g, inputs: Object.assign([...g.inputs], { [hole]: next }) })));
    void send({ action: "pick", gameId: gameKey, hole: hole + 1, pick: Object.values(next).some((v) => v !== undefined) ? next : null });
  }, [send]);

  return { games, loaded, error, send, pick, reload: load };
}
