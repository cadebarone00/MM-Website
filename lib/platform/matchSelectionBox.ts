/**
 * Match Selection boxes (docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md): ONE selection session that
 * covers several rounds. The server route, the app's simulator server and the room all use this, so they agree.
 * Pure: no React, no database. Time comes in as `now` (ms); randomness as `random`.
 *
 * Same rules as a single round (matchSelection.ts), across the box's rounds in order:
 *   - a player can be placed once per round (twice across two rounds, never twice in one round);
 *   - Response: Round 1's matches, then Round 2's…; who puts forward first alternates straight through the whole box,
 *     starting with the organizer's `firstTeam`;
 *   - Ranks: one ranking window and one lock per team for the whole box; hidden until both lock or time runs out;
 *   - Randomized: each round drawn on its own;
 *   - Manual: only the organizer places, either team, any order, no timers, nothing hidden; Confirm finishes it.
 */
import { CAPTAINS_NEEDED, groupsNeeded, mayActFor, selectionMinutes, type MatchSelectionResponse, type SelectionMember, type SelectionRosters, type SelectionRound, type SelectionSpot, type SelectionType, type SelectionViewer, type Side, type VisibleSpot } from "./matchSelection.ts";
import { teamLetter } from "./teamDraft.ts";

export type BoxType = SelectionType;
export type BoxSession = {
  id: string; type: BoxType; firstTeam: Side;
  /** The box's rounds, in round order. */
  rounds: SelectionRound[];
  rankMinutes: number; putForwardMinutes: number; responseMinutes: number;
  /** Owner 2026-12-09: false = no timer (nothing is ever filled at random; Ranks reveal when both teams lock). Missing = on. */
  timer?: boolean;
};
export type BoxSpot = SelectionSpot & { round: string };
export type BoxLayout = { matches: number; perSide: number; format: string };
export type BoxState = {
  startedAt: string;
  /** Each round's slot layout, frozen when the box starts. */
  layouts: Record<string, BoxLayout>;
  deadline: string | null;
  locked: [string | null, string | null];
  completedAt: string | null;
  confirmedAt: string | null;
  /**
   * Reopen Matches (owner 2026-12-31): the organizer or a co-organizer opened a CONFIRMED selection back up. Every player
   * stays placed; from here it is edited by hand (whatever its type was) and must be confirmed again. Cleared by Confirm.
   */
  reopenedAt?: string | null;
  spots: BoxSpot[];
};

/** The organizer or a co-organizer. */
const runsTrip = (viewer: SelectionViewer) => viewer.isOrganizer || viewer.manager === true;

/**
 * Why this selection can't be reopened, or null. `started` = a round in it has started (a group pressed Start, or a
 * score is in): play sets a round's matches in stone. The database checks the same things again.
 */
export function reopenProblem(state: BoxState | null, viewer: SelectionViewer, started: boolean): string | null {
  if (!runsTrip(viewer)) return "Only the organizer or a co-organizer can reopen matches.";
  if (!state?.confirmedAt) return "These matches are not confirmed, so there is nothing to reopen.";
  if (started) return "A round in this selection has already started, so its matches can't be reopened.";
  return null;
}
export type BoxAction =
  | { action: "start" } | { action: "reset" } | { action: "confirm" } | { action: "submit" } | { action: "randomize" }
  | { action: "lock"; team: Side }
  | { action: "place"; round: string; match: number; team: Side; slot: number; player: string }
  | { action: "remove"; round: string; match: number; team: Side; slot: number };
export type BoxTurn = { round: string; match: number; team: Side; opening: boolean };

const iso = (ms: number) => new Date(ms).toISOString();
const sideName = (team: Side) => `Team ${teamLetter(team)}`;
const other = (team: Side): Side => (team === 0 ? 1 : 0);
const teamTotal = (session: BoxSession) => session.rounds.reduce((sum, round) => sum + round.matches * round.perSide, 0);
const done = (session: BoxSession, spots: BoxSpot[]) => spots.filter(spot => spot.submitted).length >= teamTotal(session) * 2;
const shuffle = (ids: string[], random: () => number) => {
  const list = [...ids];
  for (let index = list.length - 1; index > 0; index--) { const pick = Math.floor(random() * (index + 1)); [list[index], list[pick]] = [list[pick], list[index]]; }
  return list;
};

/** The session with each round's layout as frozen when it started (so schedule edits can't reinterpret picks). */
export function sessionWithLayouts(session: BoxSession, state: BoxState | null): BoxSession {
  if (!state) return session;
  return { ...session, rounds: session.rounds.map(round => state.layouts[round.key] ? { ...round, ...state.layouts[round.key] } : round) };
}

/** Response: the group to fill next, through the rounds in order; the opener alternates by the match's place in the box. */
export function boxTurn(session: BoxSession, spots: BoxSpot[]): BoxTurn | null {
  let place = 0;
  for (const round of session.rounds) {
    for (let match = 0; match < round.matches; match++, place++) {
      const opener: Side = place % 2 === 0 ? session.firstTeam : other(session.firstTeam);
      for (const [index, team] of [opener, other(opener)].entries()) {
        if (spots.filter(spot => spot.round === round.key && spot.match === match && spot.team === team && spot.submitted).length < round.perSide) return { round: round.key, match, team, opening: index === 0 };
      }
    }
  }
  return null;
}

/** Why the box can't start (no rounds, teams too small for a round, captains missing), or null. */
export function boxStartError(session: BoxSession, rosters: SelectionRosters, captains?: [string | null, string | null]): string | null {
  if (!session.rounds.length) return "This match selection has no matches to set.";
  // Every round needs its groups first (owner 2026-12-31): starting without one would leave that round out for good.
  const empty = session.rounds.find(round => !round.matches);
  if (empty) return groupsNeeded(empty.number);
  if (!rosters[0].length && !rosters[1].length) return "Set the teams first (Settings → Teams).";
  for (const round of session.rounds) for (const team of [0, 1] as const) {
    const need = round.matches * round.perSide;
    if (rosters[team].length < need) return `${sideName(team)} needs ${need} players for Round ${round.number} (it has ${rosters[team].length}).`;
  }
  // Manual (organizer places) and Randomized (drawn) have nobody picking, so they need no captains (owner 2026-12-09).
  if (session.type !== "Manual" && session.type !== "Randomized" && session.type !== "Standings" && session.type !== "Players" && captains && captains.some((captain, team) => !captain || !rosters[team].includes(captain))) return CAPTAINS_NEEDED;
  return null;
}

/**
 * A running box whose teams changed after it started (owner 2026-12-09: Settings locks the teams while a box runs, but a
 * player can still leave the trip, which reshuffles the saved teams): a placed player who isn't on that team anymore, or a
 * team now too small for a round. While this is set, timers stop and only Reset works, so nothing gets placed wrong or stuck.
 */
export function boxRosterProblem(session: BoxSession, rosters: SelectionRosters, state: BoxState | null): string | null {
  if (!state || state.confirmedAt) return null;
  const changed = "The teams changed after this match selection started. The organizer needs to reset it.";
  if (state.spots.some(spot => !rosters[spot.team].includes(spot.profileId))) return changed;
  // Too few players only matters while spots are still being filled.
  if (!state.completedAt) for (const round of session.rounds) for (const team of [0, 1] as const) if (rosters[team].length < round.matches * round.perSide) return changed;
  return null;
}

/** Fill a team's empty spots in the given (round, match) groups at random from its players not yet placed in that round. */
function fillEmpty(session: BoxSession, rosters: SelectionRosters, spots: BoxSpot[], team: Side, groups: { round: string; match: number }[], at: string, random: () => number): BoxSpot[] {
  const added: BoxSpot[] = [];
  for (const round of session.rounds) {
    const mine = groups.filter(group => group.round === round.key);
    if (!mine.length) continue;
    const used = new Set(spots.filter(spot => spot.round === round.key && spot.team === team).map(spot => spot.profileId));
    const pool = shuffle(rosters[team].filter(id => !used.has(id)), random);
    for (const { match } of mine) for (let slot = 0; slot < round.perSide; slot++) {
      if (!spots.some(spot => spot.round === round.key && spot.match === match && spot.team === team && spot.slot === slot) && pool.length)
        added.push({ round: round.key, match, team, slot, profileId: pool.shift()!, placedBy: null, placedAt: at, submitted: false });
    }
  }
  return [...spots, ...added];
}
/**
 * No choice left (owner 2026-12-20): when the group on turn is a team's last one in its round and that team has exactly
 * as many players left as the group has spots, those players go in and are submitted by themselves. Repeats while the
 * next turn is forced too (e.g. the other team's last group right after).
 */
export function fillForcedBox(session: BoxSession, rosters: SelectionRosters, spots: BoxSpot[], at: string): BoxSpot[] {
  for (let guard = 0; guard < teamTotal(session) * 2 + 2; guard++) {
    const turn = boxTurn(session, spots);
    const round = turn && session.rounds.find(item => item.key === turn.round);
    if (!turn || !round) break;
    const final = spots.filter(spot => spot.round === round.key && spot.team === turn.team && spot.submitted);
    if (round.matches * round.perSide - final.length !== round.perSide) break;
    const left = rosters[turn.team].filter(id => !final.some(spot => spot.profileId === id));
    if (left.length !== round.perSide) break;
    spots = [...spots.filter(spot => !(spot.round === round.key && spot.match === turn.match && spot.team === turn.team)),
      ...left.map((profileId, slot) => ({ round: round.key, match: turn.match, team: turn.team, slot, profileId, placedBy: null, placedAt: at, submitted: true }))];
  }
  return spots;
}
const everyGroup = (session: BoxSession) => session.rounds.flatMap(round => Array.from({ length: round.matches }, (_, match) => ({ round: round.key, match })));
const nextDeadline = (session: BoxSession, turn: BoxTurn | null, from: number) => turn && session.timer !== false ? iso(from + selectionMinutes(turn.opening ? session.putForwardMinutes : session.responseMinutes) * 60000) : null;

/** Timers: every turn / window whose time has run out is finished at its own deadline (even if nobody had the room open). */
export function catchUpBox(session: BoxSession, rosters: SelectionRosters, state: BoxState, now: number, random: () => number = Math.random): { state: BoxState; events: string[] } {
  let next = state;
  const events: string[] = [];
  // Timer switched off (even mid-selection): drop any running clock so nothing gets filled at random.
  if (session.timer === false) return { state: next.deadline && !next.completedAt ? { ...next, deadline: null } : next, events };
  if (next.completedAt || !next.deadline || session.type === "Manual" || session.type === "Players" || session.type === "Standings" || boxRosterProblem(session, rosters, next)) return { state: next, events };
  if (session.type === "Response") {
    for (let guard = 0; guard < teamTotal(session) * 2 + 2 && next.deadline && Date.parse(next.deadline) <= now; guard++) {
      const turn = boxTurn(session, next.spots);
      if (!turn) break;
      const at = next.deadline;
      let filled = fillEmpty(session, rosters, next.spots, turn.team, [turn], at, random)
        .map(spot => spot.round === turn.round && spot.match === turn.match && spot.team === turn.team ? { ...spot, submitted: true } : spot);
      // Not enough players left to fill the group: stop here rather than re-running the same turn.
      const perSide = session.rounds.find(round => round.key === turn.round)?.perSide ?? 1;
      if (filled.filter(spot => spot.round === turn.round && spot.match === turn.match && spot.team === turn.team).length < perSide) break;
      events.push(`${sideName(turn.team)}'s time ran out — filled at random and submitted`);
      filled = fillForcedBox(session, rosters, filled, at);
      next = { ...next, spots: filled, deadline: nextDeadline(session, boxTurn(session, filled), Date.parse(at)) };
    }
  } else if (session.type === "Ranks" && Date.parse(next.deadline) <= now) {
    let spots = fillEmpty(session, rosters, next.spots, 0, everyGroup(session), next.deadline, random);
    spots = fillEmpty(session, rosters, spots, 1, everyGroup(session), next.deadline, random).map(spot => ({ ...spot, submitted: true }));
    events.push("Ranking time ran out — empty spots filled at random, both teams' ranks revealed");
    next = { ...next, spots, deadline: null, locked: [next.locked[0] ?? next.deadline, next.locked[1] ?? next.deadline] };
  }
  if (!next.completedAt && done(session, next.spots)) next = { ...next, completedAt: iso(now), deadline: null };
  return { state: next, events };
}

const fresh = (session: BoxSession, at: string, deadline: string | null): BoxState => ({
  startedAt: at, layouts: Object.fromEntries(session.rounds.map(round => [round.key, { matches: round.matches, perSide: round.perSide, format: round.format }])),
  deadline, locked: [null, null], completedAt: null, confirmedAt: null, spots: [],
});

/** One action, as the server applies it (after catchUpBox). `state` null = not started yet. */
export function applyBox(session: BoxSession, rosters: SelectionRosters, state: BoxState | null, viewer: SelectionViewer, input: BoxAction, now: number, random: () => number = Math.random, captains?: [string | null, string | null], standings?: string[]): { state: BoxState | null; error: string | null; event: string } {
  const refuse = (error: string) => ({ state, error, event: "" });
  const at = iso(now);
  const manual = session.type === "Manual";
  // Players (owner 2026-12-16): like Manual, every placement is final straight away and the box completes when full.
  const free = manual || session.type === "Players";
  if (input.action === "reset") {
    if (!viewer.isOrganizer) return refuse("Only the organizer can reset match selection.");
    if (state?.confirmedAt) return refuse("Confirmed matches cannot be reset here.");
    return { state: null, error: null, event: "Reset match selection; organizer must start again" };
  }
  if (input.action === "confirm") {
    if (!runsTrip(viewer)) return refuse("Only the organizer or a co-organizer can confirm selections.");
    if (!state?.completedAt || !done(session, state.spots)) return refuse("Complete every selection first.");
    if (state.confirmedAt) return refuse("Selections are already confirmed.");
    const rosterProblem = boxRosterProblem(session, rosters, state);
    if (rosterProblem) return refuse(rosterProblem);
    return { state: { ...state, confirmedAt: at, reopenedAt: null }, error: null, event: "Confirmed selections" };
  }
  if (input.action === "start" || input.action === "randomize") {
    // Owner 2026-12-16: only the organizer starts it (replaces the 2026-12-15 captain start); the whole trip is told.
    if (!viewer.isOrganizer) return refuse(input.action === "start" ? "Only the organizer can start match selection." : "Only the organizer can randomize the matches.");
    if (state) return refuse(state.completedAt ? "These matches are already set." : "Match selection has already started.");
    const problem = boxStartError(session, rosters, captains);
    if (problem) return refuse(problem);
    if (session.type === "Randomized" ? input.action !== "randomize" : input.action !== "start") return refuse(session.type === "Randomized" ? "Randomized selections are drawn with Randomize." : "Start match selection first.");
    if (session.type === "Standings") {
      // Leaders go out last (owner 2026-12-16): each team's players from the bottom of the leaderboard up, two a group.
      const rank = (id: string) => { const i = (standings ?? []).indexOf(id); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
      const spots: BoxSpot[] = session.rounds.flatMap(round => ([0, 1] as const).flatMap(team => [...rosters[team]].sort((x, y) => rank(y) - rank(x)).slice(0, round.matches * round.perSide)
        .map((profileId, index) => ({ round: round.key, match: Math.floor(index / round.perSide), team, slot: index % round.perSide, profileId, placedBy: viewer.profileId, placedAt: at, submitted: true }))));
      return { state: { ...fresh(session, at, null), locked: [at, at], completedAt: at, spots }, error: null, event: "Set the groups by standings" };
    }
    if (session.type === "Randomized") {
      const spots: BoxSpot[] = session.rounds.flatMap(round => ([0, 1] as const).flatMap(team => shuffle(rosters[team], random).slice(0, round.matches * round.perSide)
        .map((profileId, index) => ({ round: round.key, match: Math.floor(index / round.perSide), team, slot: index % round.perSide, profileId, placedBy: viewer.profileId, placedAt: at, submitted: true }))));
      return { state: { ...fresh(session, at, null), locked: [at, at], completedAt: at, spots }, error: null, event: "Randomized the matches" };
    }
    const minutes = session.type === "Ranks" ? selectionMinutes(session.rankMinutes) : selectionMinutes(session.putForwardMinutes);
    const opened = fresh(session, at, free || session.timer === false ? null : iso(now + minutes * 60000));
    if (session.type === "Response") {
      const spots = fillForcedBox(session, rosters, [], at);
      if (spots.length) { const following = boxTurn(session, spots); return { state: { ...opened, spots, completedAt: following ? null : at, deadline: nextDeadline(session, following, now) }, error: null, event: `Started match selection (${session.type})` }; }
    }
    return { state: opened, error: null, event: `Started match selection (${session.type})` };
  }
  // Manual needs no Start: the organizer's first placement starts it.
  let started = state;
  if (!started) {
    if (!(manual && input.action === "place")) return refuse("Match selection hasn't started yet.");
    if (!viewer.isOrganizer) return refuse("Only the organizer can set Manual matches.");
    const problem = boxStartError(session, rosters, captains);
    if (problem) return refuse(problem);
    started = fresh(session, at, null);
  }
  const current: BoxState = started;
  if (current.confirmedAt || (current.completedAt && !free)) return refuse("These matches are already set.");
  const rosterProblem = boxRosterProblem(session, rosters, current);
  if (rosterProblem) return refuse(rosterProblem);

  if (input.action === "place" || input.action === "remove") {
    const { match, team, slot } = input;
    const round = session.rounds.find(item => item.key === input.round);
    if (!round || ![0, 1].includes(team) || !Number.isInteger(match) || match < 0 || match >= round.matches || !Number.isInteger(slot) || slot < 0 || slot >= round.perSide) return refuse("That spot doesn't exist.");
    const own = current.spots.find(item => item.round === round.key && item.match === match && item.team === team && item.slot === slot);
    if (session.type === "Players") {
      if (!viewer.isOrganizer && viewer.team !== team) return refuse(`You're not on ${sideName(team)}.`);
      if (!viewer.isOrganizer && (input.action === "place" ? input.player !== viewer.profileId : own?.profileId !== viewer.profileId)) return refuse("Pick your own spot.");
      if (!viewer.isOrganizer && input.action === "place" && own) return refuse("That spot is taken.");
    // A reopened selection is set by hand by the organizer or a co-organizer; a Manual one by the organizer.
    } else if (manual ? !(viewer.isOrganizer || (!!current.reopenedAt && runsTrip(viewer))) : !mayActFor(viewer, team))
      return refuse(manual ? (current.reopenedAt ? "Only the organizer or a co-organizer can move players in reopened matches." : "Only the organizer can set Manual matches.") : `Only ${sideName(team)}'s captain can set ${sideName(team)}.`);
    if (session.type === "Response") {
      const turn = boxTurn(session, current.spots);
      if (!turn || turn.round !== round.key || turn.match !== match || turn.team !== team) return refuse(turn ? `It's ${sideName(turn.team)}'s turn on Round ${session.rounds.find(item => item.key === turn.round)?.number} · Match ${turn.match + 1}.` : "Every match is set.");
    }
    if (session.type === "Ranks" && current.locked[team]) return refuse(`${sideName(team)} has locked in its ranks.`);
    const spot = current.spots.find(item => item.round === round.key && item.match === match && item.team === team && item.slot === slot);
    if (spot?.submitted && !free) return refuse("That spot is already final.");
    const settle = (spots: BoxSpot[]): BoxState => free ? { ...current, spots, completedAt: done(session, spots) ? at : null } : { ...current, spots };
    if (input.action === "remove") {
      if (!spot) return refuse("That spot is empty.");
      return { state: settle(current.spots.filter(item => item !== spot)), error: null, event: `Cleared ${sideName(team)} Round ${round.number} · Match ${match + 1}` };
    }
    if (!rosters[team].includes(input.player)) return refuse(`That player isn't on ${sideName(team)}.`);
    const elsewhere = current.spots.find(item => item.round === round.key && item.profileId === input.player);
    if (elsewhere?.submitted && !free) return refuse("That player is already in a match in this round.");
    // Moving a player within the round (not final yet, or Manual) is fine: they leave their old spot.
    const spots = [...current.spots.filter(item => item !== spot && item !== elsewhere), { round: round.key, match, team, slot, profileId: input.player, placedBy: viewer.profileId, placedAt: at, submitted: free }];
    return { state: settle(spots), error: null, event: `${session.type === "Ranks" ? "Ranked" : "Placed"} a player for ${sideName(team)} · Round ${round.number} · ${session.type === "Ranks" ? "Rank" : "Match"} ${match + 1}` };
  }

  if (input.action === "submit") {
    if (session.type !== "Response") return refuse("Only Response selections submit groups.");
    const turn = boxTurn(session, current.spots);
    if (!turn) return refuse("Every match is set.");
    if (!mayActFor(viewer, turn.team)) return refuse(`It's ${sideName(turn.team)}'s turn.`);
    const perSide = session.rounds.find(item => item.key === turn.round)!.perSide;
    const group = current.spots.filter(spot => spot.round === turn.round && spot.match === turn.match && spot.team === turn.team);
    if (group.length < perSide) return refuse(perSide === 1 ? "Choose a player first." : `Choose ${perSide} players first.`);
    const spots = fillForcedBox(session, rosters, current.spots.map(spot => group.includes(spot) ? { ...spot, submitted: true } : spot), at);
    const following = boxTurn(session, spots);
    return { state: { ...current, spots, completedAt: following ? null : at, deadline: nextDeadline(session, following, now) }, error: null, event: `${sideName(turn.team)} ${turn.opening ? "put forward" : "responded"}` };
  }

  // Lock in ranks (the whole box).
  if (session.type !== "Ranks") return refuse("Only Ranks selections lock in.");
  if (!mayActFor(viewer, input.team)) return refuse(`Only ${sideName(input.team)}'s captain can lock in ${sideName(input.team)}.`);
  if (current.locked[input.team]) return refuse(`${sideName(input.team)} has already locked in.`);
  if (current.spots.filter(spot => spot.team === input.team).length < teamTotal(session)) return refuse("Rank every spot first.");
  const locked: [string | null, string | null] = input.team === 0 ? [at, current.locked[1]] : [current.locked[0], at];
  const reveal = !!(locked[0] && locked[1]);
  return { state: { ...current, locked, spots: reveal ? current.spots.map(spot => ({ ...spot, submitted: true })) : current.spots, deadline: reveal ? null : current.deadline, completedAt: reveal ? at : null },
    error: null, event: `${sideName(input.team)} locked in its ranks${reveal ? " — both revealed" : ""}` };
}

/** The finished matches, per round: per match, Team A's and Team B's players (profile ids). */
export function boxResults(session: BoxSession, state: BoxState): Record<string, { a: string[]; b: string[] }[]> {
  const side = (round: string, match: number, team: Side) => state.spots.filter(spot => spot.round === round && spot.match === match && spot.team === team).sort((x, y) => x.slot - y.slot).map(spot => spot.profileId);
  return Object.fromEntries(session.rounds.map(round => [round.key, Array.from({ length: round.matches }, (_, match) => ({ a: side(round.key, match, 0), b: side(round.key, match, 1) }))]));
}

export type BoxVisibleSpot = VisibleSpot & { round: string };
/**
 * Pending picks are visible to whoever placed them and to that team's captain / co-captain (owner 2026-12-09: the two
 * pick together, so each sees the other's picks); final picks to everyone. The other team never sees pending picks.
 */
export function visibleBoxSpots(state: BoxState | null, viewer: SelectionViewer): BoxVisibleSpot[] {
  return (state?.spots ?? []).map(full => {
    const spot = { round: full.round, match: full.match, team: full.team, slot: full.slot, placedAt: full.placedAt, submitted: full.submitted };
    const mine = (full.placedBy !== null && full.placedBy === viewer.profileId) || viewer.captainOf === full.team;
    return mine || full.submitted ? { ...spot, profileId: full.profileId, hidden: false } : { ...spot, profileId: null, hidden: true };
  });
}

/** What GET / POST /api/golf-trips/[tripId]/match-selection/box answer with. */
export type BoxResponse = {
  box: { id: string; type: BoxType; firstTeam: Side };
  rounds: SelectionRound[];
  members: SelectionMember[];
  rosters: SelectionRosters;
  captains: [string | null, string | null];
  teamNames: [string, string];
  started: boolean; completed: boolean; confirmed: boolean;
  /** Reopened and not confirmed again yet: the room shows it as set by hand (box.type is "Manual" while this is true). */
  reopened?: boolean;
  deadline: string | null;
  locked: [boolean, boolean];
  spots: BoxVisibleSpot[];
  turn: BoxTurn | null;
  viewer: SelectionViewer;
  startError: string | null;
  /** The teams changed after it started (boxRosterProblem): only Reset works until then. */
  problem?: string | null;
  now: string;
};
export function boxResponse(input: { session: BoxSession; members: SelectionMember[]; rosters: SelectionRosters; captains: [string | null, string | null]; teamNames: [string, string]; state: BoxState | null; viewer: SelectionViewer; now: number }): BoxResponse {
  const { session, state } = input;
  return {
    box: { id: session.id, type: session.type, firstTeam: session.firstTeam }, rounds: session.rounds.map(round => ({ ...round, type: session.type })),
    members: input.members, rosters: input.rosters, captains: input.captains, teamNames: input.teamNames,
    // Owner 2026-12-16: every type waits for the organizer's Start (Manual too), so the trip is told when it begins.
    started: !!state, completed: !!state?.completedAt, confirmed: !!state?.confirmedAt, ...(state?.reopenedAt ? { reopened: true } : {}), deadline: state?.deadline ?? null,
    locked: [!!state?.locked[0], !!state?.locked[1]], spots: visibleBoxSpots(state, input.viewer),
    turn: session.type === "Response" && state && !state.completedAt ? boxTurn(session, state.spots) : null,
    viewer: input.viewer, startError: boxStartError(session, input.rosters, input.captains), problem: boxRosterProblem(session, input.rosters, state), now: iso(input.now),
  };
}

/** One round of the box, shaped like a single round's response, so the room's board draws it unchanged. */
export function boxRoundView(response: BoxResponse, roundKey: string): MatchSelectionResponse | null {
  const round = response.rounds.find(item => item.key === roundKey);
  if (!round) return null;
  const { turn } = response;
  return {
    round, members: response.members, rosters: response.rosters, captains: response.captains, teamNames: response.teamNames,
    started: response.started, completed: response.completed, confirmed: response.confirmed, ...(response.reopened ? { reopened: true } : {}), deadline: response.deadline, locked: response.locked,
    spots: response.spots.filter(spot => spot.round === roundKey).map(spot => ({ match: spot.match, team: spot.team, slot: spot.slot, placedAt: spot.placedAt, submitted: spot.submitted, profileId: spot.profileId, hidden: spot.hidden })),
    turn: turn && turn.round === roundKey ? { match: turn.match, team: turn.team, opening: turn.opening } : null,
    viewer: response.viewer, startError: response.startError, problem: response.problem, now: response.now,
  };
}

/** The saved state as stored (golf_trip_match_selection_box.state), checked. Null = nothing usable (or reset). */
export function boxStateFromJson(value: unknown): BoxState | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const text = (item: unknown) => typeof item === "string" ? item : null;
  if (!text(raw.startedAt)) return null;
  const locked = Array.isArray(raw.locked) ? raw.locked : [];
  const spots = Array.isArray(raw.spots) ? raw.spots.flatMap(item => {
    const spot = item as Record<string, unknown>;
    return typeof spot.round === "string" && Number.isInteger(spot.match) && (spot.team === 0 || spot.team === 1) && Number.isInteger(spot.slot) && typeof spot.profileId === "string"
      ? [{ round: spot.round, match: spot.match as number, team: spot.team as Side, slot: spot.slot as number, profileId: spot.profileId, placedBy: text(spot.placedBy), placedAt: text(spot.placedAt) ?? "", submitted: spot.submitted === true }] : [];
  }) : [];
  const layouts: Record<string, BoxLayout> = {};
  if (raw.layouts && typeof raw.layouts === "object") for (const [key, item] of Object.entries(raw.layouts as Record<string, unknown>)) {
    const l = item as Record<string, unknown> | null;
    if (l && Number.isInteger(l.matches) && (l.matches as number) > 0 && (l.matches as number) <= 128 && (l.perSide === 1 || l.perSide === 2) && typeof l.format === "string") layouts[key] = { matches: l.matches as number, perSide: l.perSide as number, format: l.format };
  }
  return { startedAt: raw.startedAt as string, layouts, deadline: text(raw.deadline), locked: [text(locked[0]), text(locked[1])], completedAt: text(raw.completedAt), confirmedAt: text(raw.confirmedAt),
    ...(text(raw.reopenedAt) ? { reopenedAt: text(raw.reopenedAt) } : {}), spots };
}

/**
 * Manual boxes open pre-filled with matches the organizer already entered (setup.teeMatches: round → match → member
 * positions). Unsaved until the organizer's first change. Null when there's nothing to pre-fill.
 */
export function manualPrefill(session: BoxSession, teeMatches: unknown, memberIds: string[], rosters: SelectionRosters, now: number): BoxState | null {
  if (session.type !== "Manual" || !teeMatches || typeof teeMatches !== "object") return null;
  const at = iso(now);
  const spots: BoxSpot[] = [];
  for (const round of session.rounds) {
    const matches = (teeMatches as Record<string, unknown>)[round.key];
    if (!matches || typeof matches !== "object") continue;
    for (const [index, value] of Object.entries(matches as Record<string, unknown>)) {
      const match = Number(index);
      if (!Number.isInteger(match) || match < 0 || match >= round.matches || !value || typeof value !== "object") continue;
      for (const [team, list] of [[0, (value as { a?: unknown }).a], [1, (value as { b?: unknown }).b]] as const) {
        if (!Array.isArray(list)) continue;
        list.slice(0, round.perSide).forEach((position, slot) => {
          const profileId = memberIds[position as number];
          if (profileId && rosters[team].includes(profileId) && !spots.some(spot => spot.round === round.key && spot.profileId === profileId))
            spots.push({ round: round.key, match, team, slot, profileId, placedBy: null, placedAt: at, submitted: true });
        });
      }
    }
  }
  if (!spots.length) return null;
  const state = fresh(session, at, null);
  return { ...state, spots, completedAt: done(session, spots) ? at : null };
}
