import type { WatchTeamBoards } from "./watchTeamBoards";
import type { CodeTournament } from "./codeTournaments.ts";
import type { League } from "./leagues.ts";
import { savedTripAsDraft, type SavedGolfTrip } from "./golfTripCreate.ts";
import type { GolfTripDraft } from "./golfTripDraft.ts";
import type { TripSetupSnapshot } from "./savedTripSetup.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import type { GolfMatchPreview } from "./golfTripPreviewFixture.ts";

/**
 * Watch codes (project_specs.md, "Feature: Watch codes"): what a spectator's phone is allowed to receive. Everything
 * here runs on the server before the reply leaves it: real profile ids become stand-ins ("p1", "p2"…), and codes,
 * emails, invite details, the destination, coordinates and travel plans are dropped.
 */

export interface SpectatorTrip { savedTrip: SavedGolfTrip; scoring: TripRoundScoring | null; setup: TripSetupSnapshot; draft: GolfTripDraft;
  /** The trip's location text for TV mode, only when the trip is Public (the directory already shows it then); otherwise none. */
  place?: string | null;
  /** This year's edition name (trip folders: "2027", "The Tenth"), shown under the trip's name on the in-app watch screen. Absent on older replies. */
  editionName?: string | null;
  /** The whole trip's leaderboard, matches and team score, worked out on the server like the trip's own Golf tab. Absent =
   *  only the shown round's hole scores (older replies, the live round sheet). */
  match?: GolfMatchPreview;
  /** Pairs standings and Counting Scores rounds, when the trip plays them (watchTeamBoards.ts). */
  boards?: WatchTeamBoards;
  /** Each team's chance of winning the trip (%), from Predict's saved odds. Absent = none saved, or Predict is off. */
  teamWin?: [number, number] }

/** A trip's location for watchers: its destination text when the trip is Public, else nothing (never coordinates). */
export function tripLivePlace(trip: Pick<SavedGolfTrip["trip"], "destination" | "live_visibility">): string | null {
  return trip.live_visibility === "public" ? trip.destination.trim() || null : null;
}
export type WatchView = { kind: "tournament"; tournament: CodeTournament } | { kind: "trip"; trip: SpectatorTrip } | { kind: "league"; league: League };

/** Replaces every real id in `value` with its stand-in (anywhere it appears: keys, values, nested). */
function swapIds<T>(value: T, ids: Map<string, string>): T {
  let text = JSON.stringify(value);
  for (const [real, stand] of ids) text = text.split(real).join(stand);
  return JSON.parse(text) as T;
}

/** Only competition display data belongs in the anonymous response, including nested keys. */
function publicSetupValues(values: Record<string, unknown>): Record<string, unknown> {
  const shown: Record<string, unknown> = {};
  const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
  for (const key of ["teamNames", "teamColors"]) if (Array.isArray(values[key])) shown[key] = values[key].filter(item => typeof item === "string" || item === null);
  for (const key of ["playerTotal", "dayCount"]) if (typeof values[key] === "number") shown[key] = values[key];
  // The team box's RETAIN number (project_specs.md "Balata Live website: the Board looks like the app's Board").
  if (values.teamTieBreaker === "retain") shown.teamTieBreaker = "retain";
  if (object(values.localCompetitionType)) shown.localCompetitionType = Object.fromEntries(["individual", "team"].filter(key => values.localCompetitionType && (typeof (values.localCompetitionType as Record<string, unknown>)[key] === "string" || (values.localCompetitionType as Record<string, unknown>)[key] === null)).map(key => [key, (values.localCompetitionType as Record<string, unknown>)[key]]));
  for (const key of ["compRounds", "roundsPerDay", "teamPicks"]) if (object(values[key])) shown[key] = Object.fromEntries(Object.entries(values[key]).filter(([index, value]) => /^\d+(?:-\d+)?$/.test(index) && (typeof value === "boolean" || typeof value === "number")));
  if (Array.isArray(values.submittedTeams) && values.submittedTeams.every(group => Array.isArray(group) && group.every(index => Number.isInteger(index) && index >= 0 && index < 64))) shown.submittedTeams = values.submittedTeams;
  if (object(values.compFormats)) shown.compFormats = Object.fromEntries(Object.entries(values.compFormats).filter(([key, value]) => /^\d+-\d+$/.test(key) && object(value)).map(([key, value]) => [key, Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([field, setting]) => ["players", "format", "matchType", "nassau", "pointsPerMatch", "scoring"].includes(field) && ["string", "number", "boolean"].includes(typeof setting) || field === "nassauPoints" && Array.isArray(setting) && setting.length === 3 && setting.every((point) => typeof point === "number" && Number.isFinite(point) && point >= 0)))]));
  return shown;
}

/** A tournament for spectators: players as p1, p2… (names and usernames kept); no join code, no organizer id, no Info PDF or tee sheets (players only). */
export function spectatorTournament(t: CodeTournament): CodeTournament {
  const ids = new Map(t.players.map((p, i) => [p.profileId, `p${i + 1}`]));
  // Info and the tee sheets are for players only.
  // Usernames stay (The Maroon Live, Step 2): tapping a name can open that person's profile, which follows their own privacy setting.
  const shown: CodeTournament = { ...t, code: "", organizer: "", infoPdf: null, attests: [], players: t.players.map((p) => ({ ...p })),
    rounds: t.rounds.map((r) => ({ ...r, teeSheet: null })) };
  delete shown.watchCode;
  return swapIds(shown, ids);
}

/**
 * A league for spectators (The Maroon Live, Step 3): players as p1, p2… with names, handicaps and scores; no join code,
 * no organizer id, no tee times (players only). Groups stay (with stand-in ids) so skins, pairs and the leaderboard add up.
 */
export function spectatorLeague(league: League, watchId: string): League {
  const ids = new Map<string, string>(league.players.map((p, i) => [p.profileId, `p${i + 1}`]));
  ids.set(league.id, watchId);
  const shown: League = { ...league, code: "", organizer: "", // The starting hole stays (it isn't private, and the live sheet needs it to show holes in playing order); the tee time goes.
    groups: league.groups.map((g) => ({ ...g, time: "" })) };
  delete (shown as Partial<League> & { watchCode?: string }).watchCode;
  return swapIds(shown, ids);
}

/**
 * A golf trip for spectators: only accepted players (name and the photo they show publicly), the rounds and courses,
 * the competition settings and one round's scores. `watchId` stands in for the trip id.
 */
/**
 * Which round a watcher sees (owner 2026-12-30: no clock, the page is a picture of the scores). `active` = the round
 * numbers that have a started group or a score in. The highest of those; when nothing has started, the trip's first
 * round (its groups and tee times). null = the trip has no rounds.
 */
export function watchRoundNumber(rounds: { roundNumber: number }[], active: number[]): number | null {
  const numbers = rounds.map((r) => r.roundNumber);
  if (!numbers.length) return null;
  const played = active.filter((n) => numbers.includes(n));
  return played.length ? Math.max(...played) : Math.min(...numbers);
}

/** When the group, or its first player, pressed Start round; nothing until then. */
function startOf(group: TripRoundScoring["groups"][number]): { startedAt?: string } {
  const at = group.startedAt ?? group.players.find((player) => player.startedAt)?.startedAt;
  return at ? { startedAt: at } : {};
}

export function spectatorTrip(trip: SavedGolfTrip, scoring: TripRoundScoring | null, setup: TripSetupSnapshot, watchId: string, match?: GolfMatchPreview, boards?: WatchTeamBoards): SpectatorTrip {
  const accepted = trip.members.filter((m) => m.invitationStatus === "accepted" && m.profileId);
  const ids = new Map<string, string>(accepted.map((m, i) => [m.profileId as string, `p${i + 1}`]));
  trip.members.forEach((m, i) => { ids.set(m.id, `m${i + 1}`); if (m.withdrawnProfileId) ids.set(m.withdrawnProfileId, `w${i + 1}`); });
  ids.set(trip.trip.id, watchId);
  const t = trip.trip;
  const savedTrip: SavedGolfTrip = {
    trip: { id: t.id, name: t.name, destination: "", start_date: t.start_date, end_date: t.end_date, expected_traveler_count: null, golf_days: t.golf_days,
      planned_rounds: t.planned_rounds, includes_tournament: t.includes_tournament, lodging_plan: "undecided", flight_plan: "undecided", transportation_plan: "undecided",
      tournament_id: null, status: t.status, created_by: "" },
    members: accepted.map((m) => ({ id: m.id, profileId: m.profileId, displayName: m.displayName, email: null, role: m.role, invitationStatus: "accepted", username: m.username ?? null, avatarUrl: m.avatarUrl ?? null })),
    rounds: trip.rounds.map((r) => ({ roundNumber: r.roundNumber, dayNumber: r.dayNumber, playDate: r.playDate, courseName: r.courseName })),
  };
  const draft: GolfTripDraft = { ...savedTripAsDraft(savedTrip), destination: "", yourName: "", yourEmail: "" };
  delete draft.destinationLatitude; delete draft.destinationLongitude;
  // Public settings are an explicit allowlist, not the member settings snapshot.
  const publicSetup: TripSetupSnapshot = { available: setup.available, revision: 0,
    basis: { startDate: savedTrip.trip.start_date, endDate: savedTrip.trip.end_date, rounds: savedTrip.rounds },
    values: publicSetupValues(setup.values) };
  const acceptedIds = new Set(accepted.map(member => member.profileId));
  const publicScoring: TripRoundScoring | null = scoring ? {
    roundId: watchId + "-round-" + scoring.roundNumber, roundNumber: scoring.roundNumber,
    pars: scoring.pars ? { pars: scoring.pars.pars, source: scoring.pars.source, courseName: scoring.pars.courseName, courseRef: null, tee: null, confirmedBy: null, confirmedAt: null, lockedAt: scoring.pars.lockedAt } : null,
    groups: scoring.groups.map((group, index) => ({ id: watchId + "-group-" + (index + 1), groupNumber: group.groupNumber ?? index + 1,
      lockedAt: group.lockedAt ?? null, startHole: group.startHole, ...startOf(group),
      players: group.players.filter(player => acceptedIds.has(player.profileId)).map(player => ({
        profileId: player.profileId, displayName: accepted.find(member => member.profileId === player.profileId)!.displayName,
        playOrder: player.playOrder, side: player.side ?? null, submittedAt: player.submittedAt ?? null,
        attesterProfileId: acceptedIds.has(player.attesterProfileId) ? player.attesterProfileId : null,
      })) })),
    entries: scoring.entries.filter(entry => acceptedIds.has(entry.scoredProfileId) && acceptedIds.has(entry.enteredByProfileId)).map(entry => ({
      scoredProfileId: entry.scoredProfileId, enteredByProfileId: entry.enteredByProfileId, hole: entry.hole, strokes: entry.strokes,
      putts: entry.putts ?? null, fairway: entry.fairway ?? null, green: entry.green ?? null,
      penaltyFairway: entry.penaltyFairway ?? false, penaltyGreen: entry.penaltyGreen ?? false, clientUpdatedAt: "", version: 1,
    })),
  } : null;
  return swapIds({ savedTrip, scoring: publicScoring, setup: publicSetup, draft, ...(match ? { match } : {}), ...(boards?.pairs || boards?.counting ? { boards } : {}) }, ids);
}
