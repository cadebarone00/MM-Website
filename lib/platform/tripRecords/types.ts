/**
 * Trip Records (project_specs.md "Trip Records in the Trip Archive", owner 2026-12-20): every trip, past or current, read
 * into one shape. Records are worked out from this each time and never stored, so a correction can't leave a stale record.
 */
/** One person across trips: their account id, or "name:<full name>" for someone with no account. */
export type Person = string;
export type Side = 0 | 1;

export interface RecHole { n: number; par: number | null; strokes: number | null; putts: number | null; fairway: "left" | "center" | "right" | "miss" | null; gir: boolean | null }
/** A player's own-ball card. `holes` are in the order played (a shotgun start begins elsewhere). */
export interface RecCard { id: string; trip: string; round: number; who: Person; course: string; courseKey: string; size: 9 | 18; holes: RecHole[];
  /** Whole handicap strokes for the round; null when the trip saved none. */ handicap: number | null }
export interface RecMatch { id: string; trip: string; round: number; format: string; sides: [Person[], Person[]]; winner: Side | "halved"; forfeit: boolean;
  /** Each hole played to the end: 1 = side 0 won it, -1 = side 1, 0 = halved; with the hole numbers. null = not known. */
  holes: { n: number; won: -1 | 0 | 1 }[] | null;
  /** The finish ("3 & 2" = up 3, left 2; "1 up" = up 1, left 0); null = not known, halved or a forfeit. */
  margin: { up: number; left: number } | null;
  /** A shared-ball match's score per hole for each side. */ shared: { par: number; scores: [number, number] }[] | null }
export interface RecRound { number: number; date: string | null; course: string; courseKey: string; format: string; size: 9 | 18; /** Everyone plays their own ball. */ own: boolean }
export interface RecTeams { names: [string, string]; totals: [number, number] | null; winner: Side | "tied" | null; byStrokes: boolean; rounds: { round: number; points: [number, number] }[] }
export interface RecTrip { id: string; name: string; year: number; start: string; /** Finished: titles and whole-trip records count. */ over: boolean;
  people: Person[]; sideOf: Record<Person, Side | null>; rounds: RecRound[]; cards: RecCard[]; matches: RecMatch[]; teams: RecTeams | null;
  /** Final places in the individual competition; null = there wasn't one. */ places: Record<Person, number> | null;
  /** The individual winner was the lowest gross score to par. */ grossTitle: boolean;
  names: Record<Person, string> }

/** A number a fix rule changed, or a card left out; for the owner's report. */
export interface Fix { trip: string; round: number; who: string; hole: number | null; rule: "score-beats-putts" | "website-fills-gap" | "green-from-score" | "left-out"; from: string; to: string }
