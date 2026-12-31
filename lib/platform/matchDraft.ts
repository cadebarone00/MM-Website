import { teamWinOf } from "./teamWin";
import { defaultRoundComp, isCountingScores, playersPerSide, roundMatchCount, roundMatches, ROUND_FORMATS, type RoundCompSettings } from "./roundCompetition";
import { draftWhenLabel } from "./teamDraft";
import { defaultBoxId, roundMatchChoice, savedBoxes, startedBoxes } from "./matchSelectionBoxes";

export type MatchDraftPlayer = { id?: string; name: string; team: "A" | "B"; handicap?: number };
export type MatchDraftRound = { /** A group pairings round (owner 2026-12-16): tee groups of 2 + 2, not matches. */ groups?: boolean; /** The round has been played (owner 2026-12-16: greyed out on Home). */ played?: boolean; /** Matches confirmed (owner 2026-12-15: only this shows "Matches Selected"). */ selected?: boolean; /** Its match draft has started and isn't confirmed yet. */ live?: boolean; key: string; number: number; course: string; format: string; matches: number; type: string; when: string; date?: string; time?: string; perSide?: number; locked?: boolean; /** Tee time per group ("HH:mm"), from Settings → Golf. */ teeTimes?: string[]; /** Each group's size (2, 3 or 4), in the same order; a missing one is a 4-some. */ groupSizes?: number[]; /** No groups set yet (owner 2026-12-31): the groups decide the matches, so there is nothing to select until the organizer adds them. */ needsGroups?: boolean; rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number; /** The Match Selection box this round belongs to (boxes only). */ box?: string | null; /** Response boxes: who puts forward first. */ firstTeam?: 0 | 1; /** Boxes: false = no timer. */ timer?: boolean };
export type MatchDraftPlacement = { player: string; match: number; team: "A" | "B"; slot: number };
export const matchDraftPlayerId = (player: MatchDraftPlayer) => player.id ?? player.team + ":" + player.name;
export const matchDraftSideSize = (round: MatchDraftRound) => round.perSide ?? ROUND_FORMATS.find(item => item.name === round.format)?.perSide ?? 1;

/** Room-local placement: a player appears once per round, on their roster's side, within capacity. */
export function placeMatchDraftPlayer(round: MatchDraftRound, players: MatchDraftPlayer[], placements: MatchDraftPlacement[], player: string, match: number, team: "A" | "B", slot: number): MatchDraftPlacement[] {
  if (round.locked || !players.some(item => matchDraftPlayerId(item) === player && item.team === team) || !Number.isInteger(match) || match < 0 || match >= round.matches || !Number.isInteger(slot) || slot < 0 || slot >= matchDraftSideSize(round)) return placements;
  return [...placements.filter(item => item.player !== player && !(item.match === match && item.team === team && item.slot === slot)), { player, match, team, slot }];
}

type SourceRound = { number: number; date: string; course: string; format?: string };

/** Group pairings (owner 2026-12-16): how a round with no head-to-head matches (Counting Scores) sets its tee groups. */
export const GROUP_MODES = ["Random", "Standings", "Organizer", "Captains", "Players"] as const;
export type GroupMode = typeof GROUP_MODES[number];
const GROUP_TYPES: Record<GroupMode, string> = { Random: "Randomized", Standings: "Standings", Organizer: "Manual", Captains: "Response", Players: "Players" };
/** A round's saved Groups choice (setup.roundGroups[key]); Random when unset. */
export function groupModeOf(setup: Record<string, unknown>, key: string): GroupMode {
  const saved = (setup.roundGroups as Record<string, unknown> | undefined)?.[key];
  return GROUP_MODES.includes(saved as GroupMode) ? saved as GroupMode : "Random";
}
/** Same day-slot keys and global/per-round selection precedence as organizer Match Selection. */
export function matchDraftRounds(setup: Record<string, unknown>, rounds: SourceRound[], playerCount: number, playedThrough = 0): MatchDraftRound[] {
  const counts = setup.roundsPerDay as Record<string, number> | undefined;
  const boxes = !!savedBoxes(setup);
  const formats = setup.compFormats as Record<string, RoundCompSettings> | undefined;
  const enabled = setup.compRounds as Record<string, boolean> | undefined;
  const days = [...new Set(rounds.map(round => round.date))];
  // A team competition's round with no saved format is Singles match play, as Settings and Comp Info show it (owner
  // 2026-12-15: Home skipped those rounds, so no match selection countdown showed).
  const teamComp = !!(setup.localCompetitionType as { team?: unknown } | undefined)?.team;
  // Team won on strokes (owner 2026-12-16): matches don't decide anything, so no round has a match selection.
  if (teamWinOf(setup).by !== "points") return [];
  return rounds.flatMap((round, index) => {
    let day = 0, slot = index;
    if (counts) { while (day < 64 && slot >= (counts[day] ?? 1)) { slot -= counts[day] ?? 1; day++; } }
    else { day = days.indexOf(round.date); slot = rounds.slice(0,index).filter(item => item.date === round.date).length; }
    const key = day + "-" + slot;
    // Owner 2026-12-16: every match-play round has a match selection. One the organizer hasn't set up is a standard
    // Response match draft in its own session ("r<key>"), so it shows on Home and captains can run it.
    const savedChoice = roundMatchChoice(setup, key);
    const choice = savedChoice.method ? savedChoice : { ...savedChoice, method: "Match Draft", draftType: "Response", box: defaultBoxId(key) };
    // Boxes (2026-12-05): a Manual box's rounds open the Selection Room too, where the organizer places the players.
    const manual = boxes && choice.method === "Manual";
    const countingFormat = isCountingScores((formats?.[key] ?? {}) as RoundCompSettings);
    if ((choice.method !== "Match Draft" && !manual && !countingFormat) || enabled?.[key] === false || !round.course || round.course === "Course TBD") return [];
    const format = round.format === "Best Ball" ? "Fourball" : round.format;
    if (!formats?.[key] && !teamComp && !ROUND_FORMATS.some(item => item.name === format)) return [];
    // The trip's Player amount (Settings → General) decides the match count when it's set (owner 2026-12-01), so the board
    // is full size before everyone has joined.
    const total = Number.isInteger(setup.playerTotal) && (setup.playerTotal as number) > 0 ? setup.playerTotal as number : null;
    const individualOnly = format === "Stroke Play" || format === "Stableford";
    const saved = formats?.[key] ?? { ...defaultRoundComp(playerCount), format: (teamComp && individualOnly ? undefined : ROUND_FORMATS.find(item => item.name === format)?.name) ?? "Singles" };
    const settings = total ? { ...saved, players: total } : saved;
    const teeTimes = (setup.teeTimes as Record<string, string[]> | undefined)?.[key];
    // Every head-to-head team round has a match selection, Match Play or Stroke Play (owner 2026-12-16); Counting Scores
    // (a team total) has none here: its groups are set under Groups instead.
    const headToHead = !isCountingScores(settings);
    // Group pairings (owner 2026-12-16): a round with no head-to-head matches still gets a selection for its tee groups,
    // each group 2 players from each team (one per tee time, or one per 4 players).
    const groupCount = teeTimes?.length || Math.ceil((total ?? playerCount) / 4);
    const groupSizes = (setup.groupSizes as Record<string, number[]> | undefined)?.[key];
    const selected = Array.isArray(setup.completedMatchDrafts) && setup.completedMatchDrafts.includes(key);
    const live = !selected && !!choice.box && !!startedBoxes(setup)[choice.box];
    // Owner 2026-12-31 (golf context): the round's groups decide its matches (2-somes, 3-somes, 4-somes), never the
    // player count. A round with no groups yet has no matches to select: it still shows, and asks for its groups first.
    // Only a selection already running or done on a round with no groups keeps the old player-count board it was made on.
    const matches = !headToHead ? groupCount : teeTimes?.length ? roundMatchCount({ ...settings, matchType: "Match Play" }, teeTimes, groupSizes)
      : selected || live ? roundMatches({ ...settings, matchType: "Match Play" }) : 0;
    if ((!matches && (selected || live)) || !formats?.[key] && !teamComp && (format === "Stroke Play" || format === "Stableford")) return [];
    const date = choice.date, time = choice.time;
    // Only real play locks a round's matches (owner 2026-12-31), never its date; the organizer's "Unlock to edit" opens it again.
    const played = round.number <= playedThrough;
    const unlocked = (setup.unlockedRounds as Record<string, boolean> | undefined)?.[key] === true;
    return [{ key, number: round.number, course: round.course, format: settings.format, matches, perSide: headToHead ? playersPerSide(settings.format) : 2, ...(headToHead ? {} : { groups: true }), type: !headToHead ? GROUP_TYPES[groupModeOf(setup, key)] : manual ? "Manual" : choice.draftType ?? "Not selected", box: choice.box, firstTeam: choice.firstTeam, timer: choice.timer, rankMinutes: choice.rankMinutes, putForwardMinutes: choice.putForwardMinutes, responseMinutes: choice.responseMinutes, date, time, teeTimes, ...(groupSizes ? { groupSizes } : {}), ...(matches ? {} : { needsGroups: true }), when: date ? draftWhenLabel(date,time) : "Draft date not set yet", locked: (played && !unlocked) || selected, played, selected, live }];
  });
}

export function responseDraftTurn(round: MatchDraftRound, placements: MatchDraftPlacement[], alternate = true): { match: number; team: "A" | "B"; slot: number } | null {
  for (let match = 0; match < round.matches; match++) {
    const teams: ("A" | "B")[] = alternate && match % 2 ? ["B", "A"] : ["A", "B"];
    for (const team of teams) for (let slot = 0; slot < matchDraftSideSize(round); slot++) {
      if (!placements.some(item => item.match === match && item.team === team && item.slot === slot)) return { match, team, slot };
    }
  }
  return null;
}

/** Generate complete groups from explicit per-team ranks or an independent Fisher-Yates shuffle. */
export function generateMatchDraft(round: MatchDraftRound, players: MatchDraftPlayer[], method: "Ranks" | "Randomized", ranks: string[], random: () => number = Math.random): MatchDraftPlacement[] {
  if (round.locked) throw new Error("This round has already started.");
  if (!round.matches) throw new Error("This round has no match-play groups.");
  const capacity = round.matches * matchDraftSideSize(round);
  const result: MatchDraftPlacement[] = [];
  for (const team of ["A", "B"] as const) {
    const ids = [...new Set(players.filter(player => player.team === team).map(matchDraftPlayerId))];
    if (ids.length < capacity) throw new Error("Team " + team + " needs " + capacity + " players to fill this round.");
    if (method === "Ranks") {
      if (ids.some(id => !ranks.includes(id))) throw new Error("Set ranks for every player first.");
      ids.sort((a,b) => ranks.indexOf(a) - ranks.indexOf(b));
    } else for (let index = ids.length - 1; index > 0; index--) {
      const value = random();
      if (value < 0 || value >= 1 || !Number.isFinite(value)) throw new Error("Invalid shuffle value.");
      const other = Math.floor(value * (index + 1));
      [ids[index], ids[other]] = [ids[other], ids[index]];
    }
    ids.slice(0,capacity).forEach((player,index) => result.push({ player, team, match: Math.floor(index / matchDraftSideSize(round)), slot: index % matchDraftSideSize(round) }));
  }
  return result;
}

/** Next pending selection, falling back to the latest completed room. */
export function homeMatchSelection(rounds: MatchDraftRound[]): MatchDraftRound | undefined {
 const ordered = [...rounds].sort((a,b) => (a.date ? a.date+"T"+(a.time||"00:00") : "9999").localeCompare(b.date ? b.date+"T"+(b.time||"00:00") : "9999") || a.number-b.number);
 return ordered.find(round => !round.locked) ?? ordered.at(-1);
}
