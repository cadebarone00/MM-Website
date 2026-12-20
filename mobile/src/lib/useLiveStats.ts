import { useEffect, useRef } from "react";
import type { TrackedStats } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { apiJson } from "./api.ts";
import { statsKeyOf, statsToSend } from "./liveStats.ts";
import type { MyStats } from "./useRoundScoring.ts";

const WAIT_MS = 1000, RETRY_MS = 15000;

/**
 * Sends my stats to the round as I enter them, so friends watching see them live (owner 2026-12-20). Quiet: it never
 * blocks Finish Round or shows a problem (the submitted card carries every stat anyway), and tries again when a send
 * didn't get through. `on` = the stats this round tracks; null = nothing to send (not scoring, or already submitted).
 */
export function useLiveStats(id: string, round: SharedRound | null, me: string | null, stats: MyStats, on: TrackedStats | null) {
  const latest = useRef({ round, me, stats, on });
  useEffect(() => { latest.current = { round, me, stats, on }; });
  const settled = useRef(new Map<number, string>());
  const busy = useRef(false);
  const active = !!round && !!me && !!on;
  useEffect(() => { settled.current = new Map(); }, [id, me]);
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    const flush = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        while (!stopped) {
          const now = latest.current;
          const next = now.round && now.me && now.on ? statsToSend(now.stats, now.on, now.round, now.me, settled.current)[0] : undefined;
          if (!next) return;
          const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body: { action: "stats", ...next } });
          // No connection or a server hiccup: keep it for the next try. Refused: don't ask again until that hole changes.
          if (!reply.ok && reply.code !== "refused" && reply.code !== "not_installed" && reply.code !== "bad_request") return;
          settled.current.set(next.hole, statsKeyOf(next));
        }
      } finally { busy.current = false; }
    };
    const soon = setTimeout(() => void flush(), WAIT_MS);
    const retry = setInterval(() => void flush(), RETRY_MS);
    return () => { stopped = true; clearTimeout(soon); clearInterval(retry); };
  }, [id, active, stats]);
}
