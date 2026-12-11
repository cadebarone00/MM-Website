import { test } from "node:test";
import assert from "node:assert/strict";
import { tripBuilderSetupValues } from "./tripBuilderSetup.ts";
import { FORMAT_NAMES, validSetup, type TripSetupSnapshot } from "./savedTripSetup.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { tripSetupFromSaved } from "./predictFromSaved.ts";
import { priceTrip, roundsDone, type Market } from "./predictBets.ts";
import { countOf, defaultRoundComp, isCountingScores, playersPerSide, type RoundCompSettings } from "./roundCompetition.ts";
import { countingResult } from "./countingScores.ts";
import { countedPerTeam, teamStrokeTotals, teamWinOf } from "./teamWin.ts";
import { roundScoringFrom } from "./teamPoints.ts";
import { courseHandicap, strokesReceived } from "./roundGames.ts";
import { teamStrokeRoundsOf } from "./teamWin.ts";
import { selectionTeamsFrom } from "./matchSelectionSetup.ts";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripRoundScoring } from "./tripScoring.ts";

/**
 * End-to-end trip check (owner 2026-12-10: "build every variation of trip and play it out"): trips made by the builder
 * in many combinations (players, Individual / Team / Both, 2 Teams / Pairs, every round format, Points / Total Strokes /
 * Counting Strokes, Nassau, rounds left out, stats off), the organizer's teams and pairings added, then played hole by
 * hole. At every stage: the setup is valid, Predict's numbers are sane, and once a round / the trip is over Predict's
 * settled results equal the real result worked out here independently.
 */

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

type Variant = {
  seed: number; players: number; compete: "individual" | "team" | "both"; structure: "two-teams" | "pairs";
  days: number; perDay: (1 | 2)[]; formats: string[]; winBy: "points" | "strokes" | "counting"; count: number;
  nassau: boolean; net: boolean; points: number; leftOut: number[]; statsOff: number[]; pairAll: boolean;
};

function randomVariant(seed: number): Variant {
  const r = rng(seed), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const days = 1 + Math.floor(r() * 3);
  const perDay = Array.from({ length: days }, () => (r() < 0.35 ? 2 : 1) as 1 | 2);
  const rounds = perDay.reduce((a, b) => a + b, 0);
  return {
    seed, players: pick([4, 5, 6, 7, 8, 10, 12, 16]), compete: pick(["individual", "team", "both"] as const), structure: r() < 0.15 ? "pairs" : "two-teams",
    days, perDay, formats: Array.from({ length: rounds }, () => pick(FORMAT_NAMES)), winBy: pick(["points", "points", "strokes", "counting"] as const),
    count: 1 + Math.floor(r() * 4), nassau: r() < 0.3, net: r() < 0.35, points: pick([1, 1, 2]),
    leftOut: rounds > 1 && r() < 0.25 ? [1 + Math.floor(r() * rounds)] : [], statsOff: r() < 0.3 ? [1] : [], pairAll: r() < 0.85,
  };
}

/** Builds the trip the way the app does: builder answers → setup, then the organizer's teams and pairings. */
function buildTrip(v: Variant) {
  const start = "2027-10-14";
  const day = (n: number) => { const d = new Date(`${start}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const draft: Record<string, string> = {
    tripName: "Test", destination: "Bandon", startDate: start, endDate: day(v.days - 1), playerCount: String(v.players), competing: "yes",
    competeType: v.compete, teamStructure: v.compete === "individual" ? "individual" : v.structure, formatPreset: "custom", golfDays: String(v.days),
    teamWinBy: v.winBy, teamWinCount: String(v.count), featurePredict: "on", featureHandicaps: v.net ? "on" : "off",
  };
  v.perDay.forEach((n, i) => { draft[`day${i + 1}Date`] = day(i); draft[`day${i + 1}Rounds`] = String(n); });
  v.formats.forEach((f, i) => { draft[`round${i + 1}Format`] = f; });
  v.statsOff.forEach((n) => { draft[`round${n}Stats`] = "off"; });
  const values = tripBuilderSetupValues(draft);
  assert.ok(values, `seed ${v.seed}: builder saved nothing`);
  assert.equal(validSetup(values), true, `seed ${v.seed}: builder setup isn't valid`);

  const members = Array.from({ length: v.players }, (_, i) => ({ profileId: `p${i}`, displayName: `Player ${i + 1}`, role: i === 0 ? "organizer" : "member", invitationStatus: "accepted" }));
  // Teams (team trips only): alternate players (uneven when odd), as Settings → Teams would save them.
  if (v.compete !== "individual") values.submittedTeams = [members.map((_, i) => i).filter((i) => i % 2 === 0), members.map((_, i) => i).filter((i) => i % 2 === 1)];
  if (v.compete !== "individual") values.teamNames = ["Maroon", "Gold"];
  const basis: TripSetupSnapshot["basis"] = { startDate: start, endDate: day(v.days - 1), rounds: [] };
  const slots = tripSchedule(values, basis).slots;
  assert.equal(slots.length, v.formats.length, `seed ${v.seed}: ${slots.length} round slots for ${v.formats.length} rounds`);
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const compRounds: Record<string, boolean> = {};
  const teeMatches: Record<string, Record<string, { a: number[]; b: number[] }>> = {};
  const teams = (values.submittedTeams as number[][] | undefined) ?? [[], []];
  for (const slot of slots) {
    const comp = formats[slot.key];
    if (!comp) continue;
    comp.nassau = v.nassau && comp.matchType === "Match Play";
    comp.pointsPerMatch = v.points;
    if (v.leftOut.includes(slot.number)) { compRounds[slot.key] = false; delete formats[slot.key]; continue; }
    if (comp.matchType !== "Match Play") continue;
    // Pairings (Match Selection): each side's players in order; `pairAll` off leaves the last match unpaired.
    const per = playersPerSide(comp.format), n = Math.floor(Math.min(teams[0].length, teams[1].length) / per);
    const made = v.pairAll ? n : Math.max(0, n - 1);
    teeMatches[slot.key] = Object.fromEntries(Array.from({ length: made }, (_, m) => [String(m), { a: teams[0].slice(m * per, m * per + per), b: teams[1].slice(m * per, m * per + per) }]));
  }
  values.compRounds = compRounds;
  values.teeMatches = teeMatches;
  assert.equal(validSetup(values), true, `seed ${v.seed}: setup with teams / pairings isn't valid`);
  return { values, basis, members, slots };
}

/** Each player's strokes per round (deterministic), 1 = best player. */
function cards(v: Variant, rounds: number) {
  const r = rng(v.seed * 7 + 3);
  return Array.from({ length: v.players }, (_, p) => Array.from({ length: rounds }, () => PAR.map((par) => Math.max(1, par + Math.floor(r() * 4) - 1 + (p % 3 === 2 ? 1 : 0)))));
}

/** The trip's scoring as the server keeps it: each golfer's own entries for the holes played so far. */
function scoringUpTo(all: number[][][], members: { profileId: string }[], played: (round: number) => number) {
  const out: Record<number, TripRoundScoring> = {};
  all[0].forEach((_, r) => {
    const holes = played(r);
    if (!holes) return;
    out[r + 1] = { roundId: `r${r + 1}`, roundNumber: r + 1, pars: { pars: PAR } as never, groups: [], entries: members.flatMap((m, p) => all[p][r].slice(0, holes).map((strokes, h) =>
      ({ scoredProfileId: m.profileId, enteredByProfileId: m.profileId, hole: h + 1, strokes }))) } as unknown as TripRoundScoring;
  });
  return out;
}

/** Each player's handicap index (net trips): player i plays off 2 + 3i, like a real spread of handicaps. */
const hcpOf = (p: number) => 2 + 3 * p;
/** Handicap strokes per hole, the way every part of the app works them out for a trip round (no course rating yet). */
const receivedOf = (p: number) => { const course = { par: PAR, rating: null, slope: null }; return strokesReceived(courseHandicap(hcpOf(p), course, [0, 18]), course, [0, 18]); };

/** The real team result, worked out here: points, or strokes (net rounds take handicap strokes off). */
function realTeamResult(v: Variant, trip: ReturnType<typeof buildTrip>, all: number[][][]): { leader: 0 | 1 | "tie"; a: number; b: number; byStrokes: boolean } | null {
  const { values, slots, members } = trip;
  const teams = selectionTeamsFrom(values, members.map((m) => m.profileId));
  if (!teams) return null;
  const idx = (id: string) => Number(id.slice(1));
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const win = teamWinOf(values);
  if (win.by !== "points") {
    const count = countedPerTeam(win, [teams.rosters[0].length, teams.rosters[1].length]);
    const netRounds = teamStrokeRoundsOf(values, trip.basis);
    const rounds = slots.filter((s) => included[s.key] !== false).map((s) => ({ result: countingResult({ teams: [teams.rosters[0], teams.rosters[1]], par: PAR, count, points: 0,
      holes: Object.fromEntries(members.map((m) => [m.profileId, all[idx(m.profileId)][s.number - 1]])),
      ...(netRounds.get(s.number)?.net ? { received: Object.fromEntries(members.map((m) => [m.profileId, receivedOf(idx(m.profileId))])) } : {}) }) }));
    const [a, b] = teamStrokeTotals(rounds);
    if (a === null || b === null) return null;
    return { leader: a < b ? 0 : a > b ? 1 : "tie", a, b, byStrokes: true };
  }
  let a = 0, b = 0, any = false;
  for (const slot of slots) {
    if (included[slot.key] === false) continue;
    const comp = formats[slot.key] ?? defaultRoundComp(0);
    const card = (id: string) => all[idx(id)][slot.number - 1];
    if (isCountingScores(comp)) {
      any = true;
      const res = countingResult({ teams: [teams.rosters[0], teams.rosters[1]], par: PAR, count: countOf(comp), points: comp.pointsPerMatch,
        holes: Object.fromEntries(members.map((m) => [m.profileId, card(m.profileId)])),
        ...(comp.scoring !== "Gross" ? { received: Object.fromEntries(members.map((m) => [m.profileId, receivedOf(idx(m.profileId))])) } : {}) });
      a += res.points[0]; b += res.points[1];
      continue;
    }
    if (comp.matchType !== "Match Play") continue;
    const matches = ((values.teeMatches as Record<string, Record<string, { a: number[]; b: number[] }>>)[slot.key]) ?? {};
    for (const m of Object.values(matches)) {
      any = true;
      const net = comp.scoring !== "Gross";
      const best = (side: number[], h: number) => Math.min(...side.map((p) => all[p][slot.number - 1][h] - (net ? receivedOf(p)[h] : 0)));
      const parts = comp.nassau ? [[0, 9], [9, 18], [0, 18]] : [[0, 18]];
      for (const [from, to] of parts) {
        let lead = 0;
        for (let h = from; h < to; h++) lead += Math.sign(best(m.b, h) - best(m.a, h));
        const pts = comp.pointsPerMatch > 0 ? comp.pointsPerMatch : 1;
        if (lead > 0) a += pts; else if (lead < 0) b += pts; else { a += pts / 2; b += pts / 2; }
      }
    }
  }
  if (!any) return null;
  return { leader: a > b ? 0 : a < b ? 1 : "tie", a, b, byStrokes: false };
}

/** How many trips actually reached each check (so a pass isn't just everything skipped). */
const reached = { settled: 0, strokes: 0, points: 0, net: 0, sessions: 0, matches: 0 };

const outcomesOf = (m: Market) => m.kind === "outcomes" ? m.outcomes : m.kind === "twoSided" ? [...m.most, ...m.least] : [];

/** Numbers that must always hold, at any stage. */
function checkMarkets(label: string, markets: Market[]) {
  const text = JSON.stringify(markets);
  assert.ok(!/NaN|Infinity|null,"chance"/.test(text), `${label}: NaN / Infinity in Predict`);
  for (const m of markets) {
    const where = `${label} · ${m.bet}${m.span ? `:${m.span.kind}${m.span.n}` : ""}${m.variant ? `:${m.variant}` : ""}`;
    if (m.kind === "outcomes") {
      const total = m.outcomes.reduce((x, o) => x + o.chance, 0);
      assert.ok(Math.abs(total - 1) < 1e-6, `${where}: outcomes add to ${total}`);
      for (const o of m.outcomes) assert.ok(o.chance >= -1e-9 && o.chance <= 1 + 1e-9, `${where}: chance ${o.chance}`);
    }
    if (m.kind === "twoSided") for (const side of [m.most, m.least]) {
      const total = side.reduce((x, o) => x + o.chance, 0);
      assert.ok(Math.abs(total - 1) < 1e-6, `${where}: most / least adds to ${total}`);
    }
    if (m.kind === "spread") {
      for (let i = 1; i < m.lines.length; i++) assert.ok(m.lines[i].chanceA >= m.lines[i - 1].chanceA - 1e-9, `${where}: spread not increasing`);
      assert.ok(m.lines.some((l) => l.spread === m.defaultSpread), `${where}: default spread isn't a line`);
    }
    if (m.kind === "yesNo") assert.ok(m.chance >= 0 && m.chance <= 1, `${where}: yes/no ${m.chance}`);
    if (m.kind === "matches") for (const t of m.matches) {
      const total = t.chances[0] + t.chances[1] + t.chances[2];
      assert.ok(Math.abs(total - 1) < 1e-6, `${where}: a match's chances add to ${total}`);
    }
    for (const o of outcomesOf(m)) assert.ok(typeof o.label === "string" && o.label.length > 0, `${where}: an outcome has no name`);
  }
}

const VARIANTS: Variant[] = [
  ...Array.from({ length: 160 }, (_, i) => randomVariant(1000 + i)),
  // Targeted cases.
  { seed: 1, players: 8, compete: "team", structure: "two-teams", days: 2, perDay: [1, 1], formats: ["Singles", "Fourball"], winBy: "points", count: 4, nassau: true, net: false, points: 1, leftOut: [], statsOff: [], pairAll: true },
  { seed: 2, players: 5, compete: "both", structure: "two-teams", days: 1, perDay: [2], formats: ["Counting Scores", "Singles"], winBy: "strokes", count: 4, nassau: false, net: false, points: 2, leftOut: [], statsOff: [], pairAll: true },
  { seed: 3, players: 4, compete: "team", structure: "two-teams", days: 1, perDay: [1], formats: ["Stroke Play"], winBy: "points", count: 4, nassau: false, net: false, points: 1, leftOut: [], statsOff: [], pairAll: true },
  { seed: 4, players: 12, compete: "team", structure: "two-teams", days: 3, perDay: [2, 1, 2], formats: ["Scramble", "Alternate Shot", "Chapman", "Shamble", "Counting Scores"], winBy: "counting", count: 3, nassau: false, net: false, points: 1, leftOut: [2], statsOff: [1], pairAll: true },
  { seed: 5, players: 7, compete: "team", structure: "two-teams", days: 2, perDay: [1, 1], formats: ["Singles", "Singles"], winBy: "points", count: 4, nassau: false, net: false, points: 1, leftOut: [], statsOff: [], pairAll: false },
  { seed: 6, players: 6, compete: "both", structure: "pairs", days: 1, perDay: [1], formats: ["Fourball"], winBy: "points", count: 4, nassau: false, net: false, points: 1, leftOut: [], statsOff: [], pairAll: true },
  { seed: 7, players: 4, compete: "individual", structure: "two-teams", days: 2, perDay: [1, 2], formats: ["Stroke Play", "Stroke Play", "Stroke Play"], winBy: "points", count: 4, nassau: false, net: false, points: 1, leftOut: [], statsOff: [], pairAll: true },
];

for (const v of VARIANTS) {
  const name = `seed ${v.seed}: ${v.players}p ${v.compete}${v.compete !== "individual" ? ` ${v.structure}` : ""} · ${v.formats.join("/")} · ${v.winBy}${v.winBy === "counting" ? v.count : ""}${v.nassau ? " · nassau" : ""}${v.net ? " · net" : ""}${v.leftOut.length ? ` · R${v.leftOut} out` : ""}${v.pairAll ? "" : " · unpaired"}`;
  test(name, () => {
    const trip = buildTrip(v);
    const { values, basis, members } = trip;
    const savedTrip = { members } as unknown as SavedGolfTrip;
    const setupSnapshot = { available: true, revision: 1, basis, values } as unknown as TripSetupSnapshot;
    const rounds = v.formats.length;
    const all = cards(v, rounds);
    const isTwoTeams = v.compete !== "individual" && v.structure === "two-teams";

    // The team points board's settings: one entry per competition round, never negative.
    const scoring = roundScoringFrom(trip.slots.map((s) => ({ number: s.number, dayNumber: s.day + 1 })), values.compFormats as Record<string, RoundCompSettings> | undefined,
      values.compRounds as Record<string, boolean>, v.players);
    for (const s of scoring) assert.ok(s.pointsAvailable >= 0 && Number.isFinite(s.pointsAvailable), `points available ${s.pointsAvailable}`);

    // Stages: nothing played · halfway through round 1 · round 1 done · the whole trip done.
    const stages: [string, (r: number) => number][] = [["before", () => 0], ["mid R1", (r) => (r === 0 ? 9 : 0)], ["after R1", (r) => (r === 0 ? 18 : 0)], ["done", () => 18]];
    for (const [stage, played] of stages) {
      const history = v.net ? Object.fromEntries(members.map((m, p) => [m.profileId, { rounds: [], handicapIndex: hcpOf(p) }])) : undefined;
      const setup = tripSetupFromSaved({ savedTrip, setupSnapshot, scoring: scoringUpTo(all, members, played), history });
      if (!isTwoTeams) { if (v.compete === "individual") assert.equal(setup, null, `${stage}: an individual-only trip has no team setup`); continue; }
      if (!setup) {
        // No team bets is only right when nothing decides the team comp (no matches, no counting rounds, won on points).
        const real = realTeamResult(v, trip, all);
        assert.equal(real, null, `${stage}: Predict has no team setup but the team comp has a result`);
        continue;
      }
      const markets = priceTrip(setup, 400, v.seed);
      checkMarkets(`${stage}`, markets);
      // Same inputs → same odds (the phone and the server must agree).
      assert.equal(JSON.stringify(priceTrip(setup, 400, v.seed)), JSON.stringify(markets), `${stage}: odds differ between two identical runs`);
      const winner = markets.find((m) => m.bet === "teamWinner" && !m.span && !m.variant);
      const real = realTeamResult(v, trip, all);
      if (real) assert.ok(winner, `${stage}: the team comp has a result but there's no Team Winner bet`);
      // Settlement: once every round is in, Team Winner is certain and names the real winner.
      if (stage === "done" && winner?.kind === "outcomes" && real && roundsDone(setup).every(Boolean)) {
        const top = [...winner.outcomes].sort((x, y) => y.chance - x.chance)[0];
        const want = real.leader === "tie" ? "tie" : `team${real.leader}`;
        assert.ok(top.chance > 0.999, `done: Team Winner isn't settled (${top.id} ${top.chance.toFixed(3)}; real ${real.a}–${real.b}${real.byStrokes ? " strokes" : " pts"})`);
        assert.equal(top.id, want, `done: Team Winner says ${top.id}, real result ${real.a}–${real.b}${real.byStrokes ? " strokes" : " pts"}`);
        reached.settled++; if (real.byStrokes) reached.strokes++; else reached.points++; if (v.net) reached.net++;
      }
      // A finished round's own Team Winner (the Session version) is settled too.
      const finished = roundsDone(setup);
      for (const m of markets) if (m.bet === "teamWinner" && m.span?.kind === "session" && finished[m.span.n] && m.kind === "outcomes")
      { assert.ok(Math.max(...m.outcomes.map((o) => o.chance)) > 0.999, `${stage}: Round ${m.span.n + 1}'s Team Winner isn't settled after the round`); reached.sessions++; }
      // A finished round's matches are settled too.
      if (stage === "after R1" || stage === "done") {
        const matches = markets.find((m) => m.kind === "matches" && m.round === 0);
        if (matches?.kind === "matches") for (const t of matches.matches) reached.matches++, assert.ok(Math.max(...t.chances) > 0.999, `${stage}: a finished Round 1 match isn't settled (${t.chances.map((c) => c.toFixed(2))})`);
      }
    }
  });
}

test("the checks above really ran (not skipped)", () => {
  console.log(JSON.stringify(reached));
  assert.ok(reached.settled >= 40 && reached.strokes >= 10 && reached.points >= 10 && reached.net >= 5 && reached.sessions >= 40 && reached.matches >= 40, JSON.stringify(reached));
});
