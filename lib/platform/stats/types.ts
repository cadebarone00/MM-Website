/**
 * The Stats truth (docs/superpowers/specs/2026-12-30-stats-truth-design.md, owner 2026-12-30): every stat in Balata is
 * counted from these shapes by `statsFor` (count.ts). A screen, push or share picture shows these numbers and never
 * counts a scorecard itself.
 */
export type Fairway = "left" | "center" | "right" | "miss";

/** One hole as it is counted. null = not played / not recorded / not known. `gir` is the box the player ticked. */
export interface StatHole { n: number; par: number | null; strokes: number | null; putts: number | null; fairway: Fairway | null; gir: boolean | null }

/** Where a card came from. "old" = rounds from before the app (legacy and History rows in player_rounds). */
export type CardSource = "trip" | "imported" | "play" | "league" | "tourney" | "tournament" | "old";

/**
 * One player's own-ball card. Shared-ball rounds (alt shot, scramble) never become a StatCard.
 * `holes` are in the order played. A total-only round has no holes and a `total`.
 * A trip card is the card as SUBMITTED on the trip (the trip's one true value); a player's later stat edit only changes
 * their player_rounds row, which is what the profile readers use.
 */
export interface StatCard {
  id: string; who: string; source: CardSource; trip?: string; round?: number; date: string | null; size: 9 | 18;
  /** false = still being played; counted only when the caller asks for cards in progress (live screens). */
  submitted: boolean;
  holes: StatHole[]; total?: number;
  /** The course's name, for the hole and stretch tables (tables.ts); cards without one are left out of them. */ course?: string;
}

/** Something a reader or the counter did not count, for the report. Nothing is ever guessed in its place. */
export interface StatNote { card: string; who: string; hole: number | null; rule: "putts-do-not-fit" | "no-pars"; detail: string }
