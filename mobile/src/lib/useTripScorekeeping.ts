import { useCallback, useEffect, useState } from "react";
import { scorekeepingFromJson, type TripScorekeeping } from "@/lib/platform/tripScorekeeping";
import { sharedBallFromJson, type TripSharedBall } from "@/lib/platform/sharedBall";
import { apiRaw } from "./api.ts";
import { useTripLive } from "./tripLive.ts";

/**
 * How a trip round is scored (Scorekeeper / Individual / Attesting) and each group's scorekeeper (owner 2026-12-30,
 * docs/architecture/scoring-modes.md). Read once when the round opens and again whenever the trip's "round" signal
 * fires (the organizer changed the mode or handed the scorecard to someone else).
 *   - `loaded` false = no answer yet: show nothing that depends on the mode.
 *   - `installed` false = the Scorekeeper SQL hasn't been run: only Individual and Attesting exist, read from the old switch.
 *   - `ball` = Alternate Shot, Scramble or Chapman: the sides that share one score and who enters each (null = own ball).
 *   - `keeping` null = nothing to go on (not installed, or the read failed): the round is scored the way it always was.
 */
export function useTripScorekeeping(tripId: string, roundNumber: number) {
  const [state, setState] = useState<{ loaded: boolean; installed: boolean; keeping: TripScorekeeping | null; ball: TripSharedBall | null }>({ loaded: false, installed: false, keeping: null, ball: null });
  const refresh = useCallback(async () => {
    const reply = await apiRaw<{ ok?: boolean; installed?: boolean; scorekeeping?: unknown; sharedBall?: unknown }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping?round=${roundNumber}`);
    // No connection or a server hiccup: keep what we knew (a Scorekeeper sheet must not flip to another mode on a blip).
    if (reply.status !== 200 || !reply.body?.ok) { setState((now) => (now.loaded ? now : { ...now, loaded: reply.status !== 0 })); return; }
    setState({ loaded: true, installed: reply.body.installed === true, keeping: reply.body.installed === true ? scorekeepingFromJson(reply.body.scorekeeping) : null,
      ball: sharedBallFromJson(reply.body.sharedBall) });
  }, [tripId, roundNumber]);
  useEffect(() => { void refresh(); }, [refresh]);
  useTripLive(tripId, "round", () => void refresh());
  return { ...state, refresh };
}
