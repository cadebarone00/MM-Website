import { matchWinPct, normalizeCompetitor, type GolfMatchPairing, type GolfMatchSide } from "./golfTripPreviewFixture.ts";
import { pairingStatus, sideScore } from "./golfTab.ts";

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
  const standing = (opts.net ? pairing.net ?? pairing.gross : pairing.gross) ?? null;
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
