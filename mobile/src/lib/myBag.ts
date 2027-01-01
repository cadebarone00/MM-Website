import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { bagFromSaved, shotClubs } from "@/lib/platform/golfBag";
import type { Club } from "@/lib/platform/golfGps/shots/flight";
import { apiGet } from "./api.ts";
import { useAuth } from "./auth.tsx";

/** My own bag, as the server keeps it, copied on this phone per account so Select Club works with no signal. */
const keyFor = (me: string) => `balata-my-bag:${me}`;
export async function keepMyBag(me: string, lines: string[]): Promise<void> {
  try { await AsyncStorage.setItem(keyFor(me), JSON.stringify(lines)); } catch { /* asked for again next time */ }
}
const clubsOf = (lines: unknown): Club[] | null => (Array.isArray(lines) ? shotClubs(bagFromSaved(lines)) : null);

/** The clubs in my bag for GPS scoring: the phone's copy at once, then the server's. null = none picked, so the usual list. */
export function useMyClubs(on: boolean): Club[] | null {
  const me = useAuth().session?.user.id ?? null;
  const [clubs, setClubs] = useState<Club[] | null>(null);
  useEffect(() => {
    if (!on || !me) return;
    let live = true, fresh = false;
    void AsyncStorage.getItem(keyFor(me)).then((text) => { if (live && !fresh && text) setClubs(clubsOf(JSON.parse(text))); }).catch(() => {});
    void apiGet<{ clubs: string[] }>("/api/app/profile/bag").then((reply) => {
      if (!live || !reply.ok) return;
      fresh = true;
      setClubs(clubsOf(reply.data.clubs));
      void keepMyBag(me, reply.data.clubs);
    }).catch(() => {});
    return () => { live = false; };
  }, [on, me]);
  return clubs;
}
