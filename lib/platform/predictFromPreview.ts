import { normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture";
import type { CompetitionStructure } from "./golfTripNavigation";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import { roundCountsForHandicap, type TeamStrokesSetup, type TripLive, type TripMatch, type TripPlayer, type TripSetup } from "./predictBets";
import type { PredictProfiles } from "./predictProfiles";

/**
 * Golf Trip → Predict: the trip as the bet models need it, from the trip page's match data. Players come from the
 * matches and leaderboard (name + handicap); left side = team 1, right = team 2; each of the trip's rounds is played on
 * this round's pars. `history` adds a player's real past rounds (by name) when the page has them; without it the
 * model uses a typical profile for their handicap. Live scores: the leaderboard's hole-by-hole card for the current
 * round, and earlier rounds' totals (total to par minus today, split evenly across the earlier rounds).
 * `profiles` (owner 2026-12-02, from the server): each player's real handicap + profile from all their rounds, and every
 * trip round's pars, rating / slope and real holes. They win over the page's numbers (live trips send handicap 0).
 */
/** `roundDays`: each round's day, any numbering (owner 2026-12-08: Day bets); turned into 1st day = 1, 2nd = 2… */
export function tripSetupFromPreview(match: GolfMatchPreview, structure: CompetitionStructure, history: Record<string, ProfileHistoryRound[]> = {}, profiles: PredictProfiles | null = null, saved: Record<number, TripMatch[]> | null = null, roundDays: number[] | null = null,
  /** Team wins by strokes (owner 2026-12-10, predictFromSaved savedTeamStrokes): round i = trip round i + 1. */ teamStrokes: TeamStrokesSetup | null = null): TripSetup {
  const dayRank = roundDays ? [...new Set(roundDays)].sort((a, b) => a - b) : [];
  const players = new Map<string, TripPlayer>();
  const add = (name: string, hcp: number, team: 0 | 1 | null) => {
    const existing = players.get(name);
    if (existing) { if (existing.team === null) existing.team = team; return; }
    // The trip data fills in 0 when a golfer's handicap isn't known: treat that as unknown (history or a typical profile decides).
    const real = profiles?.players[name];
    if (real) {
      // Same course counts 3x (owner 2026-12-17): each round's own profile rides on the model / rates.
      const model = real.atRound ? { ...real.model, atRound: real.atRound.map((x) => x?.model ?? null) } : real.model;
      players.set(name, { id: name, name, team, rounds: [], handicapIndex: real.handicapIndex, model, rates: real.rates, ...(real.pointsEdge ? { pointsEdge: real.pointsEdge } : {}),
        ...(real.atRound ? { roundRates: real.atRound.map((x) => x?.rates ?? null) } : {}) });
      return;
    }
    players.set(name, { id: name, name, team, rounds: history[name] ?? [], handicapIndex: Number.isFinite(hcp) && hcp !== 0 ? hcp : null });
  };
  const byRound = new Map<number, TripMatch[]>();
  for (const pairing of match.matches) {
    const left = normalizeCompetitor(pairing.left);
    const right = pairing.right ? normalizeCompetitor(pairing.right) : null;
    left.golfers.forEach((g) => add(g.name, g.hcp, 0));
    right?.golfers.forEach((g) => add(g.name, g.hcp, 1));
    if (!right || !structure.team) continue;
    const round = pairing.round ?? match.round;
    // Net when the round plays with handicaps (Net, or Both — the match box defaults to net then).
    const net = match.scoring ? match.scoring !== "Gross" : match.handicap;
    // The round's format sets how a side's team score works (owner 2026-12-07); earlier rounds keep theirs.
    const format = match.roundStandings?.find((x) => x.round === round)?.format ?? match.format;
    byRound.set(round, [...(byRound.get(round) ?? []), { left: left.golfers.map((g) => g.name), right: right.golfers.map((g) => g.name), points: 1, nassau: false, net, format }]);
  }
  for (const entry of match.leaderboard) add(entry.golfer.name, entry.golfer.hcp, null);
  // A round without its own matchups reuses the current round's (the preview only knows one round's pairings).
  const current = byRound.get(match.round) ?? [];
  // A real trip (owner 2026-12-07): its matches come from the setup instead (savedTripMatchesByName), round by round, no reuse.
  // (Until 2026-12-31 this was skipped whenever the page itself carried matches, which a real trip's page does once
  // results show: rounds with no pairings then borrowed the current round's, and Predict listed matches that were never made.)
  const fromSaved = saved && Object.keys(saved).length ? saved : null;
  if (fromSaved) for (const list of Object.values(fromSaved)) for (const m of list) { m.left.forEach((n) => add(n, 0, 0)); m.right.forEach((n) => add(n, 0, 1)); }
  // Each round's format: the saved trip's (its matches), the page's round standings, or the page's format for this round.
  const roundFormat = (round: number) => saved?.[round]?.[0]?.format ?? match.roundStandings?.find((x) => x.round === round)?.format ?? (round === match.round ? match.format : undefined);
  const fallbackPar = match.par.length === 18 ? match.par : [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  const rounds = Array.from({ length: Math.max(1, match.roundCount) }, (_, i) => ({
    course: { par: profiles?.rounds[i]?.par ?? fallbackPar, rating: profiles?.rounds[i]?.rating ?? null, slope: profiles?.rounds[i]?.slope ?? null, strokeIndex: profiles?.rounds[i]?.strokeIndex ?? undefined,
      ...(profiles?.rounds[i]?.weather ? { weather: profiles.rounds[i].weather } : {}) },
    matches: !structure.team ? [] : fromSaved ? (fromSaved[i + 1] ?? []).filter((m) => !m.open && !m.counting) : byRound.get(i + 1) ?? current,
    // The round's unpaired players (owner 2026-12-08), paired at random by the model on every run.
    ...(() => { const open = structure.team && fromSaved ? fromSaved[i + 1]?.find((m) => m.open) : undefined; return open ? { fill: { ...open, open: open.open! } } : {}; })(),
    // A Counting Scores round (owner 2026-12-08): the teams and its Count.
    ...(() => { const c = structure.team && fromSaved ? fromSaved[i + 1]?.find((m) => m.counting) : undefined; return c ? { counting: { ...c, counting: c.counting! } } : {}; })(),
    // A shared-ball round (scramble, alternate shot…) can't count for handicap: no individual bets (owner 2026-12-07).
    ownBall: roundCountsForHandicap(roundFormat(i + 1)),
    ...(roundDays && roundDays[i] !== undefined ? { day: dayRank.indexOf(roundDays[i]) + 1 } : {}),
    ...(profiles?.rounds[i]?.stats === false ? { stats: false as const } : {}),
    ...(profiles?.rounds[i]?.fairwayHoles ? { fairwayHoles: profiles.rounds[i].fairwayHoles } : {}),
  }));
  return { players: [...players.values()], rounds, teamNames: [match.sides[0]?.name ?? "Team 1", match.sides[1]?.name ?? "Team 2"], teamEvent: structure.team, live: liveScores(match, rounds.length, profiles), net: profiles?.net ?? (match.scoring ? match.scoring !== "Gross" : match.handicap), currentRound: Math.min(Math.max(match.round, 1), rounds.length) - 1, ...(teamStrokes && structure.team ? { teamStrokes: { ...teamStrokes, rounds: rounds.map((_, r) => teamStrokes.rounds[r] ?? null) } } : {}) };
}

/** "+5" / "E" / "-3" → 5 / 0 / -3; anything else (e.g. "—") → null. */
const toParNumber = (text: string | undefined) => !text ? null : text.trim() === "E" ? 0 : /^[+-]?\d+$/.test(text.trim()) ? Number(text.trim()) : null;

function liveScores(match: GolfMatchPreview, roundCount: number, profiles: PredictProfiles | null): TripLive {
  const holes: TripLive["holes"] = {}, roundTotals: TripLive["roundTotals"] = {};
  const current = Math.min(Math.max(match.round, 1), roundCount) - 1;
  const coursePar = match.par.reduce((a, b) => a + b, 0);
  for (const entry of match.leaderboard) {
    const name = entry.golfer.name;
    const page = entry.holes.some((h) => h !== null) ? entry.holes.slice(0, 18) : null;
    // Every round's real holes from the server; today's merged hole by hole with the page's (owner 2026-12-04: odds live —
    // whichever copy has a hole wins, so a fresher server copy is never hidden behind an older page copy).
    const rounds = Array.from({ length: roundCount }, (_, r) => {
      const server = profiles?.rounds[r]?.holes[name] ?? [];
      if (r !== current || !page) return server;
      return Array.from({ length: Math.max(page.length, server.length) }, (_, h) => page[h] ?? server[h] ?? null);
    });
    if (rounds.some((card) => card.some((h) => h !== null))) holes[name] = rounds;
    const total = toParNumber(entry.total), today = toParNumber(entry.today) ?? 0;
    // Earlier rounds the server didn't send holes for: the page's total to par, split evenly.
    if (current > 0 && total !== null && rounds.slice(0, current).some((card) => !card.some((h) => h !== null))) {
      const earlier = total - today, base = Math.floor(earlier / current), extra = earlier - base * current;
      roundTotals[name] = Array.from({ length: current }, (_, r) => rounds[r].some((h) => h !== null) ? null : coursePar + base + (r < extra ? 1 : 0));
    }
  }
  // What each player tapped (owner 2026-12-29), only when the server sent it.
  if (!profiles?.rounds.some((r) => r.cards)) return { holes, roundTotals };
  const cards: NonNullable<TripLive["cards"]> = {};
  for (let r = 0; r < roundCount; r++) for (const [name, card] of Object.entries(profiles.rounds[r]?.cards ?? {})) (cards[name] ??= [])[r] = card;
  for (const name of Object.keys(cards)) cards[name] = Array.from({ length: roundCount }, (_, r) => cards[name][r] ?? null);
  return { holes, roundTotals, cards };
}
