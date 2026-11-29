import { liveActivityFromMatch, toPar } from "@/lib/notifications/liveActivityFromMatch";
import type { LiveRoundActivity } from "@/lib/notifications/types";
import { courseDisplayName } from "@/lib/platform/courseShortName";
import type { GolfSample, GolfSampleCompetition, GolfSampleState } from "./golfTabSamples.ts";

/**
 * Building blocks → Simulators → Golf tab: the round's Live Activity (Dynamic Island + lock screen) for the sample trip,
 * worked out from the same made-up trip the Golf tab shows, as the viewer (the sample's first golfer). The look rules
 * live in lib/notifications/format.ts (pillStatus etc.); the scores → island step is shared with real rounds
 * (lib/notifications/liveActivityFromMatch.ts). This only works out the sample's step and times.
 * `nowLocal` is the pretend phone clock (trip-local "YYYY-MM-DDTHH:mm"): 13 minutes before tee when it just popped up.
 * Null when the phone would show no Live Activity.
 */
export function golfTabLiveActivity(sample: GolfSample, competition: GolfSampleCompetition, tripState: GolfSampleState):
  { activity: LiveRoundActivity; nowLocal: string } | null {
  const { match, viewerName: me } = sample;
  if (!me) return null;
  const mine = match.leaderboard.find((row) => row.golfer.name === me);
  const lastRound = match.round >= match.roundCount;
  // Lifecycle (spec "Live Activity — rules"): before the round → popped up; organizer started → live; group done → over
  // (next round coming) or final (last round); between rounds → the next round has popped up.
  const state: LiveRoundActivity["state"] = tripState === "scheduled" || tripState === "between" ? "pre" : tripState === "live" ? "live"
    : tripState === "roundEnd" && !lastRound ? "over" : "final";
  const tee = localTime(match.roundDate, mine?.golfer.teeTime) ?? `${match.roundDate}T08:30`;
  const teeTime = state === "pre" ? tee : state === "over" ? addMinutes(tee, 24 * 60) : null;
  const nowLocal = state === "pre" ? addMinutes(tee, -13) : addMinutes(tee, 3 * 60);

  return {
    nowLocal,
    activity: liveActivityFromMatch({
      tripId: sample.games.tripId, tripName: sample.schedule.tripName, match, setup: sample.setup, me, state, teeTime,
      structure: { individual: competition === "indi" || competition === "both", team: competition === "team" || competition === "both" },
      nextCourse: state === "over" ? courseDisplayName(match.course) : null, updatedAt: new Date(0).toISOString(),
    }),
  };
}

export { toPar };

/** "2027-04-27" + "8:30 AM" → "2027-04-27T08:30". */
export function localTime(date: string, clock: string | undefined): string | null {
  const found = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((clock ?? "").trim());
  if (!found || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const hours = (Number(found[1]) % 12) + (found[3].toUpperCase() === "PM" ? 12 : 0);
  return `${date}T${String(hours).padStart(2, "0")}:${found[2]}`;
}

function addMinutes(local: string, minutes: number): string {
  return new Date(Date.parse(`${local}:00Z`) + minutes * 60000).toISOString().slice(0, 16);
}
