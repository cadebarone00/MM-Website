import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { PlayerCommentSummary } from "@/lib/platform/matchComments";
import { apiGet } from "./api.ts";

/** Slower than a live sheet (4s): the Golf tab asks for every player at once, and the row is only a hint. */
const MATCH_COMMENTS_POLL_MS = 30_000;

/**
 * The Golf tab match boxes' comments row (project_specs.md "Match boxes — frosted glass look + comments row"): each
 * player's comment summary for one trip round, by profile id. null = not loaded yet (or no players with accounts).
 */
export function useMatchComments(tripId: string | null, round: number, profileIds: string[]): Record<string, PlayerCommentSummary | null> | null {
  const [data, setData] = useState<Record<string, PlayerCommentSummary | null> | null>(null);
  const players = [...new Set(profileIds)].sort().join(",");
  const path = tripId && players ? `/api/app/golf-trips/${encodeURIComponent(tripId)}/match-comments?round=${round}&players=${encodeURIComponent(players)}` : null;
  const pathRef = useRef(path);
  pathRef.current = path;

  const load = useCallback(async () => {
    if (!path) return;
    const reply = await apiGet<Record<string, PlayerCommentSummary | null>>(path);
    // A failed load keeps what we had: the row never flickers away.
    if (pathRef.current === path && reply.ok) setData(reply.data);
  }, [path]);

  useFocusEffect(useCallback(() => {
    if (!path) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), MATCH_COMMENTS_POLL_MS); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [path, load]));
  useEffect(() => { setData(null); }, [path]);
  return data;
}
