import { courseDisplayName } from "./courseDisplayName.ts";
import { ALL_STATS, holeRange, NO_STATS, STAT_TYPES, validStartHole, type HolesChoice, type PersonalRoundSetup, type RoundGuest, type RoundPlayer, type ScoringCourse, type TrackedStats } from "./personalRound.ts";
import type { GolfPresets } from "../profile/preferences.ts";
import { allowsDoubles, gameDef, hasBonuses, stakeUnit, type GameConfig, type GameId } from "./roundGames.ts";
import type { SideGames } from "./sideGames.ts";

/**
 * Play a round → round setup's rules, shared by the website (components/platform/PlayRound.tsx) and the Expo app
 * (mobile/), so both build the exact same round from the same choices (docs/architecture/app-first.md, rule 13).
 * Screens keep the typed text; this turns it into the PersonalRoundSetup the server starts.
 */

/** The setup's pages (owner layout 2026-11-21): round, players, game, review. */
export const SETUP_PAGES = ["round", "players", "game", "review"] as const;
export type SetupPage = typeof SETUP_PAGES[number];
export const PAGE_TITLES: Record<SetupPage, string> = { round: "Your round", players: "Who's playing?", game: "The game", review: "Ready to tee off?" };

/** The game picker's groups, as in the trip's New game sheet. */
export const GAME_GROUPS: { title: string; ids: GameId[] }[] = [
  { title: "Points games", ids: ["skins", "wolf", "daytona", "vegas", "sixes", "nines", "bbb", "stableford"] },
  // Best Ball left the list (owner 2026-12-01): Match Play → Pay Per Stroke covers it. Older Best Ball rounds still score.
  { title: "Match & stroke play", ids: ["stroke", "match", "nassau", "snake"] },
  { title: "Team formats (don't count toward handicap)", ids: ["scramble", "shamble", "alternate", "chapman"] },
];

/** Scramble / Shamble 2 v 2 with a bet (owner 2026-12-01): only with 4 players, when they're not one team. */
export const formatCompetes = (gameId: string | undefined, size: number, oneTeam: boolean | undefined) =>
  (gameId === "scramble" || gameId === "shamble") && size === 4 && !oneTeam;

/** A round has up to 5 players (host + friends + guests). */
export const MAX_ROUND_PLAYERS = 5;

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
/** A handicap typed in a box: −10 to 54, else none. */
export const handicapValue = (text: string) => { const n = Number.parseFloat(text); return Number.isFinite(n) && n >= -10 && n <= 54 ? n : null; };
export const holesChoiceLabel = (holes: HolesChoice) => holes === "18" ? "18 Holes" : holes === "front" ? "Front 9" : "Back 9";
/** "2–5 players", "2 or 4 players", "5 players". */
export const playersLabel = (sizes: number[]) => sizes.length === 1 ? `${sizes[0]} Players` : sizes.every((n, i) => i === 0 || n === sizes[i - 1] + 1) ? `${sizes[0]}–${sizes.at(-1)} Players` : `${sizes.slice(0, -1).join(", ")} Or ${sizes.at(-1)} Players`;
/** "+$15", "−$5", "+$2.50". */
export const money = (n: number) => `${n < 0 ? "−" : "+"}$${Math.abs(n) % 1 ? Math.abs(n).toFixed(2) : Math.abs(n)}`;
/** A $ amount typed in a box: over 0 and up to $10,000, to the cent; else 0 (no stake). */
export const dollars = (text: string) => { const n = Number.parseFloat(text); return Number.isFinite(n) && n > 0 && n <= 10000 ? Math.round(n * 100) / 100 : 0; };
/** What a $ box keeps from typing: digits and the dot. */
export const stakeText = (text: string) => text.replace(/[^0-9.]/g, "");

/** Everything the setup pages collect, as typed. */
export interface RoundSetupForm {
  course: ScoringCourse | null;
  tee: number;
  holes: HolesChoice;
  stats: boolean;
  countForHandicap: boolean;
  /** Comments & reactions on this live round (owner 2026-12-07); preloaded from Golf Settings. Missing = on. */
  engagement?: boolean;
  datePlayed: string;
  /** Future Play setup: absolute tee time and the organizer's selected time zone. */
  scheduledAt?: string | null;
  scheduleTimeZone?: string | null;
  players: RoundPlayer[];
  guests: RoundGuest[];
  myHandicap: string;
  gameId: GameId | "";
  net: boolean;
  allowance: number;
  birdiesDouble: boolean;
  eaglesTriple: boolean;
  carryovers: boolean;
  stake: string;
  nassau: [string, string, string];
  autoPress: boolean;
  /** Wolf: the leftover holes go to who's losing (owner 2026-11-30). Missing / false = keep the order. */
  wolfLosing?: boolean;
  /** Scramble / Shamble with 4 (owner 2026-12-01): one team of 4 instead of 2 v 2; and 2 v 2 won by match play. */
  oneTeam?: boolean;
  formatMatch?: boolean;
  /** Snake: 3-putts from each player's putts instead of tapping them (owner 2026-12-01). */
  snakeFromStats?: boolean;
  /** Match Play: pay per stroke (totals) instead of per match (owner 2026-12-01). */
  matchByStroke?: boolean;
  /** Nassau winner by stroke play instead of match play (owner 2026-12-01). */
  nassauStroke?: boolean;
  /** Stableford Change Points (owner 2026-12-01): on = use `stablefordPoints` (eagle+, birdie, par, bogey, double+). */
  changePoints?: boolean;
  stablefordPoints?: string[];
  /** Sixes: who partners the first player in each third (positions 1–3); missing = 1, 2, 3 (owner 2026-12-01). */
  sixesPairs?: number[];
  /** Vegas: pick the left pair on each hole instead of teams at the start (owner 2026-12-01). */
  vegasEachHole?: boolean;
  /** Playing order (owner 2026-12-01, setup → Order): account ids / guest ids, me included. Missing = the list order. */
  playerOrder?: string[];
  doubles: boolean;
  greenies: { on: boolean; value: string };
  longest: { on: boolean; value: string; holes: number[] | null };
  closest: { on: boolean; value: string; holes: number[] | null };
  teams: number[];
  rating: string;
  slope: string;
  /** 18 holes only: 1, 10 or a Shotgun hole, 1 to 18 (the app's setup page). Missing = 1. */
  startHole?: number;
  /** Which stats to track (the app's Stats switches). Missing = all four while stats is on (the website). */
  statsTracked?: TrackedStats;
  /** Who enters scores (owner 2026-11-30): the host (default) or everyone their own. */
  scoring?: "keeper" | "everyone";
  /** Team games (owner 2026-11-30): team names and the team money. */
  teamNames?: [string, string];
  teamBet?: TeamBetForm;
  /** GPS Scoring switch beside Stats (the app's setup, owner 2026-12-29). Missing = off. */
  gpsScoring?: boolean;
}

/** A fresh setup (today's date): stats on, counts toward handicap, carryovers and doubles on. */
export function emptyRoundSetupForm(datePlayed: string): RoundSetupForm {
  return {
    course: null, tee: 0, holes: "18", stats: true, countForHandicap: true, datePlayed, players: [], guests: [], myHandicap: "",
    gameId: "", net: false, allowance: 100, birdiesDouble: false, eaglesTriple: false, carryovers: true, stake: "", nassau: ["", "", ""],
    autoPress: false, doubles: true, greenies: { on: false, value: "" }, longest: { on: false, value: "", holes: null },
    closest: { on: false, value: "", holes: null }, teams: [], rating: "", slope: "",
  };
}

/**
 * A fresh setup filled in from my Golf Settings presets (the app). The usual tee is matched once the course loads
 * (usualTeeIndex); players, $ amounts and hole picks always start empty.
 */
export function roundSetupFormFromPresets(datePlayed: string, golf: GolfPresets): RoundSetupForm {
  const base = emptyRoundSetupForm(datePlayed);
  const anyStat = STAT_TYPES.some(({ id }) => golf.stats[id]);
  return {
    // Golf Settings is only Comments & reactions + Stats now (owner 2026-12-10): every round starts on 18 holes from hole 1,
    // always counts toward handicap, and starts with no game / side games. Older saved competition presets are ignored.
    ...base, holes: "18", startHole: 1, stats: anyStat, statsTracked: anyStat ? { ...golf.stats } : { ...NO_STATS }, engagement: golf.engagement,
  };
}

/** The course tee that matches my usual tee color ("Blue" -> "Blue Tees"), else the first. */
export function usualTeeIndex(tees: { name: string }[], usualTees: string): number {
  if (!usualTees) return 0;
  const at = tees.findIndex((t) => t.name.toLowerCase().split(/[^a-z]+/).includes(usualTees.toLowerCase()));
  return at < 0 ? 0 : at;
}

/** What the setup pages show and send, worked out from the form. */
export function buildRoundSetup(form: RoundSetupForm) {
  const { course, holes, players, guests } = form;
  // A built scorecard has no tees on file: an optional rating / slope from the course's own card lets the round count.
  const ratingValue = Number.parseFloat(form.rating), slopeValue = Number.parseInt(form.slope, 10);
  const customTee = ratingValue >= 20 && ratingValue <= 90 && slopeValue >= 55 && slopeValue <= 155 ? { name: "From the scorecard", rating: ratingValue, slope: slopeValue } : null;
  const listed = course?.custom ? null : course?.tees[form.tee];
  const chosenTee = course?.custom ? customTee : listed ? { name: listed.name, rating: listed.rating, slope: listed.slope } : null;
  const rated = chosenTee?.rating != null && chosenTee.slope != null;
  const size = players.length + guests.length + 1;
  const def = form.gameId ? gameDef(form.gameId) : null;
  const fits = !def || def.players.includes(size);
  const teamOf = (i: number) => form.teams[i] ?? (i < size / 2 ? 0 : 1);
  // Teams are picked in the list order (me, players, guests); the round plays in `playerOrder`, so line them up with it.
  const listKeys = [null as string | null, ...form.players.map((pl) => pl.profileId ?? null), ...form.guests.map((g) => g.id)];
  const orderedTeams = (teams: number[]): number[] => {
    if (!form.playerOrder?.length) return teams;
    const meKey = form.playerOrder.find((k) => !listKeys.includes(k)) ?? null;
    const keys = listKeys.map((k, i) => (i === 0 ? meKey : k));
    const seq = [...form.playerOrder.filter((k) => keys.includes(k)), ...keys.filter((k): k is string => !!k && !form.playerOrder!.includes(k))];
    return seq.length === teams.length ? seq.map((k) => teams[keys.indexOf(k)]) : teams;
  };
  const teamFormat = def?.teamFormat ?? false;
  const names = ["You", ...players.map((p) => p.name), ...guests.map((g) => g.name)];
  const handicapNote = teamFormat ? "Team formats can't count toward a handicap"
    : !rated ? course?.custom ? "Add the course rating and slope for it to count" : "This tee has no rating, so it won't count" : holes !== "18" ? "9-hole rounds are saved but don't count yet" : "Counts once you submit";
  const nassauStakes = form.nassau.map(dollars) as [number, number, number];
  const game: GameConfig | null = def ? {
    id: def.id, net: def.id !== "balata_press" && form.net && !def.teamFormat, birdiesDouble: hasBonuses(def.id) && form.birdiesDouble,
    ...(hasBonuses(def.id) && form.eaglesTriple ? { eaglesTriple: true } : {}),
    ...(form.net && !def.teamFormat && form.allowance !== 100 ? { allowance: form.allowance } : {}),
    ...(def.id === "skins" && !form.carryovers ? { carryovers: false } : {}),
    // Every game uses its own money (owner 2026-11-30: Vegas $ per point, Best Ball $ per stroke…); team games add their names.
    ...(def.teams ? teamGameFields(form.teamNames, undefined) : {}),
    ...(def.id === "balata_press" ? {} : def.id === "nassau" ? (nassauStakes.some(Boolean) ? { nassauStakes } : {}) : def.id === "bbb" ? (nassauStakes.some(Boolean) ? { bbbStakes: nassauStakes } : {}) : dollars(form.stake) && (!def.teamFormat || formatCompetes(def.id, size, form.oneTeam)) ? { stake: dollars(form.stake) } : {}),
    ...(def.id === "nassau" && form.autoPress && !form.nassauStroke ? { autoPress: true } : {}),
    ...(def.id === "nassau" && form.nassauStroke ? { nassauScoring: "stroke" as const } : {}),
    ...(def.id === "match" && form.matchByStroke ? { matchPay: "stroke" as const } : {}),
    ...(def.id === "snake" && form.snakeFromStats ? { snakeTrack: "stats" as const } : {}),
    ...(def.id === "wolf" && form.wolfLosing ? { wolfLast: "losing" as const } : {}),
    ...(def.id === "vegas" && form.vegasEachHole ? { vegasTeams: "hole" as const } : {}),
    ...(def.id === "sixes" ? sixesFields(form.sixesPairs, form.carryovers) : {}),
    ...(def.id === "stableford" && form.changePoints ? { stablefordPoints: stablefordPointValues(form.stablefordPoints) } : {}),
    ...(allowsDoubles(def.id) && form.doubles ? { doubles: true } : {}),
    ...(def.teams ? { teams: (def.id === "scramble" || def.id === "shamble") && (size !== 4 || form.oneTeam) ? names.map(() => 0) : orderedTeams(names.map((_, i) => teamOf(i))) } : {}),
    ...(formatCompetes(def.id, size, form.oneTeam) && form.formatMatch ? { formatWinner: "match" as const } : {}),
  } : null;
  const holesOfPar = (pars: number[]) => course ? course.par.flatMap((p, i) => pars.includes(p) && i >= holeRange(holes)[0] && i < holeRange(holes)[1] ? [i + 1] : []) : [];
  const longestHoles = form.longest.holes ?? holesOfPar([5]);
  const closestHoles = form.closest.holes ?? holesOfPar([3]);
  const sideGames: SideGames = {
    ...(form.greenies.on ? { greenies: { value: dollars(form.greenies.value) } } : {}),
    ...(form.longest.on && longestHoles.length ? { longestDrive: { value: dollars(form.longest.value), holes: longestHoles } } : {}),
    ...(form.closest.on && closestHoles.length ? { closestPin: { value: dollars(form.closest.value), holes: closestHoles } } : {}),
  };
  const tracked = form.stats ? form.statsTracked ?? ALL_STATS : NO_STATS;
  const statsOn = STAT_TYPES.some(({ id }) => tracked[id]);
  const allStats = STAT_TYPES.every(({ id }) => tracked[id]);
  const setup: PersonalRoundSetup | null = course ? { course, tee: chosenTee, holes, stats: statsOn, countForHandicap: !teamFormat, datePlayed: form.datePlayed, players,
    myHandicap: handicapValue(form.myHandicap), game, ...(guests.length ? { guests } : {}), ...(statsOn ? { playerStats: true } : {}),
    ...(statsOn && !allStats ? { statsTracked: { ...tracked } } : {}), ...(holes === "18" && validStartHole(form.startHole) && form.startHole !== 1 ? { startHole: form.startHole } : {}),
    ...(Object.keys(sideGames).length ? { sideGames } : {}), ...(form.scoring === "everyone" ? { scoring: "everyone" as const } : {}),
    ...(form.playerOrder?.length ? { playerOrder: [...form.playerOrder] } : {}), ...(form.engagement === false ? { engagement: false } : {}),
    ...(form.gpsScoring ? { gpsScoring: true } : {}) } : null;
  const canNext = (page: SetupPage) => page === "round" ? Boolean(course) : page === "game" ? fits : true;
  return { setup, game, def, size, fits, names, teamOf, teamFormat, chosenTee, rated, handicapNote, longestHoles, closestHoles, canNext };
}

/** The Review page's lines ("Course", "Round", "Players", "Game", "Side games"), worded as on the website. */
export function reviewLines(form: RoundSetupForm, built: ReturnType<typeof buildRoundSetup>): { label: string; value: string }[] {
  const { setup, def, game, chosenTee, names } = built;
  if (!setup) return [];
  const lines = [
    { label: "Course", value: `${courseDisplayName(setup.course.name)}${chosenTee ? ` · ${chosenTee.name}` : ""}` },
    { label: "Round", value: [holesChoiceLabel(form.holes), new Date(`${form.datePlayed}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }), setup.stats ? "Stats on" : null, setup.startHole && setup.startHole !== 1 ? `Start on ${setup.startHole}` : null, setup.countForHandicap ? "Counts" : "Practice"].filter(Boolean).join(" · ") },
    { label: "Players", value: names.join(", ") },
    { label: "Game", value: def ? [def.name, game?.stake ? `${money(game.stake).slice(1)} per ${game.matchPay === "stroke" ? "stroke" : stakeUnit(def.id)}` : null, game?.nassauStakes ? `$${game.nassauStakes.join(" / $")}` : null, game?.bbbStakes ? `$${game.bbbStakes.join(" / $")}` : null,
      game?.autoPress ? "presses" : null, game?.nassauScoring === "stroke" ? "stroke play" : null, game?.birdiesDouble ? "birdies ×2" : null, game?.eaglesTriple ? "eagles ×3" : null, game?.carryovers === false ? "no carryovers" : null, game?.doubles ? "doubles" : null, game?.wolfLast === "losing" ? "last holes: who's losing" : null, game?.vegasTeams === "hole" ? "teams each hole" : null, game?.id === "sixes" && game.sixesPairs ? "partners picked" : null, game?.stablefordPoints ? `points ${game.stablefordPoints.join("/")}` : null,
      game?.net ? `net ${form.allowance}%` : null].filter(Boolean).join(" · ") : "Just keeping score" },
  ];
  const side = setup.sideGames;
  if (side) lines.push({ label: "Side games", value: [
    side.greenies ? `Greenies${side.greenies.value ? ` $${side.greenies.value}` : ""}` : null,
    side.longestDrive ? `Longest drive${side.longestDrive.value ? ` $${side.longestDrive.value}` : ""} (${side.longestDrive.holes.join(", ")})` : null,
    side.closestPin ? `Closest to the pin${side.closestPin.value ? ` $${side.closestPin.value}` : ""} (${side.closestPin.holes.join(", ")})` : null,
  ].filter(Boolean).join(" · ") });
  return lines;
}

/** What starting the round says when the server says no (website SetupStep.start). "signed_out" = show the sign-in link. */
export function startErrorMessage(code: string | undefined, message: string | undefined): string {
  if (code === "signed_out") return "signed_out";
  return message ?? (code === "offline" ? "No connection. Check your internet and try again." : "Couldn't start the round. Try again.");
}

/** Round settings → Change game (host, mid-round): the new game keeps net and birdies-double where the new game allows them. */
export function changedGame(setup: PersonalRoundSetup, gameId: GameId | ""): PersonalRoundSetup {
  const next = gameId ? gameDef(gameId) : null;
  return { ...setup, game: next ? { id: next.id, net: !next.teamFormat && (setup.game?.net ?? false), birdiesDouble: hasBonuses(next.id) && (setup.game?.birdiesDouble ?? false) } : null };
}

/**
 * Change game mid-round with its stakes (owner 2026-11-30): `stake` = $ per skin / point / stroke / match, or for Nassau
 * the front / back / overall amounts. Blank or 0 = no money. Team games keep the old teams when there were some.
 */
export function changedGameWithStakes(setup: PersonalRoundSetup, gameId: GameId, stake: string, nassau: [string, string, string], startAt?: number,
  team?: { teams: number[]; teamNames: [string, string] }, options?: GameOptions): PersonalRoundSetup {
  const next = withGameStart(changedGame(setup, gameId), setup, startAt);
  if (!next.game) return next;
  const def = gameDef(gameId);
  if (options) next.game = { ...next.game, ...gameOptionFields(gameId, options) };
  // Team games (owner 2026-11-30): the teams and names from Change game (the old teams if none given), plus the game's own money.
  const teams = def.teams ? team?.teams ?? setup.game?.teams : undefined;
  return { ...next, game: {
    ...next.game,
    ...(teams ? { teams } : {}),
    ...(def.teams ? teamGameFields(team?.teamNames ?? setup.game?.teamNames, undefined) : {}),
    ...stakeFields(gameId, stake, nassau),
  } };
}

/** The game's money from the boxes: Nassau's three, BBB's three, or the one stake. Blank or 0 = no money. */
export function stakeFields(gameId: GameId, stake: string, nassau: [string, string, string]): Pick<GameConfig, "stake" | "nassauStakes" | "bbbStakes"> {
  const three = nassau.map(dollars) as [number, number, number];
  if (gameId === "nassau") return three.some(Boolean) ? { nassauStakes: three } : {};
  if (gameId === "bbb") return three.some(Boolean) ? { bbbStakes: three } : {};
  return dollars(stake) ? { stake: dollars(stake) } : {};
}

/**
 * A whole game from Play's options panel (owner 2026-12-02: trip games are set up exactly like Play). `team` = the
 * teams in player order (team games only).
 */
export function gameConfigFrom(gameId: GameId, options: GameOptions, stake: string, nassau: [string, string, string], team?: { teams: number[]; teamNames: [string, string] }): GameConfig {
  const def = gameDef(gameId);
  return {
    id: gameId, net: false, birdiesDouble: false, ...gameOptionFields(gameId, options),
    ...(def.teams && team ? { teams: team.teams, ...teamGameFields(team.teamNames, undefined) } : {}),
    ...stakeFields(gameId, stake, nassau),
  };
}

/** A saved game back into the panel's boxes (Edit): its options, money and teams. */
export function gameFormOf(game: GameConfig, size: number): { options: GameOptions; stake: string; nassau: [string, string, string]; teams: number[]; teamNames: [string, string] } {
  const text = (n?: number) => (n ? String(n) : "");
  const three = game.nassauStakes ?? game.bbbStakes;
  return { options: gameOptionsOf(game, game.id), stake: text(game.stake), nassau: [text(three?.[0]), text(three?.[1]), text(three?.[2])],
    teams: game.teams?.length === size ? game.teams : Array.from({ length: size }, (_, i) => (i < size / 2 ? 0 : 1)), teamNames: game.teamNames ?? ["", ""] };
}

/** A game's options in Change/Edit Game (owner 2026-11-30), the same ones Play setup has. */
/** Standard Stableford points, as typed in Change Points: eagle or better, birdie, par, bogey, double or worse. */
export const STANDARD_STABLEFORD = ["4", "3", "2", "1", "0"];
/** Change Points boxes → numbers (a blank or odd box keeps the standard value; −9 to 20). */
export function stablefordPointValues(typed: string[] | undefined): number[] {
  return STANDARD_STABLEFORD.map((fallback, i) => {
    const n = Number.parseInt(typed?.[i] ?? "", 10);
    return Number.isInteger(n) && n >= -9 && n <= 20 ? n : Number(fallback);
  });
}

export interface GameOptions { net: boolean; allowance: number; birdiesDouble: boolean; eaglesTriple: boolean; carryovers: boolean; doubles: boolean; autoPress: boolean; wolfLosing: boolean; vegasEachHole: boolean; sixesPairs: number[]; changePoints: boolean; stablefordPoints: string[]; nassauStroke: boolean; matchByStroke: boolean; snakeFromStats: boolean; oneTeam: boolean; formatMatch: boolean }

/** Sixes config fields: the thirds' partners (only when not the default 1, 2, 3) and carryovers off. */
function sixesFields(pairs: number[] | undefined, carryovers: boolean): Partial<GameConfig> {
  const clean = [0, 1, 2].map((t) => ([1, 2, 3].includes(pairs?.[t] ?? 0) ? pairs![t] : t + 1));
  return { ...(clean.join() !== "1,2,3" ? { sixesPairs: clean } : {}), ...(!carryovers ? { carryovers: false } : {}) };
}

/** The options to start editing with: the current game's, or the defaults (net carries over from the current game). */
export function gameOptionsOf(game: GameConfig | null | undefined, gameId: GameId): GameOptions {
  const same = game?.id === gameId;
  return {
    net: game?.net ?? false, allowance: game?.allowance ?? 100,
    birdiesDouble: same ? game!.birdiesDouble : false, eaglesTriple: same ? !!game!.eaglesTriple : false,
    carryovers: same ? game!.carryovers !== false : true, doubles: same ? !!game!.doubles : false, autoPress: same ? !!game!.autoPress : false, wolfLosing: same ? game!.wolfLast === "losing" : false, vegasEachHole: same ? game!.vegasTeams === "hole" : false, sixesPairs: same ? game!.sixesPairs ?? [1, 2, 3] : [1, 2, 3],
    nassauStroke: same ? game!.nassauScoring === "stroke" : false, matchByStroke: same ? game!.matchPay === "stroke" : false, snakeFromStats: same ? game!.snakeTrack === "stats" : false,
    oneTeam: same ? !!game!.teams?.length && game!.teams.every((t) => t === 0) : false, formatMatch: same ? game!.formatWinner === "match" : false,
    changePoints: same ? !!game!.stablefordPoints : false, stablefordPoints: same && game!.stablefordPoints ? game!.stablefordPoints.map(String) : [...STANDARD_STABLEFORD],
  };
}

/** The options as game config fields, only the ones that game uses (same rules as buildRoundSetup). */
export function gameOptionFields(gameId: GameId, o: GameOptions): Partial<GameConfig> {
  const def = gameDef(gameId);
  const net = o.net && !def.teamFormat;
  return {
    net, birdiesDouble: hasBonuses(def.id) && o.birdiesDouble,
    ...(hasBonuses(def.id) && o.eaglesTriple ? { eaglesTriple: true } : {}),
    ...(net && o.allowance !== 100 ? { allowance: o.allowance } : {}),
    ...(def.id === "skins" && !o.carryovers ? { carryovers: false } : {}),
    ...(def.id === "nassau" && o.autoPress && !o.nassauStroke ? { autoPress: true } : {}),
    ...(def.id === "nassau" && o.nassauStroke ? { nassauScoring: "stroke" as const } : {}),
    ...(def.id === "match" && o.matchByStroke ? { matchPay: "stroke" as const } : {}),
    ...(def.id === "snake" && o.snakeFromStats ? { snakeTrack: "stats" as const } : {}),
    ...((def.id === "scramble" || def.id === "shamble") && !o.oneTeam && o.formatMatch ? { formatWinner: "match" as const } : {}),
    ...(def.id === "wolf" && o.wolfLosing ? { wolfLast: "losing" as const } : {}),
    ...(def.id === "vegas" && o.vegasEachHole ? { vegasTeams: "hole" as const } : {}),
    ...(def.id === "sixes" ? sixesFields(o.sixesPairs, o.carryovers) : {}),
    ...(def.id === "stableford" && o.changePoints ? { stablefordPoints: stablefordPointValues(o.stablefordPoints) } : {}),
    ...(allowsDoubles(def.id) && o.doubles ? { doubles: true } : {}),
  };
}

/**
 * When a game change starts (owner 2026-11-30). `startAt` = the next hole's index: the old game keeps the holes before it
 * (a game segment) and the new one counts from there. Missing = from hole 1: the new game replaces every earlier one.
 */
export function withGameStart(next: PersonalRoundSetup, before: PersonalRoundSetup, startAt?: number): PersonalRoundSetup {
  const { gameSegments: _drop, ...rest } = next;
  if (startAt === undefined) return rest;
  const segments = before.gameSegments ?? [];
  const from = segments.length ? segments[segments.length - 1].to : holeRange(before.holes)[0];
  if (!before.game || startAt <= from) return segments.length ? { ...rest, gameSegments: segments } : rest;
  return { ...rest, gameSegments: [...segments, { game: before.game, from, to: startAt }] };
}

/** The team money boxes: None, Nassau (front / back / overall $) or Total ($ for the round). Text as typed. */
export type TeamBetForm = { kind: "none" | "nassau" | "total"; front: string; back: string; overall: string; total: string };
export const EMPTY_TEAM_BET: TeamBetForm = { kind: "none", front: "", back: "", overall: "", total: "" };

/** A team game's names + money for the game config (blank names and no money are left out). */
export function teamGameFields(names: [string, string] | undefined, bet: TeamBetForm | undefined): Pick<GameConfig, "teamNames" | "teamBet"> {
  const cleaned = names?.map((n) => n.trim()) as [string, string] | undefined;
  const teamBet: GameConfig["teamBet"] = bet?.kind === "nassau" && [bet.front, bet.back, bet.overall].some((v) => dollars(v))
    ? { kind: "nassau", front: dollars(bet.front), back: dollars(bet.back), overall: dollars(bet.overall) }
    : bet?.kind === "total" && dollars(bet.total) ? { kind: "total", amount: dollars(bet.total) } : undefined;
  return { ...(cleaned?.some(Boolean) ? { teamNames: cleaned } : {}), ...(teamBet ? { teamBet } : {}) };
}

/** The team boxes for a game already set up (mid-round Change game). */
export function teamBetForm(game: GameConfig | null | undefined): TeamBetForm {
  const bet = game?.teamBet;
  const text = (n: number) => (n ? String(n) : "");
  if (bet?.kind === "nassau") return { ...EMPTY_TEAM_BET, kind: "nassau", front: text(bet.front), back: text(bet.back), overall: text(bet.overall) };
  if (bet?.kind === "total") return { ...EMPTY_TEAM_BET, kind: "total", total: text(bet.amount) };
  return EMPTY_TEAM_BET;
}

/** What to start the stake boxes with when changing game: the current game's money, if any. */
export function currentStakes(setup: PersonalRoundSetup): { stake: string; nassau: [string, string, string] } {
  const g = setup.game;
  const text = (n?: number) => (n ? String(n) : "");
  const three = g?.nassauStakes ?? g?.bbbStakes;
  return { stake: text(g?.stake), nassau: [text(three?.[0]), text(three?.[1]), text(three?.[2])] };
}
