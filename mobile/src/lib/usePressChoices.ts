import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { pressSavedFromJson, type PressSaved } from "@/lib/platform/tripPress";
import { apiRaw } from "~/lib/api.ts";
import { useTripLive } from "~/lib/tripLive.ts";

/**
 * A Balata Press round's Bank / Press choices (supabase/golf_trip_press.sql) for the scorecard. Starts from the ones that
 * came with the round's scores; refreshes on the trip's "games" signal (a choice saved on another phone), like Games.
 */
export function usePressChoices(tripId: string, roundId: string, roundNumber: number, initial: PressSaved[] | undefined, enabled: boolean) {
  const [choices, setChoices] = useState<PressSaved[]>(initial ?? []);
  const [error, setError] = useState<string | null>(null);
  const path = enabled ? `/api/golf-trips/${tripId}/press` : null;
  const load = useCallback(async () => {
    if (!path) return;
    const { status, body } = await apiRaw<{ ok?: boolean; press?: unknown }>(`${path}?roundId=${roundId}`);
    if (status === 200 && body?.ok) setChoices(pressSavedFromJson(body.press));
  }, [path, roundId]);
  const signal = useTripLive(path ? tripId : null, "games", () => void load());
  const every = checkEveryMs(signal, 20_000);
  useEffect(() => {
    if (!path) return;
    void load();
    const poll = setInterval(() => void load(), every);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") void load(); });
    return () => { clearInterval(poll); sub.remove(); };
  }, [path, load, every]);

  /** Save Bank (false) or Press (true) for a match's hole. Shows at once; undone if the save fails. */
  const choose = useCallback(async (matchKey: string, hole: number, press: boolean, scores: number[]) => {
    if (!path) return;
    setError(null);
    const before = choices;
    setChoices((list) => [...list.filter((c) => !(c.matchKey === matchKey && c.hole === hole)), { matchKey, hole, press, scores }]);
    const { status, body } = await apiRaw<{ ok?: boolean; press?: unknown; error?: string }>(path, { method: "POST", body: { round: roundNumber, matchKey, hole, press, scores } });
    if (status === 200 && body?.ok) { setChoices(pressSavedFromJson(body.press)); return; }
    setChoices(before);
    setError(status === 0 ? "You're offline. Try again when you're back online." : body?.error ?? "Couldn't save that. Try again.");
  }, [path, roundNumber, choices]);

  return { choices, error, choose };
}
