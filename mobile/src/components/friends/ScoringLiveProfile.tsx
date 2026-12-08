import type { ReactNode } from "react";
import { roundKey } from "@/lib/platform/liveRoundEngagement";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { useEventView } from "~/lib/useEventView.ts";
import { useEngagement } from "~/lib/useEngagement.ts";
import { LiveRoundProfile } from "./LiveRoundSheet.tsx";

/** Use the live profile only for this exact round; keep scoring available if it cannot load. */
export function ScoringLiveProfile({ profileId, expectedKey, fallback }: { profileId: string; expectedKey: string; fallback: ReactNode }) {
  const state = useWatchRound(profileId);
  const matches = state.status === "live" && roundKey(state.round) === expectedKey;
  const event = useEventView(matches && state.status === "live" ? state.open : null);
  const engagement = useEngagement(profileId, matches ? expectedKey : null);
  if (!matches || state.status !== "live") return <>{fallback}</>;
  return <LiveRoundProfile round={state.round} problem={state.problem} event={event} engagement={engagement} />;
}
