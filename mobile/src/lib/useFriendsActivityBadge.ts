import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { LiveRoundCard } from "@/lib/platform/liveRounds";
import { apiGet } from "./api.ts";
import type { FriendListItem } from "./friendsUi.ts";
import { friendsActivityBadge, type FriendsActivityBadge } from "./friendsActivityBadge.ts";
import { useAuth } from "./auth.tsx";

export function useFriendsActivityBadge(): FriendsActivityBadge {
  const [badge, setBadge] = useState<FriendsActivityBadge>(null);
  const userId = useAuth().session?.user.id;
  useFocusEffect(useCallback(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | null = null;
    let generation = 0;
    setBadge(null);
    if (!userId) return;
    const refresh = async () => {
      const current = ++generation;
      const [rounds, friends] = await Promise.all([
        apiGet<{ status: string; cards?: LiveRoundCard[] }>("/api/app/live-rounds/friends?day=1"),
        apiGet<{ status: string; friends?: FriendListItem[] }>("/api/app/profile?view=friends"),
      ]);
      if (!active || current !== generation || !rounds.ok || rounds.data.status !== "ok") return;
      setBadge(friendsActivityBadge(rounds.data.cards ?? [], friends.ok && friends.data.status === "ok" ? friends.data.friends ?? [] : []));
    };
    const start = () => { if (!timer) timer = setInterval(() => void refresh(), 60_000); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    void refresh(); start();
    const sub = AppState.addEventListener("change", state => { if (state === "active") { void refresh(); start(); } else { generation++; stop(); } });
    return () => { active = false; stop(); sub.remove(); };
  }, [userId]));
  return badge;
}
