import { marginText } from "./matchHoles.ts";
import { tripRecords, type RecordRow, type TripRecord } from "./records.ts";
import type { Person, RecTrip } from "./types.ts";

/** What the Records page gets (GET /api/app/golf-trips/records): the records plus the cards and matches that prove them. */
export interface RecordsView {
  trips: { id: string; name: string; year: number; /** Still being played: its records say New. */ live: boolean }[];
  people: Record<Person, string>;
  records: TripRecord[];
  cards: Record<string, ProofCard>;
  matches: Record<string, ProofMatch>;
}
/** Holes in the order played: number, par, score, putts. */
export interface ProofCard { who: Person; trip: string; round: number; course: string; holes: [n: number, par: number | null, strokes: number | null, putts: number | null][] }
export interface ProofMatch { trip: string; round: number; course: string; format: string; sides: [Person[], Person[]]; winner: 0 | 1 | "halved"; result: string }
export interface RecordsSeries { key: string; name: string; years: number[] }
export interface RecordsReply {
  series: RecordsSeries[]; key: string | null; year: number | null; view: RecordsView | null;
  /** The folder's look (lib/platform/tripMods.ts); missing on older servers = normal colors. */
  mod?: "maroon-masters" | null;
}

/** `trips`: one series, people already matched across years. */
export function recordsView(trips: RecTrip[], year: number | null): RecordsView {
  const shown = trips.filter((t) => year === null || t.year === year);
  const records = tripRecords(shown), rows = records.flatMap((r) => r.rows);
  const wantCards = new Set(rows.flatMap((r) => r.cards ?? [])), wantMatches = new Set(rows.flatMap((r) => [...(r.match ? [r.match] : []), ...(r.matches ?? [])]));
  return {
    trips: shown.map((t) => ({ id: t.id, name: t.name, year: t.year, live: !t.over })).sort((a, b) => a.year - b.year),
    people: Object.assign({}, ...shown.map((t) => t.names)),
    records,
    cards: Object.fromEntries(shown.flatMap((t) => t.cards).filter((c) => wantCards.has(c.id)).map((c) => [c.id, { who: c.who, trip: c.trip, round: c.round, course: c.course, holes: c.holes.map((h) => [h.n, h.par, h.strokes, h.putts]) } satisfies ProofCard])),
    matches: Object.fromEntries(shown.flatMap((t) => t.matches.filter((m) => wantMatches.has(m.id)).map((m) => [m.id, { trip: t.id, round: m.round, course: t.rounds.find((r) => r.number === m.round)?.course ?? "", format: m.format, sides: m.sides, winner: m.winner,
      result: m.forfeit ? "Forfeit" : m.winner === "halved" ? "Halved" : m.margin ? marginText(m.margin) : "Won" } satisfies ProofMatch]))),
  };
}

/** The rows that share the record: everyone level with the best; every row of a milestone or a course list. */
export function holders(record: TripRecord): RecordRow[] {
  const [best] = record.rows;
  if (!best || record.feat || record.each) return record.rows;
  return record.rows.filter((r) => Math.abs(r.value - best.value) < 1e-9 && Math.abs((r.sub ?? 0) - (best.sub ?? 0)) < 1e-9);
}
/** "team:Maroon" → "Maroon"; a person → their name. */
export const whoName = (view: Pick<RecordsView, "people">, who: Person) => who.startsWith("team:") ? who.slice(5) : view.people[who] ?? "Unknown player";
