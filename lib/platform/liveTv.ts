/**
 * The Maroon Live, Step 4 (project_specs.md, "Feature: The Maroon Live"): TV mode, a BlueGolf-style scrolling
 * leaderboard for a big screen. The shapes the board draws and the small rules it follows. Pure, no React.
 */

export type TvShow = "individual" | "match" | "both";

/**
 * Where the event is (owner 2026-11-22): before it starts, a round being played, between two rounds, or finished.
 * The top right reads Upcoming / Live (red) / Up next / Final, with `roundLabel` under it.
 */
export const TV_PHASES = ["before", "live", "between", "final"] as const;
export type TvPhase = (typeof TV_PHASES)[number];
export const isTvPhase = (value: unknown): value is TvPhase => (TV_PHASES as readonly unknown[]).includes(value);
export const TV_PHASE_WORD: Record<TvPhase, string> = { before: "Upcoming", live: "Live", between: "Up next", final: "Final" };

/** One line of the header status: the word, the round (null = a single-round event) and its course. */
export interface TvStatusItem { word: "Upcoming" | "Live" | "Final"; round: number | null; course: string | null }

/** One golfer on the individual board. `total` / `today`: strokes to par (null = no score yet). */
export interface TvPlayerRow { position: string; name: string; team?: string | null; total: number | null; today: number | null; thru: string;
  /** First player of a new tee-time group (listed by group, before a round): the board draws a thin line above them. */
  groupStart?: boolean }
/**
 * One match on the match play board, drawn like the app's Matches list: names on their sides; in the middle the match
 * number over `middle` ("Thru 12", "F" or the tee time "8:40"). `score`: the match score ("2 UP", "3&2", "AS"; "" before it
 * starts), shown on the leader's half (on both halves when it's "AS"). `leader`: who's up / won (null = all square).
 */
export interface TvMatchRow { number: number; left: string; right: string; middle: string; score: string; leader: "left" | "right" | null;
  /** Pairs / 3-Ball / 4-Ball (more than two teams): each side's own team color and its players, under the team name. */
  leftColor?: string; rightColor?: string; leftPlayers?: string; rightPlayers?: string }

/** The score each half shows: the leader's score on their half, "AS" on both, nothing before the match starts. */
export function tvSideScore(row: TvMatchRow, side: "left" | "right"): string {
  if (!row.score) return "";
  return row.leader === null ? row.score : row.leader === side ? row.score : "";
}
export interface TvTeam { name: string; color: string; points: number; /** A trip won by strokes: the team's total to par, shown in place of its points. */ total?: number | null }
/** One team of a Pairs / 3-Ball / 4-Ball trip: match points and record, or strokes to par. */
export interface TvStandingRow { position: string; name: string; points?: string; record?: string; total?: number | null; today?: number | null; thru?: string }
export interface TvBoardData {
  eventName: string; roundLabel: string; phase: TvPhase;
  /** Under the name, top middle: a trip's location, or the course for a tournament / league; null hides it. */
  place: string | null;
  individual: TvPlayerRow[] | null;
  /** The individual board counts Stableford points: `total` / `today` are points, most first. */ stableford?: boolean;
  /** Pairs / 3-Ball / 4-Ball: every team's place on the trip. */ standings?: { by: "points" | "strokes"; rows: TvStandingRow[] } | null;
  /** `teamHeader: false`: more than two teams (Pairs / 3-Ball / 4-Ball), so no "Tigers · to win · Rebels" line, just the matches. */
  match: { teams: [TvTeam, TvTeam]; toWin: number | null; matches: TvMatchRow[]; teamHeader?: boolean; /** A trip won by strokes: what stands between the two totals ("Best 4", "Strokes"). */ strokes?: string } | null;
  /** The status under the event header (owner 2026-12-14): one item, or two that fade in and out between rounds ("Final" for the round just played, "Upcoming" for the next). */
  statusItems?: TvStatusItem[];
  /** A trip with a 2-team competition that has no matches made yet: the teams still show in the event header (the match board stays off). */
  headerTeams?: { teams: [TvTeam, TvTeam]; toWin: number | null } | null;
}

/** "E", "-3", "+2", or "–" with no score. */
export function toParText(value: number | null): string {
  if (value == null) return "–";
  return value === 0 ? "E" : value > 0 ? `+${value}` : String(value);
}

/** A player's total or round on the board: strokes to par, or Stableford points. */
export const tvScoreText = (data: Pick<TvBoardData, "stableford">, value: number | null) => (data.stableford && value !== null ? String(value) : toParText(value));
/** A team's number in the header: match points, or its total to par on a trip won by strokes. */
export const tvTeamText = (team: TvTeam) => (team.total !== undefined ? toParText(team.total) : pointsText(team.points));

/** Which boards take turns: what the organizer picked, limited to the boards this event actually has. */
export type TvBoardKind = "individual" | "standings" | "match";
export function tvBoards(data: TvBoardData, show: TvShow): TvBoardKind[] {
  const has = { individual: Boolean(data.individual?.length), standings: Boolean(data.standings?.rows.length), match: Boolean(data.match) };
  const wanted: TvBoardKind[] = show === "both" ? ["individual", "standings", "match"] : show === "match" ? ["standings", "match"] : [show];
  const boards = wanted.filter((board) => has[board]);
  return boards.length ? boards : (["individual", "standings", "match"] as const).filter((board) => has[board]);
}

export const isTvShow = (value: unknown): value is TvShow => value === "individual" || value === "match" || value === "both";

/** Points shown as golf boards do: 4½, not 4.5. */
export function pointsText(points: number): string {
  const whole = Math.floor(points);
  return points - whole === 0.5 ? `${whole || ""}½` : String(points);
}
