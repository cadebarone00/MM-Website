import type { CompetitionStructure } from "./golfTripNavigation.ts";
import { matchScoring, normalizeCompetitor, type GolfMatchPairing, type GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { pairingStatus, teeTimeLabel } from "./golfTab.ts";
import { withHoleStandings } from "./matchCenter.ts";
import type { TeamPaint } from "./teamPaint.ts";
import { toParLabel } from "./teamWin.ts";
import type { MomRound } from "./momNotifications.ts";

/**
 * Trip Home → "My Day" (project_specs.md "Trip Home — My Day snapshot", owner 2026-12-14): what *I'm* doing today, picked
 * from data Home already has. The state: my match (team competition), else my own round (name · thru · score to par),
 * each before / live / final. Two rounds in one day: the one I'm playing now, else my next, else my last. Null = I'm not
 * playing today (Home falls back to its Mom content). Pure; golf terms (E, −2).
 */
export type MySnapshot = {
  kind: "match" | "individual"; phase: "before" | "live" | "final"; round: number;
  /** "Round 3 · Alternate Shot" (drawn as a small caps label). */
  label: string; course: string;
  /** My side's names (a pair is "Cade & Cam"), and the other side's (matches only). */
  me: string; them: string | null;
  /** The big text ("2 UP", "WON", "−2", "1:30 PM") and the small text under it ("THRU 11", "3&2", "TEE TIME"). */
  main: string; sub: string;
  /** Who's ahead, and which team I'm on (0 = the left / first team) for the glow. */
  lead: "me" | "them" | null; mySide: 0 | 1 | null;
  /** The match's place among that round's matches (the Golf tab's list order); null for an individual round. */
  matchIndex: number | null;
};

export type MySnapshotInput = {
  /** Trip-local today, "YYYY-MM-DD". */ today: string;
  viewerName: string | null;
  /** The trip board: every round's matches, the leaderboard (today's holes) and the round it's showing. */ match: GolfMatchPreview;
  structure: CompetitionStructure;
  rounds: MomRound[];
  /** The rounds I'm on the tee sheet for, with my tee time ("HH:mm", null = none set). */ myTees: { round: number; time: string | null }[];
  /** My group has teed off today (the Golf tab's "round started"): a match shows under way even before its first hole is in. */ started: boolean;
};

const firstName = (name: string) => name.split(/\s+/)[0] ?? name;
/** A pair is "Cade & Cam"; a one-on-one keeps the full name. */
const sideName = (names: string[]) => names.length > 1 ? names.map(firstName).join(" & ") : names[0] ?? "";

export function mySnapshot(input: MySnapshotInput): MySnapshot | null {
  const { today, viewerName } = input;
  if (!viewerName) return null;
  // The Golf tab's own reading of every match (standing, thru and result from the hole scores), so Home never disagrees with it.
  const match = withHoleStandings(input.match);
  const net = matchScoring(match) === "Net";
  const candidates = input.rounds.filter((round) => round.date === today).flatMap((round): MySnapshot[] => {
    const mine = pairingsOf(match, round.number).find(({ pairing }) => [pairing.left, pairing.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === viewerName)));
    const tee = input.myTees.find((t) => t.round === round.number);
    const label = `Round ${round.number}${round.format ? ` · ${round.format}` : ""}`;
    if (mine) return [matchSnapshot(mine.pairing, mine.index, round, label, viewerName, net, tee?.time ?? null, input.started && round.number === match.round)];
    const row = round.number === match.round ? match.leaderboard.find((r) => r.golfer.name === viewerName) : undefined;
    if (!tee && !(row && row.thru)) return [];
    // A round with no match of mine: my own round (score to par for the round on the board).
    const phase = round.number > match.round ? "before" : round.number < match.round ? "final" : !row?.thru ? "before" : row.thru === "F" ? "final" : "live";
    const score = row && round.number === match.round ? (net ? row.netToday : row.today) : "";
    // No individual score on the board (a team-only trip's Counting Scores round): work it out from my own holes.
    const toPar = score && score !== "—" ? score : row && round.number === match.round ? scoreFromHoles(row.holes, match.par) : "";
    const tee24 = tee?.time ?? null;
    return [{ kind: "individual", phase, round: round.number, label, course: round.course, me: viewerName, them: null,
      main: phase === "before" ? teeText(tee24) : toPar, sub: phase === "before" ? "TEE TIME" : phase === "final" ? "FINAL" : (row?.thru ?? "").toUpperCase(),
      lead: null, mySide: null, matchIndex: null }];
  });
  return candidates.find((c) => c.phase === "live") ?? candidates.filter((c) => c.phase === "before").sort((a, b) => a.round - b.round)[0]
    ?? candidates.filter((c) => c.phase === "final").sort((a, b) => b.round - a.round)[0] ?? null;
}

/** A round's matches in the Golf tab's list order, each with its place in that list. */
const pairingsOf = (match: GolfMatchPreview, round: number) => match.matches.filter((p) => (p.round ?? match.round) === round).map((pairing, index) => ({ pairing, index }));
const teeText = (time: string | null) => time ? teeTimeLabel(time) : "TBD";

/** My score to par over the holes I've entered ("E", "−1", "+3"), or "" with no holes or no par yet. */
function scoreFromHoles(holes: (number | null)[], par: number[] | undefined): string {
  if (!par || par.length !== 18) return "";
  const played = holes.flatMap((strokes, i) => strokes === null ? [] : [strokes - par[i]]);
  return played.length ? toParLabel(played.reduce((sum, d) => sum + d, 0)) : "";
}

function matchSnapshot(pairing: GolfMatchPairing, index: number, round: MomRound, label: string, viewerName: string, net: boolean, tee: string | null, started: boolean): MySnapshot {
  const left = normalizeCompetitor(pairing.left), right = pairing.right ? normalizeCompetitor(pairing.right) : null;
  const iAmLeft = left.golfers.some((g) => g.name === viewerName);
  const standing = (net ? pairing.net ?? pairing.gross : pairing.gross) ?? null;
  const status = pairingStatus(left, right ?? undefined, standing, pairing.result, started);
  const mine = sideName((iAmLeft ? left : right!)?.golfers.map((g) => g.name) ?? []);
  const theirs = (iAmLeft ? right : left)?.golfers.map((g) => g.name) ?? [];
  const lead: "me" | "them" | null = !standing?.leader ? null : (standing.leader === "left") === iAmLeft ? "me" : "them";
  const up = standing?.up ?? 0;
  const base = { kind: "match" as const, round: round.number, label, course: round.course, me: mine, them: sideName(theirs) || null, lead, mySide: (iAmLeft ? 0 : 1) as 0 | 1, matchIndex: index };
  if (status.kind === "final") return { ...base, phase: "final", main: lead === "me" ? "WON" : lead === "them" ? "LOST" : "HALVED", sub: lead ? status.text : "" };
  if (status.kind === "thru") return { ...base, phase: "live", main: lead === "me" ? `${up} UP` : lead === "them" ? `${up} DOWN` : "ALL SQUARE", sub: status.holes ? `THRU ${status.holes}` : "" };
  return { ...base, phase: "before", main: teeText(tee), sub: "TEE TIME" };
}

/** The glow behind My Day: MY team's color, always on the left where my name is (owner 2026-12-14); none outside a match. */
export function myGlow(mine: MySnapshot, paint?: [TeamPaint, TeamPaint]): { color: string; corner: "left" } | null {
  if (!paint || mine.mySide === null) return null;
  return { color: paint[mine.mySide].glow, corner: "left" };
}

/** Where a tap on My Day goes (owner 2026-12-14: straight to what it shows). Start round / my scoring only open for the round they are for. */
export type MineTap = "match" | "start" | "scoring" | "card" | "golf";
export function mineTap(mine: MySnapshot, open: { startRound: number | null; scoringRound: number | null }): MineTap {
  if (mine.kind === "match") return "match";
  if (mine.phase === "before") return open.startRound === mine.round ? "start" : "golf";
  if (mine.phase === "live" && open.scoringRound === mine.round) return "scoring";
  return "card";
}
