import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { Engagement, Reaction } from "@/lib/platform/liveRoundEngagement";
import { apiGet, apiJson } from "./api.ts";
import { POLL_MS } from "./useLiveRound.ts";

/**
 * Reactions + comments on someone's live round (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md),
 * refreshed with the sheet. Taps show at once (optimistic) and are put back if the server says no; `problem` says why.
 * `key` null = nothing to load (no live round yet).
 */
export type EngagementControls = {
  engagement: Engagement | null; problem: string | null;
  react: (target: string, emoji: Reaction) => void;
  comment: (body: string) => Promise<boolean>;
  remove: (id: string) => void;
  report: (id: string) => void;
  /** Load again now (e.g. after my round's Comments & reactions switch changed). */
  refresh?: () => void;
};

export function useEngagement(profileId: string, key: string | null): EngagementControls {
  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const base = `/api/app/live-rounds/${encodeURIComponent(profileId)}/engagement`;
  const identity = `${profileId}:${key ?? ""}`;
  const keyRef = useRef(identity);
  keyRef.current = identity;

  const load = useCallback(async () => {
    if (!key) return;
    const reply = await apiGet<Engagement>(`${base}?key=${encodeURIComponent(key)}`);
    if (keyRef.current === identity && reply.ok) setEngagement(reply.data);
  }, [base, key, identity]);

  useFocusEffect(useCallback(() => {
    if (!key) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), POLL_MS); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [key, load]));
  useEffect(() => { setEngagement(null); }, [identity]);

  const send = useCallback(async (body: Record<string, unknown>) => {
    const reply = await apiJson<{ ok?: boolean; error?: string }>(base, { method: "POST", body: { key, ...body } });
    if (!reply.ok) { setProblem(reply.error || "Couldn't save that. Try again."); void load(); return false; }
    setProblem(null); void load(); return true;
  }, [base, key, load]);

  const react = useCallback((target: string, emoji: Reaction) => {
    // Same emoji again = take it back; another = switch to it (one per person per spot).
    setEngagement((current) => {
      if (!current) return current;
      const spot = current.reactions[target] ?? { counts: {}, total: 0, mine: null };
      const counts = { ...spot.counts };
      if (spot.mine) counts[spot.mine] = Math.max(0, (counts[spot.mine] ?? 1) - 1);
      const next = spot.mine === emoji ? null : emoji;
      if (next) counts[next] = (counts[next] ?? 0) + 1;
      return { ...current, reactions: { ...current.reactions, [target]: { counts, total: spot.total - (spot.mine ? 1 : 0) + (next ? 1 : 0), mine: next } } };
    });
    const mine = engagement?.reactions[target]?.mine ?? null;
    void send({ action: "react", target, emoji: mine === emoji ? null : emoji });
  }, [engagement, send]);

  const comment = useCallback((body: string) => send({ action: "comment", body }), [send]);
  const remove = useCallback((id: string) => {
    setEngagement((current) => current && { ...current, comments: current.comments.filter((c) => c.id !== id) });
    void send({ action: "delete", id });
  }, [send]);
  const report = useCallback((id: string) => { void send({ action: "report", id }); }, [send]);

  const refresh = useCallback(() => { void load(); }, [load]);
  return { engagement, problem, react, comment, remove, report, refresh };
}
