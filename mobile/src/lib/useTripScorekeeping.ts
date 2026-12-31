import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { scorekeepingFromJson, type TripScorekeeping } from "@/lib/platform/tripScorekeeping";
import { sharedBallFromJson, type TripSharedBall } from "@/lib/platform/sharedBall";
import { apiRaw } from "./api.ts";
import { useTripLive } from "./tripLive.ts";

/** Where the answer on screen came from; a better source always replaces a weaker one, never the other way round. */
type Source = "none" | "fallback" | "kept" | "server";
const RANK: Record<Source, number> = { none: 0, fallback: 1, kept: 2, server: 3 };
type State = { source: Source; installed: boolean; keeping: TripScorekeeping | null; ball: TripSharedBall | null };
const cacheKey = (tripId: string, round: number) => `balata.tripScorekeeping.v1:${tripId}:${round}`;

/**
 * How a trip round is scored (Scorekeeper / Individual / Attesting) and each group's scorekeeper (owner 2026-12-30,
 * docs/architecture/scoring-modes.md). Read when the round opens and again whenever the trip's "round" signal fires
 * (the organizer changed the mode or handed the scorecard to someone else).
 *   - The server's answer wins. Before it arrives, the last answer kept on this phone shows (so no signal, or
 *     reopening the app in a dead zone, shows the same kind of card as before).
 *   - With neither (first open with no signal, a server error), the round is scored the way it always was, so an
 *     ordinary round is never left without a card. The server refuses a score from anyone who isn't the scorekeeper
 *     in a Scorekeeper round, so the worst case there is a refused score, never a wrong one. The question is asked
 *     again every few seconds until the server answers.
 *   - `loaded` false = nothing to show yet (the first moment only).
 *   - `installed` false = the Scorekeeper SQL hasn't been run (or we don't know yet): only Individual and Attesting,
 *     read from the old switch. `keeping` null = the same.
 */
export function useTripScorekeeping(tripId: string, roundNumber: number) {
  const [state, setState] = useState<State>({ source: "none", installed: false, keeping: null, ball: null });
  // A real answer has arrived (the mode, or "this server has no such route"); until then the question is asked again.
  const settled = useRef(false);
  const [asking, setAsking] = useState(true);
  const put = useCallback((next: State) => setState((now) => (RANK[next.source] >= RANK[now.source] ? next : now)), []);
  const refresh = useCallback(async () => {
    const reply = await apiRaw<{ ok?: boolean; installed?: boolean; scorekeeping?: unknown; sharedBall?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping?round=${roundNumber}`);
    if (reply.status !== 200 || !reply.body?.ok) {
      // 404 = an older server without this route (or the round is gone): that IS the answer, the old way.
      if (reply.status === 404) { settled.current = true; put({ source: "server", installed: false, keeping: null, ball: null }); }
      else put({ source: "fallback", installed: false, keeping: null, ball: null });
      return;
    }
    settled.current = true;
    const installed = reply.body.installed === true;
    const next: State = { source: "server", installed, keeping: installed ? scorekeepingFromJson(reply.body.scorekeeping) : null, ball: sharedBallFromJson(reply.body.sharedBall) };
    put(next);
    void AsyncStorage.setItem(cacheKey(tripId, roundNumber), JSON.stringify({ installed: next.installed, keeping: next.keeping, ball: next.ball })).catch(() => {});
  }, [tripId, roundNumber, put]);
  useEffect(() => {
    let live = true;
    settled.current = false;
    setState({ source: "none", installed: false, keeping: null, ball: null });
    setAsking(true);
    void AsyncStorage.getItem(cacheKey(tripId, roundNumber)).then((raw) => {
      if (!live || !raw) return;
      const kept = JSON.parse(raw) as { installed?: unknown; keeping?: unknown; ball?: unknown };
      put({ source: "kept", installed: kept.installed === true, keeping: kept.installed === true ? scorekeepingFromJson(kept.keeping) : null, ball: sharedBallFromJson(kept.ball) });
    }).catch(() => {});
    void refresh();
    return () => { live = false; };
  }, [tripId, roundNumber, refresh, put]);
  useTripLive(tripId, "round", () => void refresh());
  // No real answer yet: ask again every few seconds until there is one.
  useEffect(() => {
    if (!asking) return;
    const timer = setInterval(() => { if (settled.current) setAsking(false); else void refresh(); }, 5000);
    return () => clearInterval(timer);
  }, [asking, refresh]);
  // `answered`: the server's answer, or the last one kept on this phone. A shared-ball round waits for it (review
  // 2026-12-31): on the guess alone it showed an ordinary card, and a score typed there went in for one partner only.
  return { loaded: state.source !== "none", answered: state.source === "kept" || state.source === "server", installed: state.installed, keeping: state.keeping, ball: state.ball, refresh };
}
