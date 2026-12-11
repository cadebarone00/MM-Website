import { test } from "node:test";
import assert from "node:assert/strict";
import type { LiveRoundCard } from "@/lib/platform/liveRounds";
import type { FriendListItem } from "./friendsUi.ts";
import { friendsActivityBadge } from "./friendsActivityBadge.ts";

const now = new Date(2026, 11, 10, 12);
const card = (id: string, status: "live" | "final", extra: Partial<LiveRoundCard> = {}) => ({ player: { profileId: id }, status, finishedAt: now.toISOString(), ...extra }) as LiveRoundCard;
const friend = (id: string, date: string) => ({ id, lastPlayed: date }) as FriendListItem;

test("live friends take priority; upcoming and finished are counted once", () => {
  const others = [card("b", "final"), card("c", "final", { teeTime: "3:45 PM" })];
  assert.deepEqual(friendsActivityBadge([card("a", "live"), ...others], [friend("b", "2026-12-10")], now), { count: 1, tone: "live" });
  assert.deepEqual(friendsActivityBadge(others, [friend("b", "2026-12-10"), friend("d", "2026-12-10")], now), { count: 3, tone: "today" });
  assert.equal(friendsActivityBadge([], [friend("x", "2026-12-09")], now), null);
});
