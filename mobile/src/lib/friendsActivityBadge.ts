import { dayBadge, localDate } from "@/lib/platform/liveRoundDay";
import type { LiveRoundCard } from "@/lib/platform/liveRounds";
import type { FriendListItem } from "./friendsUi.ts";

export type FriendsActivityBadge = { count: number; tone: "live" | "today" } | null;

/** Count people once. A round in progress takes priority over completed or upcoming activity. */
export function friendsActivityBadge(cards: LiveRoundCard[], friends: FriendListItem[], now = new Date()): FriendsActivityBadge {
  const live = new Set<string>();
  const today = new Set<string>();
  for (const card of cards) {
    const visible = dayBadge({ status: card.status, finishedAt: card.finishedAt ?? null, day: card.day }, now);
    if (!visible) continue;
    if (!card.teeTime && card.status === "live") live.add(card.player.profileId);
    else today.add(card.player.profileId);
  }
  for (const friend of friends) if (friend.lastPlayed === localDate(now)) today.add(friend.id);
  return live.size ? { count: live.size, tone: "live" } : today.size ? { count: today.size, tone: "today" } : null;
}
