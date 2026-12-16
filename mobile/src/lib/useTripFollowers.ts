import { useEffect, useState } from "react";
import type { FollowPerson, FollowerSummary } from "@/lib/platform/liveFollows";
import { apiRaw } from "~/lib/api.ts";

export type TripFollowers = FollowerSummary & { list?: FollowPerson[] };

/**
 * Trip Home → Balata Live box (project_specs.md "Balata Live — Follow", owner 2026-12-16): the trip's followers, refreshed
 * every minute. null = loading; "off" = following isn't switched on yet (live_follows.sql not run) or can't be read.
 */
export function useTripFollowers(tripId: string | null, all = false): TripFollowers | null | "off" {
  const [state, setState] = useState<TripFollowers | null | "off">(null);
  useEffect(() => {
    if (!tripId) { setState("off"); return; }
    let live = true;
    const load = async () => {
      const r = await apiRaw<{ ok: boolean } & TripFollowers>(`/api/app/golf-trips/${tripId}/followers${all ? "?all=1" : ""}`);
      if (!live) return;
      if (r.status === 200 && r.body?.ok) setState({ count: r.body.count, people: r.body.people ?? [], ...(r.body.list ? { list: r.body.list } : {}) });
      else setState((old) => (old && old !== "off" ? old : "off"));
    };
    void load();
    const timer = setInterval(() => void load(), 60_000);
    return () => { live = false; clearInterval(timer); };
  }, [tripId, all]);
  return state;
}
