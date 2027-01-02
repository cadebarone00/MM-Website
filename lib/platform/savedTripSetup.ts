/** Old trips' Round Robin results (Round Robin removed 2026-12-06): still accepted so saved setups keep validating; never shown. */
function validRoundRobinResults(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return Object.keys(v).every(key => ["roster", "outcomes"].includes(key)) && typeof v.roster === "string" && v.roster.length <= 16000
    && !!v.outcomes && typeof v.outcomes === "object" && !Array.isArray(v.outcomes) && Object.keys(v.outcomes).length <= 2016
    && Object.entries(v.outcomes).every(([key, result]) => key.length <= 300 && ["home", "away", "tie"].includes(String(result)));
}
import { COURSE_SHORT_NAME_MAX } from "./courseShortName";
import { draftScheduleError } from "./draftSchedule";
import { validBoxes, validStartedBoxes } from "./matchSelectionBoxes";
import { MAX_PIN_SETTERS, PROFILE_ID } from "./tripGpsScoring";
import type { SavedGolfTrip } from "./golfTripCreate";

export type SetupValues = Record<string, unknown>;
export type SetupBasis = { startDate: string; endDate: string; rounds: SavedGolfTrip["rounds"] };
export type TripSetupSnapshot = { values: SetupValues; revision: number; basis: SetupBasis; available: boolean };
export function setupForViewer(snapshot: TripSetupSnapshot, organizer: boolean): TripSetupSnapshot {
  if (organizer) return snapshot;
  const values = Object.fromEntries(Object.entries(snapshot.values).filter(([key]) => !["pastTrips", "yardageCorrections"].includes(key)));
  return { ...snapshot, values };
}
export const setupEncode = (_key: string, value: unknown) => value instanceof Set ? { $set: [...value] } : value;
export const setupDecode = (_key: string, value: unknown) => value && typeof value === "object" && Array.isArray((value as { $set?: unknown }).$set) ? new Set((value as { $set: unknown[] }).$set) : value;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export const datePlus = (date: string, days: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const dayDifference = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
const fields = new Set("gpsScoring gpsRequiredRounds gpsOnRounds teamRetains teamTieWinner indiTieWinner daysStarted daysEnded teamWinBy teamWinCount teamsSaved allowSittingOut pastTrips scoringFieldsOff playerTotal localCompetitionType competitionTypeParked lockedComp teamChoiceSaved typePlayers teamNames teamColors teamPicks teamTotalChoice unevenTeams unevenSizes teamTie teamSelection draftDate draftTime draftType draftMethod draftCaptains matchSelectionResults completedMatchDrafts submittedTeams gameSettings dayCount roundsPerDay arrivalShift pickedCourses yardageCorrections roundTees compRounds indiRounds skinsOn skinsRounds driveRounds pinRounds skinsPlayers compFormats teeTimes roundRobinResults matchSelections matchPerRound allRoundsMatch teePlayers teeMatches slotCourseNames courseShortNames golfOnArrival golfOnDeparture playerStats inAppScoring predictSettings gameRounds skinsScoring unlockedRounds endedEarly roundStartHoles competitionParked matchSelectionBoxes startedMatchBoxes pairsMode roundStats lockedTeams longestDriveOn closestPinOn roundGroups teesAndPins pinSetters requireGpsScoring teamTieBreaker indiTieBreaker compStarted compEnded roundsFinal groupSizes".split(" "));
const bools = new Set("teamsSaved allowSittingOut teamChoiceSaved unevenTeams skinsOn matchPerRound golfOnArrival golfOnDeparture playerStats inAppScoring longestDriveOn closestPinOn requireGpsScoring gpsScoring compStarted compEnded".split(" "));
const arrays = new Set("completedMatchDrafts pastTrips teamNames teamColors unevenSizes pinSetters".split(" "));
const records = new Set("gpsRequiredRounds gpsOnRounds daysStarted daysEnded matchSelectionResults draftCaptains scoringFieldsOff typePlayers teamPicks lockedComp roundsPerDay pickedCourses yardageCorrections roundTees compRounds indiRounds skinsRounds driveRounds pinRounds skinsPlayers compFormats teeTimes roundRobinResults matchSelections allRoundsMatch teePlayers teeMatches slotCourseNames courseShortNames gameSettings predictSettings gameRounds unlockedRounds endedEarly roundStartHoles competitionParked competitionTypeParked roundStats lockedTeams roundGroups roundsFinal groupSizes".split(" "));
const enums: Record<string, readonly unknown[]> = {
  pairsMode: ["match", "score"], teamWinBy: ["points", "strokes", "counting", "players"], skinsScoring: ["Gross", "Net"], teamTie: ["Retain", "Teams Tie", "Playoff"], teamSelection: [null, "Manual", "Draft", "Random"], draftType: ["Snake", "Straight"], draftMethod: ["Captain's Picks", "Duck Race"],
  // GPS scoring (2026-12-18): who saves the shared tee and pin markers.
  teesAndPins: ["setters", "own"],
  // Tie breaker (owner 2027-01-02): Retain (teams only: the team picked in teamRetains keeps the cup on a tie) or Manual
  // (the organizer picks the winner at End Trip Comp, or says it's a tie). The older choices (playoff, scorecard, tied)
  // are still accepted and read as Manual.
  teamTieBreaker: ["retain", "manual", "playoff", "scorecard", "tied"], indiTieBreaker: ["manual", "playoff", "scorecard", "tied"],
  // Retain: which team retains, by its place (0 or 1), so a renamed team keeps it. Manual: the organizer's answer at End
  // Trip Comp when the teams finished tied (a team's place, or "tie" = nobody won).
  teamRetains: [null, 0, 1], teamTieWinner: [null, 0, 1, "tie"],
};
const text = (value: unknown, max = 200): value is string => typeof value === "string" && value.length <= max;
const int = (value: unknown, min = 0, max = 64): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const mapOf = (value: unknown, check: (value: unknown) => boolean) => object(value) && Object.values(value).every(check);
const setOf = (value: unknown, check: (value: unknown) => boolean) => object(value) && Array.isArray(value.$set) && value.$set.every(check);
/** Players a trip can have (owner 2026-12-08: the builder's slider goes to 100; the server already took 100). */
export const MAX_TRIP_PLAYERS = 100;
export const FORMAT_NAMES = ["Singles", "Fourball", "Alternate Shot", "Chapman", "Scramble", "Shamble", "Stroke Play", "Stableford", "Counting Scores"] as const;
const formatNames: readonly string[] = FORMAT_NAMES;
const matchChoice = (value: unknown) => object(value) && [null, "Manual", "Match Draft", "Round Robin"].includes(value.method as never) && [null, "Response", "Ranks", "Randomized"].includes(value.draftType as never) && text(value.date, 10) && text(value.time, 5) && ["rankMinutes","putForwardMinutes","responseMinutes"].every(key=>value[key]===undefined || int(value[key],1,120));
const roundFormat = (value: unknown) => object(value) && int(value.players, 0, MAX_TRIP_PLAYERS) && typeof value.pointsPerMatch === "number" && value.pointsPerMatch >= 0 && value.pointsPerMatch <= 1000 && ["Match Play", "Stroke Play"].includes(String(value.matchType)) && typeof value.nassau === "boolean" && (value.nassauPoints === undefined || (Array.isArray(value.nassauPoints) && value.nassauPoints.length === 3 && value.nassauPoints.every((point) => typeof point === "number" && Number.isFinite(point) && point >= 0 && point <= 1000))) && ["Gross", "Net", "Both"].includes(String(value.scoring)) && formatNames.includes(String(value.format)) && (value.count === undefined || int(value.count, 1, MAX_TRIP_PLAYERS)) && (value.countBy === undefined || value.countBy === "strokes" || value.countBy === "stableford");
const tees = (value: unknown) => object(value) && (value.tee === null || text(value.tee)) && typeof value.perHole === "boolean" && mapOf(value.holeTees, entry => text(entry));
const nestedChecks: Record<string, (value: unknown) => boolean> = {
  roundRobinResults: validRoundRobinResults,
  teamNames: value => Array.isArray(value) && value.every(item => text(item, 120)),
  teamColors: value => Array.isArray(value) && value.every(item => item === null || text(item, 80)),
  unevenSizes: value => Array.isArray(value) && value.length === 2 && value.every(item => int(item, 1)),
  scoringFieldsOff: value => setOf(value, item => ["Opponent's score", "Putts", "Fairway", "Greens in regulation"].includes(String(item))),
  typePlayers: value => object(value) && setOf(value.individual, item => int(item, 0, MAX_TRIP_PLAYERS - 1)) && setOf(value.team, item => int(item, 0, MAX_TRIP_PLAYERS - 1)),
  lockedComp: value => object(value) && typeof value.individual === "boolean" && typeof value.team === "boolean",
  teamPicks: value => mapOf(value, item => int(item, 0, MAX_TRIP_PLAYERS - 1)),
  teeTimes: value => mapOf(value, item => Array.isArray(item) && item.every(time => time === "" || typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time))),
  // Each group's players, in tee time order (owner 2026-12-31): 1 to 5.
  groupSizes: value => mapOf(value, item => Array.isArray(item) && item.length <= 64 && item.every(size => int(size, 1, 5))),
  slotCourseNames: value => mapOf(value, item => text(item)),
  // Organizer short names for lock screens / Live Activities, by full course name: non-blank, at most
  // COURSE_SHORT_NAME_MAX letters, for at most 64 courses with names up to 200.
  courseShortNames: value => object(value) && Object.keys(value).length <= 64 && Object.keys(value).every(name => name.length <= 200) && Object.values(value).every(item => text(item, COURSE_SHORT_NAME_MAX) && item.trim() !== ""),
  compRounds: value => mapOf(value, item => typeof item === "boolean"),
  // Individual comp per round (owner 2026-12-29): slot key → false = doesn't count for the Individual; missing = counts.
  // Require GPS per round (owner 2026-12-30): slot key → true = shots are needed on every hole before submitting.
  gpsRequiredRounds: value => mapOf(value, item => typeof item === "boolean"),
  // GPS per round (owner 2027-01-02): slot key -> true = this round has GPS Scoring. Empty or missing = every covered round.
  gpsOnRounds: value => mapOf(value, item => typeof item === "boolean"),
  indiRounds: value => mapOf(value, item => typeof item === "boolean"),
  skinsRounds: value => mapOf(value, item => typeof item === "boolean"),
  driveRounds: value => mapOf(value, item => typeof item === "boolean"),
  pinRounds: value => mapOf(value, item => typeof item === "boolean"),
  // Group pairings (owner 2026-12-16): how each Counting Scores round sets its tee groups.
  roundGroups: value => mapOf(value, item => ["Random", "Standings", "Organizer", "Captains", "Players"].includes(item as string)),
  // Start round: rounds the organizer unlocked after a group started ("Unlock to edit"); true until "Lock again".
  unlockedRounds: value => mapOf(value, item => typeof item === "boolean"),
  // Round Moments Step 5b: "End round early -> Count it as is" (by round slot key): unfinished matches go to the leader.
  endedEarly: value => mapOf(value, item => typeof item === "boolean"),
  // Finish Round (owner 2026-12-31), by round slot key: the organizer made the round official; false / absent = not yet, or reopened.
  roundsFinal: value => mapOf(value, item => typeof item === "boolean"),
  // The organizer's Start Day / End Day flips, by golf day (owner 2027-01-01, lib/platform/tripFlow.ts).
  daysStarted: value => mapOf(value, item => typeof item === "boolean"),
  daysEnded: value => mapOf(value, item => typeof item === "boolean"),
  // Stats per round (owner 2026-12-09): round number → false (stats off); a round not listed has stats.
  roundStats: value => mapOf(value, item => item === false),
  // Golf Schedule → a round → Starting hole (2026-11-29): the whole round tees off there. Any hole 1 to 18 (owner
  // 2026-12-30: Hole 1, Hole 10 or a Shotgun hole).
  roundStartHoles: value => mapOf(value, item => int(item, 1, 18)),
  skinsPlayers: value => mapOf(value, item => setOf(item, player => int(player, 0, MAX_TRIP_PLAYERS - 1))),
  compFormats: value => mapOf(value, roundFormat),
  matchSelections: value => mapOf(value, matchChoice), allRoundsMatch: matchChoice,
  // Match Selection boxes (2026-12-05 spec): the organizer's boxes, and the server-written list of boxes that started.
  matchSelectionBoxes: validBoxes, startedMatchBoxes: validStartedBoxes,
  roundTees: value => mapOf(value, tees),
  pickedCourses: value => mapOf(value, item => object(item) && text(item.name) && (item.ref === undefined || text(item.ref, 300)) && (item.place === undefined || text(item.place))),
  teePlayers: value => mapOf(value, groups => mapOf(groups, players => Array.isArray(players) && players.length <= 4 && players.every(player => int(player, 0, MAX_TRIP_PLAYERS - 1)))),
  teeMatches: value => mapOf(value, groups => mapOf(groups, match => object(match) && [match.a, match.b].every(side => Array.isArray(side) && side.length <= 4 && side.every(player => player === null || int(player, 0, MAX_TRIP_PLAYERS - 1))))),
  pastTrips: value => Array.isArray(value) && value.every(trip => object(trip) && text(trip.id) && text(trip.name) && text(trip.place) && text(trip.arrival, 10) && text(trip.departure, 10) && Array.isArray(trip.players) && trip.players.every(player => text(player, 120)) && Array.isArray(trip.rounds) && trip.rounds.every(round => object(round) && text(round.id) && int(round.number, 1, 62) && (round.date === null || text(round.date, 10)) && object(round.course) && text(round.course.name) && text(round.course.place) && mapOf(round.scores, score => int(score, 1, 500)))),
  yardageCorrections: value => mapOf(value, entries => Array.isArray(entries) && entries.every(entry => object(entry) && text(entry.at) && text(entry.reason, 2000) && tees(entry.before) && tees(entry.after) && Array.isArray(entry.affectedCards) && entry.affectedCards.every(card => text(card)))),
  predictSettings: value => object(value) && typeof value.on === "boolean" && Array.isArray(value.off) && value.off.every(item => text(item, 80)),
  // Trip Settings → Competition Off (2026-12-01): the competition switches, parked until it's turned On again.
  // Only those fields, each checked by the same rules as when it's live.
  competitionParked: value => object(value) && Object.keys(value).every(key => ["localCompetitionType", "competitionTypeParked", "skinsOn", "gameRounds", "predictSettings"].includes(key)) && validSetup(value),
  competitionTypeParked: value => object(value) && Object.keys(value).every(key => ["team", "individual"].includes(key)) && (value.team === undefined || [null, "2 Teams", "Pairs", "3-Ball", "4-Ball"].includes(value.team as never)) && (value.individual === undefined || [null, "Stroke Play", "Points Based", "Stableford", "Match Play"].includes(value.individual as never)),
  // Organizer → Games: Play game ids per round number.
  gameRounds: value => mapOf(value, ids => Array.isArray(ids) && ids.length <= 20 && ids.every(id => text(id, 20))),
};
function safeJson(value: unknown, depth = 0, field = ""): boolean {
  if (depth > 12) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= (field === "roster" ? 16000 : 4000);
  if (typeof value === "number") return Number.isFinite(value) && Math.abs(value) <= 1_000_000;
  if (Array.isArray(value)) return value.length <= 2000 && value.every(item => safeJson(item, depth + 1));
  return object(value) && Object.keys(value).length <= (field === "outcomes" ? 2048 : 2000) && Object.entries(value).every(([key, item]) => !["__proto__", "constructor", "prototype"].includes(key) && safeJson(item, depth + 1, key));
}
/** Bounded, whitelisted presentation configuration. Never accepts score overrides. Profile ids are accepted only in lockedTeams, draftCaptains and pinSetters, each UUID-checked. */
export function validSetup(value: unknown): value is SetupValues {
  if (!object(value) || JSON.stringify(value).length > 262144 || !safeJson(value)) return false;
  for (const [key, item] of Object.entries(value)) {
    if (nestedChecks[key] && !nestedChecks[key](item)) return false;
    if (!fields.has(key) || (bools.has(key) && typeof item !== "boolean") || (arrays.has(key) && !Array.isArray(item)) || (records.has(key) && !object(item))) return false;
    if (key in enums && !enums[key].includes(item)) return false;
    if (["draftDate", "draftTime"].includes(key) && typeof item !== "string") return false;
    if (key === "draftDate" && item !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(String(item))) return false;
    if (key === "draftTime" && item !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(item))) return false;
    if (["playerTotal", "dayCount", "arrivalShift"].includes(key) && !Number.isInteger(item)) return false;
    // Manual individual tie (owner 2027-01-02): the player the organizer picked (profile id), "tie" = co-champions.
    if (key === "indiTieWinner" && !(item === null || item === "tie" || (typeof item === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item)))) return false;
    if (key === "playerTotal" && (Number(item) < 1 || Number(item) > MAX_TRIP_PLAYERS)) return false;
    if (key === "dayCount" && (Number(item) < 1 || Number(item) > 31)) return false;
    if (key === "arrivalShift" && Math.abs(Number(item)) > 3660) return false;
    if (key === "localCompetitionType" && (!object(item) || ![null, "Stroke Play", "Points Based", "Stableford", "Match Play"].includes(item.individual as never) || ![null, "2 Teams", "Pairs", "3-Ball", "4-Ball"].includes(item.team as never))) return false;
    // Lock Teams (owner 2026-12-13): who was on which team when the teams last locked (profile id → team number). The server sets it.
    if (key === "lockedTeams" && !Object.entries(item as SetupValues).every(([id, team]) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) && Number.isInteger(team) && Number(team) >= 0 && Number(team) < 64)) return false;
    // Team Draft captains: team number ("0" = Team A) → the captain's account (profile id).
    if (key === "draftCaptains" && !Object.entries(item as SetupValues).every(([team, id]) => /^([0-9]|[1-5][0-9]|6[0-3])$/.test(team) && typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) return false;
    // GPS scoring pin setters: up to MAX_PIN_SETTERS different accounts (profile ids).
    if (key === "pinSetters" && !((item as unknown[]).length <= MAX_PIN_SETTERS && new Set(item as unknown[]).size === (item as unknown[]).length && (item as unknown[]).every(id => typeof id === "string" && PROFILE_ID.test(id)))) return false;
    // Match Selection results (saved by the server when a round finishes): round key → per match, Team A's and Team B's
    // players as member positions; completedMatchDrafts: the round keys that are done.
    if (key === "completedMatchDrafts" && !(item as unknown[]).every(round => typeof round === "string" && /^[0-9]{1,2}-[0-9]$/.test(round))) return false;
    if (key === "matchSelectionResults" && !Object.entries(item as SetupValues).every(([round, matches]) => /^[0-9]{1,2}-[0-9]$/.test(round) && Array.isArray(matches)
      && matches.every(match => object(match) && [match.a, match.b].every(side => Array.isArray(side) && side.length <= 4 && side.every(player => Number.isInteger(player) && player >= 0 && player < 64))))) return false;
    if (key === "submittedTeams" && item !== null && (!Array.isArray(item) || !item.every(team => Array.isArray(team) && team.every(player => Number.isInteger(player) && player >= 0 && player < 64)))) return false;
    if (key === "teamWinCount" && !int(item, 1, 64)) return false;
    if (key === "teamTotalChoice" && item !== null && (!Number.isInteger(item) || Number(item) < 1 || Number(item) > 64)) return false;
    if (key === "roundsPerDay" && !Object.entries(item as SetupValues).every(([day, count]) => /^-?\d+$/.test(day) && [0, 1, 2].includes(count as number))) return false;
  }
  return !draftScheduleError(value);
}
export function initialSetup(trip: SavedGolfTrip): TripSetupSnapshot {
  const count = dayDifference(trip.trip.start_date, trip.trip.end_date) + 1;
  return { available: false, revision: 0, basis: { startDate: trip.trip.start_date, endDate: trip.trip.end_date, rounds: trip.rounds }, values: {
    dayCount: count, arrivalShift: 0, golfOnArrival: true, golfOnDeparture: true,
    roundsPerDay: Object.fromEntries(Array.from({ length: count }, (_, index) => [index, trip.rounds.filter(round => round.playDate === datePlus(trip.trip.start_date, index)).length])),
    playerTotal: Math.min(MAX_TRIP_PLAYERS, Math.max(1, trip.trip.expected_traveler_count ?? 1, trip.members.filter(member => member.invitationStatus === "accepted").length)),
    localCompetitionType: { individual: trip.trip.includes_tournament === "yes" ? "Stroke Play" : null, team: null },
    pastTrips: [],
  } };
}
/** Build canonical round changes from the same slot/date rules as the shared settings screen. */
/**
 * A saved round's golf day (1 = the first day with golf) from its saved day number, which counts trip days (setupPlan:
 * with no golf on arrival, the first golf day is saved as day 2). Settings' per-round keys ("<golf day index>-<slot>":
 * compFormats, compRounds, skins, tee times) count golf days, so turn a saved day number into this before making a key.
 */
export function golfDayNumber(dayNumber: number, values: { golfOnArrival?: unknown }): number {
  return dayNumber - (values.golfOnArrival === false ? 1 : 0);
}

export function setupPlan(trip: SavedGolfTrip, basis: SetupBasis, values: SetupValues) {
  if (!validSetup(values)) throw new Error("Invalid trip settings.");
  const capacity = Number(values.playerTotal ?? trip.trip.expected_traveler_count ?? 1);
  if (capacity < trip.members.filter(member => member.invitationStatus === "accepted").length) throw new Error("Remove a joined player before lowering the player count.");
  const arrival = datePlus(basis.startDate, Number(values.arrivalShift ?? 0));
  const dayCount = Number(values.dayCount ?? dayDifference(basis.startDate, basis.endDate) + 1);
  const departure = datePlus(arrival, dayCount - 1);
  const start = values.golfOnArrival === false ? 1 : 0;
  const days = Math.max(0, dayCount - start - (values.golfOnDeparture === false ? 1 : 0));
  const counts = values.roundsPerDay as Record<string, number> | undefined;
  const picks = values.pickedCourses as Record<string, { name?: string }> | undefined;
  const names = values.slotCourseNames as Record<string, string> | undefined;
  const rounds: SavedGolfTrip["rounds"] = [];
  for (let day = 0; day < days; day++) {
    const playDate = datePlus(arrival, day + start);
    const source = basis.rounds.filter(round => round.playDate === playDate);
    for (let slot = 0; slot < (counts?.[day] ?? source.length); slot++) {
      const key = `${day}-${slot}`;
      const courseName = picks?.[key]?.name ?? names?.[key] ?? source[slot]?.courseName ?? null;
      if (courseName !== null && (typeof courseName !== "string" || courseName.length > 200)) throw new Error("Keep course names under 200 characters.");
      rounds.push({ roundNumber: rounds.length + 1, dayNumber: day + start + 1, playDate, courseName: courseName === "Course TBD" ? null : courseName });
    }
  }
  if (rounds.length > 62) throw new Error("A trip can have at most 62 rounds.");
  return { arrival, departure, capacity, rounds };
}
