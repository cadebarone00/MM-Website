import { useEffect, useState } from "react";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { apiGet } from "./api.ts";

/**
 * A finished live round's saved round (owner 2026-12-08: a round is never "not live anymore" — after its day it lives
 * in the rounds library). GET /api/app/live-rounds/<player>/saved?key=…: "saved" (the round + the player) when I may
 * see it, "private" when it's a Private round, I'm not allowed, or it was never saved. key null = nothing to look up.
 */
export type SavedOwner = { profileId: string; name: string; username: string | null; photoUrl: string | null };
export type SavedRoundState = { status: "idle" } | { status: "loading" } | { status: "saved"; round: ProfileHistoryRound; owner: SavedOwner } | { status: "private" };
type Reply = { status: "saved"; round: ProfileHistoryRound; owner: SavedOwner } | { status: "private" };

export function useSavedRound(profileId: string, key: string | null): SavedRoundState {
  // The answer is kept with the key it was for, so a new key reads as loading until its own answer comes in.
  const [answer, setAnswer] = useState<{ key: string; state: SavedRoundState } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    void apiGet<Reply>(`/api/app/live-rounds/${encodeURIComponent(profileId)}/saved?key=${encodeURIComponent(key)}`).then((reply) => {
      if (!live) return;
      // A failed lookup counts as private: the sheet closes with the toast rather than showing an error.
      setAnswer({ key, state: reply.ok && reply.data.status === "saved" ? { status: "saved", round: reply.data.round, owner: reply.data.owner } : { status: "private" } });
    });
    return () => { live = false; };
  }, [profileId, key]);
  if (!key) return { status: "idle" };
  return answer?.key === key ? answer.state : { status: "loading" };
}
