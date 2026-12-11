import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ActivityItem } from "@/lib/profile/myActivity";
import { apiJson } from "~/lib/api.ts";

/** When I last opened Your Activity, saved on this phone (ISO time). */
const SEEN_KEY = "activity.seenAt";

const readSeen = async () => { try { return await AsyncStorage.getItem(SEEN_KEY); } catch { return null; } };
const writeSeen = async (at: string) => { try { await AsyncStorage.setItem(SEEN_KEY, at); } catch { /* counts again next time */ } };

/** Activity page: everything up to the newest item counts as seen. */
export async function markActivitySeen(items: ActivityItem[]): Promise<void> {
  const newest = Math.max(Date.now(), ...items.map((item) => Date.parse(item.at)).filter(Number.isFinite));
  await writeSeen(new Date(newest).toISOString());
}

/**
 * The ☰ menu's Activity box count (owner 2026-12-10): items newer than the last time I opened Your Activity.
 * First time on this phone = nothing new (starts the clock now), so nobody opens the menu to a count of 50.
 */
export function useActivityBadge(active: boolean): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    let live = true;
    void (async () => {
      const seen = await readSeen();
      if (seen === null) { await writeSeen(new Date().toISOString()); if (live) setCount(0); return; }
      const reply = await apiJson<{ items?: ActivityItem[] }>("/api/app/activity");
      const seenTime = Date.parse(seen);
      if (live && reply.ok && Array.isArray(reply.body.items)) setCount(reply.body.items.filter((item) => Date.parse(item.at) > seenTime).length);
    })();
    return () => { live = false; };
  }, [active]);
  return count;
}
