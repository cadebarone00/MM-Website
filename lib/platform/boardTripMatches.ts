import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripSetupSnapshot } from "./savedTripSetup.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import { memberPlaceIds } from "./predictFromSaved.ts";
import { tripRoundMatches } from "./tripRoundMatches.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition.ts";
import { courseHandicap, strokesReceived } from "./roundGames.ts";
import { selectionTeamsFrom } from "./matchSelectionSetup.ts";

export type BoardNetInputs = { par: number[]; rating: number; slope: number; strokeIndex: number[]; handicapById: Record<string, number> };

/** Gross match results from entered scores, including an unambiguous shared team ball. */
export function boardTripMatches(trip: SavedGolfTrip, setup: TripSetupSnapshot, scoring: TripRoundScoring, net?: BoardNetInputs | null): string[] {
  const values = setup.values as Record<string, unknown>;
  const slot = tripSchedule(values, setup.basis).slots.find(s => s.number === scoring.roundNumber);
  if (!slot || (values.compRounds as Record<string, boolean> | undefined)?.[slot.key] === false) return [];
  const comp = (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slot.key] ?? defaultRoundComp(0);
  if (comp.matchType !== "Match Play" || !["Singles", "Fourball", "Shamble", "Scramble", "Alternate Shot", "Chapman"].includes(comp.format)) return [];
  const names = new Map(trip.members.filter(m => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted")).map(m => [m.profileId!, m.displayName]));
  const pairs = tripRoundMatches(values, setup.basis, scoring.roundNumber, memberPlaceIds(trip.members));
  const places = memberPlaceIds(trip.members);
  const rawTeams = values.submittedTeams;
  const completeTeams = Array.isArray(rawTeams) && rawTeams.length === 2 && rawTeams.every(team => Array.isArray(team) && team.length > 0 && team.every(index => Number.isInteger(index) && !!places[index])) && new Set(rawTeams.flat()).size === rawTeams.flat().length;
  const teams = completeTeams ? selectionTeamsFrom(values, places.map(id => id ?? "")) : null;
  const entry = (id: string, hole: number) => scoring.entries.find(e => e.scoredProfileId === id && e.enteredByProfileId === id && e.hole === hole)?.strokes ?? null;
  return pairs.flatMap(pair => {
    const count = comp.format === "Singles" ? 1 : 2;
    if (pair.a.length !== count || pair.b.length !== count) return [];
    const all = [...pair.a, ...pair.b];
    const group = scoring.groups.find(g => all.every(id => g.players.some(p => p.profileId === id)));
    if (!group || all.some(id => !names.has(id))) return [];
    const left = pair.a.map(id => names.get(id)).join(" / "), right = pair.b.map(id => names.get(id)).join(" / ");
    const start = group.startHole ?? 1;
    if (!Number.isInteger(start) || start < 1 || start > 18) return [];
    const sharedBall = ["Scramble", "Alternate Shot", "Chapman"].includes(comp.format);
    const teamFor = (ids: string[]) => teams?.rosters.find(roster => ids.every(id => roster.includes(id))) ?? null;
    const leftRoster = sharedBall ? teamFor(pair.a) : pair.a, rightRoster = sharedBall ? teamFor(pair.b) : pair.b;
    const needed = [...(leftRoster ?? []), ...(rightRoster ?? [])];
    const canNet = !!net && !!leftRoster && !!rightRoster && (!sharedBall || leftRoster !== rightRoster) && net.par.length === 18 && net.strokeIndex.length === 18 && needed.every(id => Number.isFinite(net.handicapById[id]));
    const modes: ("Gross" | "Net")[] = [...(comp.scoring !== "Net" ? ["Gross" as const] : []), ...(comp.scoring !== "Gross" && canNet ? ["Net" as const] : [])];
    return modes.flatMap(mode => {
    const course = net && { par: net.par, rating: net.rating, slope: net.slope, strokeIndex: net.strokeIndex };
    const strokes = mode === "Net" && course && net ? new Map(all.map(id => [id, strokesReceived(courseHandicap(net.handicapById[id], course, [0, 18]), course, [0, 18])])) : null;
    const teamStrokes = (ids: string[]) => mode === "Net" && sharedBall && course && net
      ? strokesReceived(courseHandicap(ids.reduce((sum, id) => sum + net.handicapById[id], 0) / ids.length, course, [0, 18]), course, [0, 18]) : null;
    const leftTeamStrokes = teamStrokes(leftRoster ?? []), rightTeamStrokes = teamStrokes(rightRoster ?? []);
    let lead = 0, played = 0;
    for (let countPlayed = 1; countPlayed <= 18; countPlayed++) {
      const hole = (start + countPlayed - 2) % 18 + 1;
      const adjusted = (id: string) => { const score = entry(id, hole); return score === null ? null : score - (sharedBall ? 0 : strokes?.get(id)?.[hole - 1] ?? 0); };
      const leftScores = pair.a.map(adjusted), rightScores = pair.b.map(adjusted);
      const sideScore = (scores: (number | null)[]) => {
        const entered = scores.filter((s): s is number => s !== null);
        if (sharedBall) return entered.length && new Set(entered).size === 1 ? entered[0] : null;
        return entered.length === scores.length ? Math.min(...entered) : null;
      };
      const l = sideScore(leftScores), r = sideScore(rightScores);
      if (l === null || r === null) break;
      const x = l - (leftTeamStrokes?.[hole - 1] ?? 0), y = r - (rightTeamStrokes?.[hole - 1] ?? 0);
      lead += x < y ? 1 : x > y ? -1 : 0;
      played = countPlayed;
      if (Math.abs(lead) > 18 - countPlayed) break;
    }
    if (!played) return [];
    const finished = played === 18 || Math.abs(lead) > 18 - played;
    const result = lead === 0 ? "AS" : finished && played < 18 ? `${Math.abs(lead)}&${18 - played}` : `${Math.abs(lead)} UP`;
    const leader = lead > 0 ? left : lead < 0 ? right : "";
    return [`${left} VS ${right}  ${mode === "Net" && sharedBall ? "EST NET" : mode.toUpperCase()}  ${leader ? leader + " " : ""}${result}  ${finished ? "F" : `THRU ${played}`}`];
    });
  });
}
