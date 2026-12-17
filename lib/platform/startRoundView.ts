import { liveActivityFromMatch } from "@/lib/notifications/liveActivityFromMatch";
import { teeClock } from "@/lib/notifications/format";
import { matchScoring, type GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { groupStarted, parsReady, playerStarted, type TripRoundScoring } from "./tripScoring.ts";

/**
 * The Start round screen (project_specs.md "Start round", design claude.ai/artifact/UbAs6YhpdpzjrJPPEteBNP): everything it
 * shows for me, from the trip page's data. Pure; the app's TripStartRound draws it. Null = I'm not in a group today.
 */
export type StartRoundView = {
  tripName: string; round: number; course: string; groupId: string; groupLabel: string;
  /** "10:44", or null when my group has no tee time. */
  teeClock: string | null; teeAt: string | null;
  format: string | null; scoring: "Gross" | "Net" | "Both"; startHole: number;
  /** "Skins" when skins are on for this round. */
  alsoOn: string[];
  /** My match: who I play and my team, or null. */
  match: { opponents: string; team: string | null } | null;
  players: { name: string; initials: string; me: boolean; profileId: string }[];
  /** The other card I keep, and who keeps mine. */
  attestee: string | null; attester: string | null;
  /** The round's course + pars are set; until then Start round waits (owner rule 2026-11-29). */
  ready: boolean;
  /** Who started it and when (ISO); null = not yet. With per-player Start (Round Moments Step 2) this is MY Start ("you"). */
  started: { by: string; at: string } | null;
  /** The organizer turned this round on (Round Moments Step 2); true on a database without turn-on. */
  turnedOn: boolean;
  /** My group: how many pressed Start, of how many (per-player Start only; null = the old one-tap group start). */
  pressed: { count: number; of: number } | null;
};

export function startRoundView(input: { scoring: TripRoundScoring; meId: string; tripId: string; tripName: string; course: string | null;
  match: GolfMatchPreview; structure: { individual: boolean; team: boolean }; setup: Record<string, unknown> | undefined; me: string | null }): StartRoundView | null {
  const { scoring, meId } = input;
  const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === meId));
  if (!group) return null;
  const players = [...group.players].sort((a, b) => a.playOrder - b.playOrder);
  const nameOf = (id: string | null) => scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === id)?.displayName ?? null;
  const mine = players.find((p) => p.profileId === meId)!;
  const round = scoring.roundNumber;
  const sameRound = input.match.round === round;
  const activity = input.me ? liveActivityFromMatch({ tripId: input.tripId, tripName: input.tripName, match: input.match, setup: input.setup, structure: input.structure,
    me: input.me, state: "pre", round, teeTime: null, nextCourse: null, updatedAt: "" }) : null;
  return {
    tripName: input.tripName, round, course: (sameRound ? input.match.course : input.course) || input.course || "Course TBD",
    groupId: group.id, groupLabel: `Group ${(group.teeIndex ?? group.groupNumber - 1) + 1}`,
    teeAt: group.teeAt ?? null, teeClock: group.teeAt ? teeClock(group.teeAt) : null,
    format: sameRound ? input.match.formatDef?.label ?? input.match.format ?? null : null, scoring: matchScoring(input.match), startHole: group.startHole ?? 1,
    alsoOn: input.match.skins?.some((s) => s.round === round) ? ["Skins"] : [],
    match: activity?.match && activity.match.opponents.length ? { opponents: activity.match.opponents.join(" & "), team: activity.teams?.mine.name ?? null } : null,
    players: players.map((p) => ({ name: p.profileId === meId ? "You" : p.displayName, initials: initials(p.displayName), me: p.profileId === meId, profileId: p.profileId })),
    attestee: scoring.attestationRequired === false ? null : nameOf(players.find((p) => p.attesterProfileId === meId)?.profileId ?? null), attester: scoring.attestationRequired === false ? null : nameOf(mine.attesterProfileId),
    ready: parsReady(scoring),
    started: mine.startedAt ? { by: "you", at: mine.startedAt }
      : playerStarted(group, meId) && group.startedAt ? { by: group.startedBy === meId ? "you" : nameOf(group.startedBy ?? null) ?? "the organizer", at: group.startedAt } : null,
    turnedOn: scoring.turnedOnAt !== null || groupStarted(group),
    pressed: mine.startedAt !== undefined ? { count: players.filter((p) => p.startedAt).length, of: players.length } : null,
  };
}

/** "Jordan Parker" → "JP", "J. Parker" → "JP", "Cade" → "CA". */
export function initials(name: string): string {
  const words = name.replace(/\./g, " ").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
}
