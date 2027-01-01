import { matchWinPct, normalizeCompetitor, type GolfMatchPairing, type GolfMatchSide } from "./golfTripPreviewFixture.ts";
import { pairingStatus, sideScore, teeTimeLabel } from "./golfTab.ts";

/**
 * What one match box shows (the Golf tab's match list and the match slide-up, owner 2026-12-15: the sheet's top box is
 * "exactly the match box we have on the Golf tab"): each side's names and score, the middle (THRU holes / tee time /
 * final), who leads, the win chance (Predict on) and the round stats (Player Stats on). One function, so the two screens
 * can never disagree. Pure.
 */
export type MatchBoxSide = { names: string[]; fallback?: string; score: string };
export type MatchBoxView = {
  status: ReturnType<typeof pairingStatus>; leader: "left" | "right" | null;
  left: MatchBoxSide; right: MatchBoxSide;
  /** The left side's chance to win, 0–100; null = Predict is off. */ winPct: number | null;
  /** Each side's round stats, or null when Player Stats is off. */ stats: [GolfMatchSide | undefined, GolfMatchSide | undefined] | null;
};

/**
 * `pairing` should have its standing, thru and result worked out from the hole scores (`withHoleStandings`).
 * `net`: show the net standing. `roundStarted`: the round has teed off, so a match with no hole in yet shows THRU, not a tee time.
 */
export function matchBoxView(pairing: GolfMatchPairing, opts: { net: boolean; roundStarted: boolean; predictOn: boolean; showStats: boolean }): MatchBoxView {
  const left = normalizeCompetitor(pairing.left);
  const right = pairing.right ? normalizeCompetitor(pairing.right) : undefined;
  // A Net round before handicaps exist has no net standing yet: show gross instead.
  // A Net round on a real trip has ONLY a net standing (the results engine works out just the one that counts), so a
  // box asked for gross shows that rather than no leader at all (review 2026-12-31). A Gross round is unchanged.
  const standing = (opts.net ? pairing.net ?? pairing.gross : pairing.gross ?? pairing.net) ?? null;
  const status = pairingStatus(left, right, standing, pairing.result, opts.roundStarted);
  // Before it starts there's no leader, so no glow.
  const shown = status.kind === "tee" ? null : standing;
  const leader = shown?.leader === "left" || shown?.leader === "right" ? shown.leader : null;
  // Win chance (website GolfMatchup): the match's own numbers when it has them (gross), else from its standing.
  const holes = status.kind === "thru" ? status.holes : status.kind === "final" ? 18 : 0;
  const leftPct = !opts.net && pairing.sides ? pairing.sides[0].winPct : matchWinPct(standing, holes, status.kind === "final");
  return {
    status, leader,
    // A match that carries its own side scores (an imported trip's points) shows those.
    left: { names: left.golfers.map((g) => g.name), fallback: left.name, score: pairing.sideScores?.[0] ?? sideScore(status, shown, "left") },
    right: { names: right?.golfers.map((g) => g.name) ?? [], fallback: right?.name ?? "—", score: pairing.sideScores?.[1] ?? sideScore(status, shown, "right") },
    winPct: opts.predictOn ? leftPct : null,
    stats: opts.showStats ? pairing.sides ?? [undefined, undefined] : null,
  };
}

/** The match box as one line for a screen reader (it used to be one status pill): the sides, then who leads and thru / the result / the tee time. */
export function matchBoxSummary(view: MatchBoxView, number: number): string {
  const names = (side: MatchBoxSide) => side.names.join(" and ") || side.fallback || "TBD";
  const lead = view.leader ? names(view[view.leader]) : null;
  const score = view.leader ? view[view.leader].score : "";
  const { status } = view;
  const state = status.kind === "tee" ? `Tees off ${teeTimeLabel(status.time) || "time not set"}`
    : status.kind === "final" ? (lead ? `${lead} won ${score}` : "Halved")
    : `${lead ? `${lead} ${score}` : "All square"} thru ${status.holes}`;
  return `Match ${number}: ${names(view.left)} against ${names(view.right)}. ${state}`;
}
