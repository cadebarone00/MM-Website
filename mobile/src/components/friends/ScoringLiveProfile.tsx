import { roundKey } from "@/lib/platform/liveRoundEngagement";
import type { LiveRound } from "@/lib/platform/liveRounds";
import { useWatchRound } from "~/lib/useWatchRound.ts";
import { useEventView } from "~/lib/useEventView.ts";
import { useEngagement } from "~/lib/useEngagement.ts";
import { LiveRoundProfile } from "./LiveRoundSheet.tsx";

/** Show only the requested Round Sheet, including while it loads or is unavailable. */
export function ScoringLiveProfile({ profileId, expectedKey, localRound }: { profileId: string; expectedKey: string; localRound: LiveRound }) {
  const state = useWatchRound(profileId);
  const matches = state.status === "live" && roundKey(state.round) === expectedKey;
  const event = useEventView(matches && state.status === "live" ? state.open : null);
  const engagement = useEngagement(profileId, expectedKey);
  const round = matches && state.status === "live" ? state.round : localRound;
  const problem = state.status === "error" ? state.message : matches && state.status === "live" ? state.problem : null;
  return <LiveRoundProfile round={round} problem={problem} event={event} engagement={engagement} />;
}
