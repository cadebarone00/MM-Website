import { useEffect, useState } from "react";
import type { RoundShots, ShotMap } from "@/lib/platform/golfGps/shots/share";
import { apiGet } from "./api.ts";
import { shotPath, type ShotSource } from "./shotMap.ts";

async function read<T>(source: ShotSource, everyone = false): Promise<T | null> {
  let from: Exclude<ShotSource, { kind: "saved" }>;
  if (source.kind === "saved") {
    const post = await apiGet<{ ownerId: string; key: string }>(`/api/app/rounds/${encodeURIComponent(source.roundId)}/post`);
    if (!post.ok) return null;
    from = { kind: "player", profileId: post.data.ownerId, key: post.data.key };
  } else from = source;
  const reply = await apiGet<T | null>(shotPath(from) + (everyone ? "&with=round" : ""));
  return reply.ok ? reply.data : null;
}

/**
 * The GPS shots behind some scorecards (null = none, not mine to see, or still loading: the card is as it always was).
 * Read when a card shows and again when `version` changes (a score went in).
 */
export function useShotMaps(sources: (ShotSource | null)[], version = 0): (ShotMap | null)[] {
  const key = JSON.stringify(sources);
  const [found, setFound] = useState<{ key: string; maps: (ShotMap | null)[] } | null>(null);
  useEffect(() => {
    const wanted = JSON.parse(key) as (ShotSource | null)[];
    if (!wanted.some(Boolean)) return;
    let live = true;
    void Promise.all(wanted.map((s) => (s ? read<ShotMap>(s).catch(() => null) : null))).then((maps) => { if (live) setFound({ key, maps }); });
    return () => { live = false; };
  }, [key, version]);
  return found?.key === key ? found.maps : sources.map(() => null);
}

/** Everyone's GPS shots on a player's round, for the 3D hole page's Group and Trip (null = none, or still loading). */
export function useRoundShots(source: ShotSource | null): RoundShots | null {
  const key = JSON.stringify(source);
  const [found, setFound] = useState<{ key: string; round: RoundShots | null } | null>(null);
  useEffect(() => {
    const wanted = JSON.parse(key) as ShotSource | null;
    if (!wanted) return;
    let live = true;
    void read<RoundShots>(wanted, true).catch(() => null).then((round) => { if (live) setFound({ key, round: Array.isArray(round?.players) ? round : null }); });
    return () => { live = false; };
  }, [key]);
  return found?.key === key ? found.round : null;
}
