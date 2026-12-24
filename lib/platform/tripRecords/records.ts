import { clinchAt, marginText } from "./matchHoles.ts";
import type { Person, RecCard, RecHole, RecMatch, RecTrip, Side } from "./types.ts";

/**
 * Every Trip Record (project_specs.md, owner 2026-12-20). Each is worked out from the cards and matches, best first, with
 * ties. scripts/records/audit.py works every one out again on its own; keep the two in step (its check fails otherwise).
 */
export interface RecordRow { value: number; text: string; who: Person[]; trip?: string; round?: number; course?: string; /** Hole numbers that counted. */ holes?: number[];
  /** Cards that prove it. */ cards?: string[]; match?: string; /** Several matches that prove it, in order. */ matches?: string[];
  /** A streak across rounds: the hole it started on and the hole it ended on. */ span?: [{ round: number; hole: number }, { round: number; hole: number }];
  /** Breaks equal values (bigger first). */ sub?: number; /** A career number, trip by trip. */ parts?: { trip: string; text: string }[] }
export interface TripRecord { id: string; section: string; name: string; rows: RecordRow[]; /** How many there are in all. */ total: number; /** How many share the best. */ tied: number;
  /** One row per course or season, not a ranking. */ each?: true; /** Something to do, not a number to beat: in the order done. */ feat?: true }
export const SECTIONS = ["Round", "Holes", "Streaks", "Tee and Greens", "Putting", "One Trip", "Career", "Matches", "Partners and Rivals", "Teams", "Courses", "Field", "Milestones"] as const;

const EPS = 1e-9, TOP = 10, MOST_ROWS = 25;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const toParText = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
const avgPar = (n: number) => { const v = n.toFixed(2); return Number(v) === 0 ? "E" : n > 0 ? `+${v}` : v; };
const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;
const by = <T, K>(xs: T[], key: (x: T) => K) => { const m = new Map<K, T[]>(); for (const x of xs) { const k = key(x), list = m.get(k); if (list) list.push(x); else m.set(k, [x]); } return m; };

type Scored = RecHole & { par: number; strokes: number };
const scored = (c: RecCard) => c.holes.filter((h): h is Scored => h.strokes !== null && h.par !== null);
const d = (h: Scored) => h.strokes - h.par;
const complete = (c: RecCard) => scored(c).length === c.size;
/** A real 18: every hole in, not a par-3 course. */
export const full18 = (c: RecCard) => c.size === 18 && complete(c) && !c.holes.every((h) => h.par === 3);
const strokes = (hs: Scored[]) => sum(hs.map((h) => h.strokes));
const over = (hs: Scored[]) => sum(hs.map(d));

interface Match2 extends RecMatch { tripAt: number }
type WL = { w: number; l: number; h: number };
const wlText = (r: WL) => `${r.w}-${r.l}${r.h ? `-${r.h}` : ""}`;
const wlPct = (r: WL) => (r.w + r.h / 2) / (r.w + r.l + r.h);
const teamKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|team) /, "");

/** `trips`: one series, oldest first not required. Every record is returned; no rows = nobody has done it. */
export function tripRecords(input: RecTrip[]): TripRecord[] {
  const trips = [...input].sort((a, b) => a.start.localeCompare(b.start));
  const tripOf = new Map(trips.map((t) => [t.id, t]));
  const over_ = trips.filter((t) => t.over);
  const cards = trips.flatMap((t) => [...t.cards].sort((a, b) => a.round - b.round));
  const matches: Match2[] = trips.flatMap((t, i) => [...t.matches].sort((a, b) => a.round - b.round).map((m) => ({ ...m, tripAt: i })));
  const people = [...new Set(trips.flatMap((t) => t.people))];
  const full = cards.filter(full18);
  const out: TripRecord[] = [];
  const same = (a: RecordRow, b: RecordRow) => Math.abs(a.value - b.value) < EPS && Math.abs((a.sub ?? 0) - (b.sub ?? 0)) < EPS;

  /** A long list keeps everyone's first row, then the earliest others, in order. */
  const keep = (list: RecordRow[]) => {
    if (list.length <= MOST_ROWS) return list;
    const seen = new Set<Person>(), firsts = new Set(list.filter((r) => r.who.filter((w) => !seen.has(w) && seen.add(w)).length));
    let room = MOST_ROWS - firsts.size;
    return list.filter((r) => firsts.has(r) || room-- > 0);
  };
  const rank = (section: (typeof SECTIONS)[number], id: string, name: string, way: "high" | "low", rows: (RecordRow | null)[]) => {
    const list = rows.filter((r): r is RecordRow => r !== null).sort((a, b) => (Math.abs(a.value - b.value) < EPS ? 0 : way === "high" ? b.value - a.value : a.value - b.value) || (b.sub ?? 0) - (a.sub ?? 0));
    // Career lists keep everyone: a player's page reads their own totals from them.
    const top = section === "Career" ? MOST_ROWS : TOP;
    const cut = list.length > top ? list.findIndex((r, i) => i >= top && !same(r, list[top - 1])) : -1;
    out.push({ id, section, name, rows: keep(list.slice(0, cut < 0 ? list.length : cut)), total: list.length, tied: list.filter((x) => same(x, list[0])).length });
  };
  const each = (section: (typeof SECTIONS)[number], id: string, name: string, rows: RecordRow[]) => out.push({ id, section, name, rows, total: rows.length, tied: 0, each: true });
  const feat = (id: string, name: string, rows: (RecordRow | null)[]) => { const list = rows.filter((r): r is RecordRow => r !== null); out.push({ id, section: "Milestones", name, rows: keep(list), total: list.length, tied: 0, feat: true }); };

  const on = (c: RecCard, value: number, text: string, hs?: RecHole[]): RecordRow => ({ value, text, who: [c.who], trip: c.trip, round: c.round, course: c.course, cards: [c.id], ...(hs ? { holes: hs.map((h) => h.n) } : {}) });
  const perCard = (list: RecCard[], of: (c: RecCard, hs: Scored[]) => RecordRow | null) => list.map((c) => of(c, scored(c)));
  const count = (pick: (h: Scored) => boolean) => (c: RecCard, hs: Scored[]) => { const got = hs.filter(pick); return on(c, got.length, String(got.length), got); };
  const birdie = (h: Scored) => d(h) <= -1, parOrBetter = (h: Scored) => d(h) <= 0, bogey = (h: Scored) => d(h) === 1, double = (h: Scored) => d(h) >= 2;

  // ---------------------------------------------------------------- Round
  const R = "Round";
  rank(R, "round.low", "Lowest Round", "low", perCard(full, (c, hs) => on(c, strokes(hs), String(strokes(hs)))));
  rank(R, "round.toPar", "Lowest To Par", "low", perCard(full, (c, hs) => on(c, over(hs), toParText(over(hs)))));
  // Each record's opposite (owner 2026-12-23): the same cards and rule, sorted the other way.
  rank(R, "round.toParHigh", "Highest To Par", "high", perCard(full, (c, hs) => on(c, over(hs), toParText(over(hs)))));
  const net = (c: RecCard, hs: Scored[]) => c.handicap === null ? null : on(c, strokes(hs) - c.handicap, String(strokes(hs) - c.handicap));
  if (cards.some((c) => c.handicap !== null)) { rank(R, "round.net", "Lowest Net Round", "low", perCard(full, net)); rank(R, "round.netHigh", "Highest Net Round", "high", perCard(full, net)); }
  const front = (hs: Scored[]) => hs.filter((h) => h.n <= 9), back = (hs: Scored[]) => hs.filter((h) => h.n > 9);
  const frontRow = (c: RecCard, hs: Scored[]) => on(c, strokes(front(hs)), String(strokes(front(hs))), front(hs)), backRow = (c: RecCard, hs: Scored[]) => on(c, strokes(back(hs)), String(strokes(back(hs))), back(hs));
  rank(R, "round.front", "Lowest Front Nine", "low", perCard(full, frontRow));
  rank(R, "round.frontHigh", "Highest Front Nine", "high", perCard(full, frontRow));
  rank(R, "round.back", "Lowest Back Nine", "low", perCard(full, backRow));
  rank(R, "round.backHigh", "Highest Back Nine", "high", perCard(full, backRow));
  const nines_ = cards.filter((c) => c.size === 9 && complete(c)), nineRow = (c: RecCard, hs: Scored[]) => on(c, over(hs), `${strokes(hs)} (${toParText(over(hs))})`);
  rank(R, "round.nineHole", "Lowest 9-Hole Round", "low", perCard(nines_, nineRow));
  rank(R, "round.nineHoleHigh", "Highest 9-Hole Round", "high", perCard(nines_, nineRow));
  rank(R, "round.high", "Highest Round", "high", perCard(full, (c, hs) => on(c, strokes(hs), String(strokes(hs)))));
  rank(R, "round.birdies", "Most Birdies", "high", perCard(full, count(birdie)));
  rank(R, "round.fewestBirdies", "Fewest Birdies", "low", perCard(full, count(birdie)));
  rank(R, "round.pars", "Most Pars", "high", perCard(full, count((h) => d(h) === 0)));
  rank(R, "round.fewestPars", "Fewest Pars", "low", perCard(full, count((h) => d(h) === 0)));
  rank(R, "round.bogeys", "Most Bogeys", "high", perCard(full, count(bogey)));
  rank(R, "round.fewestBogeys", "Fewest Bogeys or Worse", "low", perCard(full, count((h) => d(h) >= 1)));
  rank(R, "round.doubles", "Most Doubles or Worse", "high", perCard(full, count(double)));
  rank(R, "round.fewestDoubles", "Fewest Doubles or Worse", "low", perCard(full, count(double)));
  const swing = (hs: Scored[]) => over(front(hs)) - over(back(hs));
  const nines = (hs: Scored[]) => `${strokes(front(hs))} to ${strokes(back(hs))}`;
  rank(R, "round.comeback", "Best Back Nine Turnaround", "high", perCard(full, (c, hs) => swing(hs) > 0 ? on(c, swing(hs), nines(hs)) : null));
  rank(R, "round.collapse", "Biggest Back Nine Collapse", "high", perCard(full, (c, hs) => swing(hs) < 0 ? on(c, -swing(hs), nines(hs)) : null));
  const lowRun = (size: number) => (c: RecCard, hs: Scored[]) => { let best: Scored[] = []; for (let i = 0; i + size <= hs.length; i++) { const part = hs.slice(i, i + size); if (!best.length || over(part) < over(best)) best = part; } return best.length ? on(c, over(best), toParText(over(best)), best) : null; };
  const highRun = (size: number) => (c: RecCard, hs: Scored[]) => { let worst: Scored[] = []; for (let i = 0; i + size <= hs.length; i++) { const part = hs.slice(i, i + size); if (!worst.length || over(part) > over(worst)) worst = part; } return worst.length ? on(c, over(worst), toParText(over(worst)), worst) : null; };
  const first3 = (c: RecCard, hs: Scored[]) => on(c, over(hs.slice(0, 3)), toParText(over(hs.slice(0, 3))), hs.slice(0, 3)), last3 = (c: RecCard, hs: Scored[]) => on(c, over(hs.slice(-3)), toParText(over(hs.slice(-3))), hs.slice(-3));
  rank(R, "round.start", "Best Start, First 3 Holes", "low", perCard(full, first3));
  rank(R, "round.startWorst", "Worst Start, First 3 Holes", "high", perCard(full, first3));
  rank(R, "round.finish", "Best Finish, Last 3 Holes", "low", perCard(full, last3));
  rank(R, "round.finishWorst", "Worst Finish, Last 3 Holes", "high", perCard(full, last3));
  rank(R, "round.stretch3", "Best 3-Hole Stretch", "low", perCard(full, lowRun(3)));
  rank(R, "round.stretch3Worst", "Worst 3-Hole Stretch", "high", perCard(full, highRun(3)));
  rank(R, "round.stretch6", "Best 6-Hole Stretch", "low", perCard(full, lowRun(6)));
  rank(R, "round.stretch6Worst", "Worst 6-Hole Stretch", "high", perCard(full, highRun(6)));
  const kinds = (hs: Scored[]) => new Set(hs.map((h) => h.strokes)).size;
  rank(R, "round.fewestKinds", "Fewest Different Scores on a Card", "low", perCard(full, (c, hs) => on(c, kinds(hs), String(kinds(hs)))));
  rank(R, "round.mostKinds", "Most Different Scores on a Card", "high", perCard(full, (c, hs) => on(c, kinds(hs), String(kinds(hs)))));
  for (const par of [3, 4, 5]) for (const [way, id, name] of [["low", `round.par${par}s`, `Best on Par ${par}s`], ["high", `round.par${par}sWorst`, `Worst on Par ${par}s`]] as const)
    rank(R, id, name, way, perCard(full, (c, hs) => { const got = hs.filter((h) => h.par === par); return got.length >= 2 ? on(c, over(got), toParText(over(got)), got) : null; }));

  // ---------------------------------------------------------------- Holes
  const H = "Holes";
  const holesOf = cards.flatMap((c) => scored(c).map((h) => ({ c, h })));
  for (const par of [3, 4, 5]) for (const [way, id, name] of [["low", `hole.low${par}`, `Lowest Score on a Par ${par}`], ["high", `hole.high${par}`, `Highest Score on a Par ${par}`]] as const)
    rank(H, id, name, way, holesOf.filter((x) => x.h.par === par).map(({ c, h }) => on(c, h.strokes, String(h.strokes), [h])));
  rank(H, "hole.high", "Highest Score on a Hole", "high", holesOf.map(({ c, h }) => on(c, h.strokes, String(h.strokes), [h])));
  rank(H, "hole.blowup", "Biggest Blow-Up To Par", "high", holesOf.filter((x) => d(x.h) > 0).map(({ c, h }) => on(c, d(h), toParText(d(h)), [h])));
  rank(H, "hole.bestToPar", "Best Score To Par on a Hole", "low", holesOf.filter((x) => d(x.h) < 0).map(({ c, h }) => on(c, d(h), toParText(d(h)), [h])));
  const spots = [...by(holesOf, ({ c, h }) => `${c.courseKey}#${h.n}#${h.par}`).values()];
  const spot = (list: typeof holesOf, value: number, text: string, sub?: number): RecordRow => ({ value, text, who: [], course: list[0].c.course, holes: [list[0].h.n], cards: list.map((x) => x.c.id), ...(sub === undefined ? {} : { sub }) });
  const mean = (list: typeof holesOf) => sum(list.map((x) => d(x.h))) / list.length;
  const played4 = spots.filter((l) => l.length >= 4);
  rank(H, "hole.hardest", "Hardest Hole", "high", played4.map((l) => spot(l, mean(l), avgPar(mean(l)))));
  rank(H, "hole.easiest", "Easiest Hole", "low", played4.map((l) => spot(l, mean(l), avgPar(mean(l)))));
  rank(H, "hole.mostBirdied", "Most Birdied Hole", "high", spots.flatMap((l) => { const n = l.filter((x) => birdie(x.h)).length; return n ? [spot(l, n, String(n))] : []; }));
  rank(H, "hole.neverBirdied", "Never Birdied", "high", spots.filter((l) => l.length >= 8 && !l.some((x) => birdie(x.h))).map((l) => ({ ...spot(l, l.length, `0/${l.length}`), cards: undefined })));
  const ownedHoles = spots.flatMap((l) => [...by(l, (x) => x.c.who)].filter(([, mine]) => mine.length >= 2)
    .map(([who, mine]) => ({ ...spot(mine, mean(mine), avgPar(mean(mine)), mine.length), who: [who], cards: mine.map((x) => x.c.id) })));
  rank(H, "hole.owned", "Best Average on One Hole", "low", ownedHoles);
  rank(H, "hole.ownedWorst", "Worst Average on One Hole", "high", ownedHoles);

  // ---------------------------------------------------------------- Streaks (inside a round, then across a trip's rounds)
  const S = "Streaks";
  type Test = (h: RecHole) => boolean | null | "skip"; // null = not tracked: the streak stops
  const got = (h: RecHole) => h.strokes === null || h.par === null ? null : h.strokes - h.par;
  const on_ = (pick: (over: number) => boolean): Test => (h) => { const v = got(h); return v === null ? null : pick(v); };
  const streaks: [string, string, Test][] = [
    ["birdies", "Birdies in a Row", on_((v) => v <= -1)], ["pars", "Pars or Better in a Row", on_((v) => v <= 0)], ["bogeys", "Bogeys or Worse in a Row", on_((v) => v >= 1)],
    ["noDouble", "Holes Without a Double", on_((v) => v <= 1)], ["no3Putt", "Holes Without a 3-Putt", (h) => h.putts === null ? null : h.putts <= 2],
    ["onePutts", "1-Putts or Better in a Row", (h) => h.putts === null ? null : h.putts <= 1],
    ["fairways", "Fairways in a Row", (h) => h.par !== null && h.par <= 3 ? "skip" : h.fairway === null ? null : h.fairway === "center"],
    ["greens", "Greens in a Row", (h) => h.gir],
    // The opposites: the bad thing in a row, stopping the same way as its partner.
    ["doubles", "Doubles or Worse in a Row", on_((v) => v >= 2)], ["noBirdie", "Holes Without a Birdie", on_((v) => v >= 0)],
    ["threePutts", "3-Putts or Worse in a Row", (h) => h.putts === null ? null : h.putts >= 3],
    ["fairwaysMissed", "Fairways Missed in a Row", (h) => h.par !== null && h.par <= 3 ? "skip" : h.fairway === null ? null : h.fairway !== "center"],
    ["greensMissed", "Greens Missed in a Row", (h) => h.gir === null ? null : !h.gir],
  ];
  const longest = (list: RecCard[], test: Test) => {
    let best: { c: RecCard; h: RecHole }[] = [], run: typeof best = [];
    for (const c of list) for (const h of c.holes) { const ok = test(h); if (ok === "skip") continue; if (ok) { run = [...run, { c, h }]; if (run.length > best.length) best = run; } else run = []; }
    return best;
  };
  const ends = (x: { c: RecCard; h: RecHole }) => ({ round: x.c.round, hole: x.h.n });
  for (const [key, name, test] of streaks) {
    rank(S, `streak.${key}`, `${name}, Round`, "high", cards.map((c) => { const run = longest([c], test); return run.length >= 2 ? on(c, run.length, String(run.length), run.map((x) => x.h)) : null; }));
    rank(S, `streak.${key}Trip`, `${name}, Trip`, "high", [...by(cards, (c) => `${c.trip}|${c.who}`).values()].map((list) => { const run = longest(list, test); return run.length >= 2 ? { value: run.length, text: String(run.length), who: [list[0].who], trip: list[0].trip, cards: [...new Set(run.map((x) => x.c.id))], span: [ends(run[0]), ends(run[run.length - 1])] } : null; }));
  }
  const runOf = <T,>(list: T[], ok: (x: T) => boolean) => { let best: T[] = [], run: T[] = []; for (const x of list) { if (ok(x)) { run = [...run, x]; if (run.length > best.length) best = run; } else run = []; } return best; };
  for (const under of [80, 90]) rank(S, `streak.under${under}`, `Rounds Under ${under} in a Row`, "high", [...by(full, (c) => c.who)].map(([who, list]) => { const run = runOf(list, (c) => strokes(scored(c)) < under); return run.length >= 2 ? { value: run.length, text: String(run.length), who: [who], cards: run.map((c) => c.id) } : null; }));
  const sideIn = (m: RecMatch, who: Person): Side | null => m.sides[0].includes(who) ? 0 : m.sides[1].includes(who) ? 1 : null;
  const resultFor = (m: RecMatch, who: Person) => m.winner === "halved" ? "h" : m.winner === sideIn(m, who) ? "w" : "l";
  const matchesOf = new Map(people.map((who) => [who, matches.filter((m) => sideIn(m, who) !== null)]));
  for (const [key, name, ok] of [["won", "Matches Won in a Row", "w"], ["unbeaten", "Matches Unbeaten in a Row", "wh"], ["lost", "Matches Lost in a Row", "l"], ["winless", "Matches Without a Win in a Row", "lh"]] as const)
    rank(S, `streak.${key}`, name, "high", people.map((who) => { const run = runOf(matchesOf.get(who)!, (m) => ok.includes(resultFor(m, who))); return run.length >= 2 ? { value: run.length, text: String(run.length), who: [who], matches: run.map((m) => m.id) } : null; }));
  const wonTeam = (t: RecTrip, who: Person) => !!t.teams && (t.teams.winner === 0 || t.teams.winner === 1) && t.sideOf[who] === t.teams.winner;
  const lostTeam = (t: RecTrip, who: Person) => !!t.teams && (t.teams.winner === 0 || t.teams.winner === 1) && (t.sideOf[who] === 0 || t.sideOf[who] === 1) && t.sideOf[who] !== t.teams.winner;
  for (const [id, name, ok] of [["streak.teamYears", "Years in a Row on the Winning Team", wonTeam], ["streak.teamYearsLost", "Years in a Row on the Losing Team", lostTeam]] as const)
    rank(S, id, name, "high", people.map((who) => { const run = runOf(over_, (t) => ok(t, who)); return run.length ? { value: run.length, text: String(run.length), who: [who], parts: run.map((t) => ({ trip: t.id, text: t.teams!.names[t.sideOf[who]!] })) } : null; }));

  // ---------------------------------------------------------------- shared career / one-trip numbers
  type Part = [number, number]; // [amount, out of]; out of 0 = nothing tracked
  const tally = (list: RecCard[], of: (c: RecCard) => Part): Part => list.map(of).reduce<Part>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const career = (section: (typeof SECTIONS)[number], id: string, name: string, way: "high" | "low", list: RecCard[], need: number, of: (c: RecCard) => Part, show: (v: number) => string, ratio: boolean) =>
    rank(section, id, name, way, [...by(list, (c) => c.who)].map(([who, mine]) => {
      const part = tally(mine, of);
      if (ratio ? part[1] < need : part[0] <= 0) return null;
      const value = (p: Part) => ratio ? p[0] / p[1] : p[0];
      return { value: value(part), text: show(value(part)), who: [who], parts: [...by(mine, (c) => c.trip)].flatMap(([trip, l]) => { const p = tally(l, of); return ratio && !p[1] ? [] : [{ trip, text: show(value(p)) }]; }) };
    }));
  const perTrip = (section: (typeof SECTIONS)[number], id: string, name: string, way: "high" | "low", list: RecCard[], need: number, of: (c: RecCard) => Part, show: (v: number) => string) =>
    rank(section, id, name, way, [...by(list, (c) => `${c.trip}|${c.who}`).values()].map((mine) => { const used = mine.filter((c) => of(c)[1] > 0); const p = tally(used, of); return used.length >= need ? { value: p[0] / p[1], text: show(p[0] / p[1]), who: [mine[0].who], trip: mine[0].trip, cards: used.map((c) => c.id) } : null; }));
  const one = (v: number) => v.toFixed(1), whole = (v: number) => String(v);

  // ---------------------------------------------------------------- Tee and Greens
  const T = "Tee and Greens";
  const drives = (c: RecCard) => c.holes.filter((h) => h.par !== null && h.par > 3);
  const allDrives = full.filter((c) => drives(c).every((h) => h.fairway !== null)), allGreens = full.filter((c) => c.holes.every((h) => h.gir !== null));
  const hit = (c: RecCard) => drives(c).filter((h) => h.fairway === "center"), greens = (c: RecCard) => c.holes.filter((h) => h.gir);
  rank(T, "tee.fairways", "Most Fairways Hit", "high", allDrives.map((c) => on(c, hit(c).length, `${hit(c).length} of ${drives(c).length}`, hit(c))));
  rank(T, "tee.fewestFairways", "Fewest Fairways Hit", "low", allDrives.map((c) => on(c, hit(c).length, `${hit(c).length} of ${drives(c).length}`, hit(c))));
  rank(T, "tee.greens", "Most Greens Hit", "high", allGreens.map((c) => on(c, greens(c).length, `${greens(c).length} of 18`, greens(c))));
  rank(T, "tee.fewestGreens", "Fewest Greens Hit", "low", allGreens.map((c) => on(c, greens(c).length, `${greens(c).length} of 18`, greens(c))));
  const fwPart = (c: RecCard): Part => { const known = drives(c).filter((h) => h.fairway !== null); return [known.filter((h) => h.fairway === "center").length, known.length]; };
  const girPart = (c: RecCard): Part => { const known = c.holes.filter((h) => h.gir !== null); return [known.filter((h) => h.gir).length, known.length]; };
  perTrip(T, "tee.fairwayPctTrip", "Best Fairway %, Trip", "high", full, 3, fwPart, pct);
  perTrip(T, "tee.fairwayPctTripWorst", "Worst Fairway %, Trip", "low", full, 3, fwPart, pct);
  career(T, "tee.fairwayPct", "Best Fairway %, Career", "high", full, 40, fwPart, pct, true);
  career(T, "tee.fairwayPctWorst", "Worst Fairway %, Career", "low", full, 40, fwPart, pct, true);
  perTrip(T, "tee.greenPctTrip", "Best Greens %, Trip", "high", full, 3, girPart, pct);
  perTrip(T, "tee.greenPctTripWorst", "Worst Greens %, Trip", "low", full, 3, girPart, pct);
  career(T, "tee.greenPct", "Best Greens %, Career", "high", full, 54, girPart, pct, true);
  career(T, "tee.greenPctWorst", "Worst Greens %, Career", "low", full, 54, girPart, pct, true);
  // Older trips saved only hit or missed, not the side: these show once a trip has tracked it.
  if (full.some((c) => drives(c).some((h) => h.fairway === "left" || h.fairway === "right"))) for (const side of ["left", "right"] as const) rank(T, `tee.miss${side}`, side === "left" ? "Most Drives Missed Left" : "Most Drives Missed Right", "high", allDrives.map((c) => { const miss = drives(c).filter((h) => h.fairway === side); return miss.length ? on(c, miss.length, String(miss.length), miss) : null; }));
  rank(T, "tee.grinder", "Best Round With Under 5 Greens", "low", allGreens.filter((c) => greens(c).length < 5).map((c) => on(c, strokes(scored(c)), `${strokes(scored(c))} (${greens(c).length} greens)`)));
  const missed = (c: RecCard) => scored(c).filter((h) => h.gir === false);
  rank(T, "tee.scrambles", "Most Up and Downs", "high", allGreens.map((c) => { const saved = missed(c).filter(parOrBetter); return saved.length ? on(c, saved.length, `${saved.length} of ${missed(c).length}`, saved) : null; }));
  const scramble = (c: RecCard): Part => [missed(c).filter(parOrBetter).length, missed(c).length];
  career(T, "tee.scramblePct", "Best Scrambling %, Career", "high", full, 20, scramble, pct, true);
  career(T, "tee.scramblePctWorst", "Worst Scrambling %, Career", "low", full, 20, scramble, pct, true);

  // ---------------------------------------------------------------- Putting
  const P = "Putting";
  const putted = full.filter((c) => c.holes.every((h) => h.putts !== null));
  const putts = (c: RecCard) => sum(c.holes.map((h) => h.putts!));
  const puttCount = (pick: (n: number) => boolean) => (c: RecCard) => { const list = c.holes.filter((h) => pick(h.putts!)); return on(c, list.length, String(list.length), list); };
  rank(P, "putt.fewest", "Fewest Putts", "low", putted.map((c) => on(c, putts(c), String(putts(c)))));
  rank(P, "putt.most", "Most Putts", "high", putted.map((c) => on(c, putts(c), String(putts(c)))));
  rank(P, "putt.ones", "Most 1-Putts", "high", putted.map(puttCount((n) => n === 1)));
  rank(P, "putt.threes", "Most 3-Putts or Worse", "high", putted.map(puttCount((n) => n >= 3)));
  rank(P, "putt.hole", "Most Putts on One Hole", "high", cards.flatMap((c) => c.holes.filter((h) => h.putts !== null && h.putts >= 3).map((h) => on(c, h.putts!, String(h.putts), [h]))));
  career(P, "putt.zeros", "Most Holes With No Putt, Career", "high", cards, 0, (c) => [c.holes.filter((h) => h.putts === 0).length, 0], whole, false);
  career(P, "putt.cleanRounds", "Most Rounds With No 3-Putt, Career", "high", putted, 0, (c) => [c.holes.every((h) => h.putts! <= 2) ? 1 : 0, 0], whole, false);
  const perRound = (c: RecCard): Part => [putts(c), 1], onGreen = (c: RecCard): Part => { const list = c.holes.filter((h) => h.gir && h.putts !== null); return [sum(list.map((h) => h.putts!)), list.length]; };
  perTrip(P, "putt.avgTrip", "Best Putting Average, Trip", "low", putted, 3, perRound, one);
  perTrip(P, "putt.avgTripWorst", "Worst Putting Average, Trip", "high", putted, 3, perRound, one);
  career(P, "putt.avg", "Best Putting Average, Career", "low", putted, 3, perRound, one, true);
  career(P, "putt.avgWorst", "Worst Putting Average, Career", "high", putted, 3, perRound, one, true);
  career(P, "putt.onGreens", "Best Putting on Greens Hit, Career", "low", full, 20, onGreen, (v) => v.toFixed(2), true);
  career(P, "putt.onGreensWorst", "Worst Putting on Greens Hit, Career", "high", full, 20, onGreen, (v) => v.toFixed(2), true);

  // ---------------------------------------------------------------- One Trip
  const O = "One Trip";
  interface Run { t: RecTrip; who: Person; cards: RecCard[]; toPar: number }
  /** Everyone who finished every own-ball round of a finished trip, with their trip total to par. */
  const finishers = new Map<string, Run[]>(over_.map((t) => {
    const rounds = t.rounds.filter((r) => r.own && t.cards.some((c) => c.round === r.number));
    return [t.id, t.people.flatMap((who) => { const mine = rounds.map((r) => t.cards.find((c) => c.round === r.number && c.who === who && complete(c))); return rounds.length >= 2 && mine.every((c) => c) ? [{ t, who, cards: mine as RecCard[], toPar: sum((mine as RecCard[]).map((c) => over(scored(c)))) }] : []; })];
  }));
  const runs = [...finishers.values()].flat();
  const trip = (r: { t: RecTrip; who: Person }, value: number, text: string, list?: RecCard[]): RecordRow => ({ value, text, who: [r.who], trip: r.t.id, ...(list ? { cards: list.map((c) => c.id) } : {}) });
  rank(O, "trip.toPar", "Lowest Trip To Par", "low", runs.map((r) => trip(r, r.toPar, toParText(r.toPar), r.cards)));
  rank(O, "trip.toParHigh", "Highest Trip To Par", "high", runs.map((r) => trip(r, r.toPar, toParText(r.toPar), r.cards)));
  // Fewest needs a whole trip, so only finishers count (else a player who left after one round would "win").
  for (const [id, name, pick] of [["trip.fewestBirdies", "Fewest Birdies", birdie], ["trip.fewestPars", "Fewest Pars", (h: Scored) => d(h) === 0]] as const)
    rank(O, id, name, "low", runs.map((r) => { const n = sum(r.cards.map((c) => scored(c).filter(pick).length)); return trip(r, n, String(n), r.cards); }));
  const championsOf = (t: RecTrip) => t.places ? t.people.filter((p) => t.places![p] === 1) : [];
  const titles = over_.flatMap((t) => { const c = championsOf(t), who = c.length === 1 && t.grossTitle ? finishers.get(t.id)!.find((r) => r.who === c[0]) : undefined; const rest = finishers.get(t.id)!.filter((r) => r.who !== c[0]); return who && rest.length ? [{ ...who, win: Math.min(...rest.map((r) => r.toPar)) - who.toPar }] : []; });
  rank(O, "trip.margin", "Biggest Winning Margin", "high", titles.map((w) => trip(w, w.win, `${w.win} Shots`)));
  rank(O, "trip.closest", "Closest Finish", "low", titles.map((w) => trip(w, w.win, w.win === 1 ? "1 Shot" : `${w.win} Shots`)));
  const tripCount = (id: string, name: string, pick: (h: Scored) => boolean) => rank(O, id, name, "high", [...by(cards, (c) => `${c.trip}|${c.who}`).values()].map((l) => { const n = sum(l.map((c) => scored(c).filter(pick).length)); return n ? { value: n, text: String(n), who: [l[0].who], trip: l[0].trip, cards: l.map((c) => c.id) } : null; }));
  tripCount("trip.birdies", "Most Birdies", birdie);
  tripCount("trip.pars", "Most Pars", (h) => d(h) === 0);
  const wl = (list: RecMatch[], who: Person): WL => ({ w: list.filter((m) => resultFor(m, who) === "w").length, l: list.filter((m) => resultFor(m, who) === "l").length, h: list.filter((m) => resultFor(m, who) === "h").length });
  const inTrip = trips.flatMap((t) => t.people.flatMap((who) => { const list = matchesOf.get(who)!.filter((m) => m.trip === t.id); return list.length ? [{ t, who, n: list.length, r: wl(list, who), ids: list.map((m) => m.id) }] : []; }));
  rank(O, "trip.matchPoints", "Most Match Points", "high", inTrip.map((x) => ({ ...trip(x, x.r.w + x.r.h / 2, `${x.r.w + x.r.h / 2}`), matches: x.ids })));
  rank(O, "trip.fewestMatchPoints", "Fewest Match Points", "low", inTrip.filter((x) => x.n >= 3).map((x) => ({ ...trip(x, x.r.w + x.r.h / 2, `${x.r.w + x.r.h / 2}`), matches: x.ids })));
  rank(O, "trip.matchRecord", "Best Match Record", "high", inTrip.filter((x) => x.n >= 3).map((x) => ({ ...trip(x, wlPct(x.r), wlText(x.r)), sub: x.r.w, matches: x.ids })));
  rank(O, "trip.matchRecordWorst", "Worst Match Record", "low", inTrip.filter((x) => x.n >= 3).map((x) => ({ ...trip(x, wlPct(x.r), wlText(x.r)), sub: x.r.l, matches: x.ids })));
  const eighteens = [...by(full, (c) => `${c.trip}|${c.who}`).values()];
  const jump = (way: 1 | -1) => eighteens.flatMap((l) => l.slice(1).map((c, i) => { const was = over(scored(l[i])), now = over(scored(c)), by_ = (was - now) * way; return by_ > 0 ? { ...on(c, by_, `${toParText(was)} to ${toParText(now)}`), cards: [l[i].id, c.id] } : null; }));
  rank(O, "trip.improve", "Biggest Round to Round Improvement", "high", jump(1));
  rank(O, "trip.drop", "Biggest Round to Round Drop", "high", jump(-1));
  const spread = eighteens.filter((l) => l.length >= 3).map((l) => { const v = l.map((c) => over(scored(c))), gap = Math.max(...v) - Math.min(...v); return { value: gap, text: `${toParText(Math.min(...v))} to ${toParText(Math.max(...v))}`, who: [l[0].who], trip: l[0].trip, sub: l.length, cards: l.map((c) => c.id) }; });
  rank(O, "trip.steady", "Most Consistent", "low", spread);
  rank(O, "trip.unsteady", "Least Consistent", "high", spread);
  /** A champion's shots behind the leader after each round but the last (finishers only). */
  const behind = (w: (typeof titles)[number]) => w.cards.slice(0, -1).map((_, k) => { const total = (r: Run) => sum(r.cards.slice(0, k + 1).map((c) => over(scored(c)))); return total(w) - Math.min(...finishers.get(w.t.id)!.map(total)); });
  rank(O, "trip.comeback", "Biggest Comeback by a Champion", "high", titles.map((w) => { const most = Math.max(...behind(w)); return most > 0 ? trip(w, most, `${most} Back`) : null; }));
  rank(O, "trip.championWorst", "Worst Round by a Champion", "high", titles.map((w) => { const list = w.cards.filter(full18); if (!list.length) return null; const worst = list.reduce((a, b) => over(scored(b)) > over(scored(a)) ? b : a); return on(worst, over(scored(worst)), `${strokes(scored(worst))} (${toParText(over(scored(worst)))})`); }));

  // ---------------------------------------------------------------- Career
  const C = "Career";
  const simple = (id: string, name: string, way: "high" | "low", of: (who: Person) => RecordRow | null, section: (typeof SECTIONS)[number] = C) => rank(section, id, name, way, people.map(of));
  const many = (n: number, who: Person, sub?: number): RecordRow | null => n ? { value: n, text: String(n), who: [who], ...(sub === undefined ? {} : { sub }) } : null;
  simple("career.trips", "Most Trips", "high", (who) => { const list = trips.filter((t) => t.people.includes(who) && (t.over || t.cards.some((c) => c.who === who))); return list.length ? { ...many(list.length, who)!, parts: list.map((t) => ({ trip: t.id, text: "Played" })) } : null; });
  career(C, "career.rounds", "Most Rounds", "high", cards, 0, () => [1, 0], whole, false);
  career(C, "career.holes", "Most Holes", "high", cards, 0, (c) => [scored(c).length, 0], whole, false);
  career(C, "career.strokes", "Most Strokes", "high", cards, 0, (c) => [strokes(scored(c)), 0], whole, false);
  const toParAvg = (v: number) => v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1);
  for (const [suffix, best, way] of [["", "Best", "low"], ["Worst", "Worst", "high"]] as const) {
    career(C, `career.average${suffix}`, `${best} Scoring Average`, way, full, 3, (c) => [strokes(scored(c)), 1], one, true);
    career(C, `career.toPar${suffix}`, `${best} Average To Par`, way, full, 3, (c) => [over(scored(c)), 1], toParAvg, true);
    for (const par of [3, 4, 5]) career(C, `career.par${par}${suffix}`, `${best} Par ${par} Average`, way, full, 12, (c) => { const list = scored(c).filter((h) => h.par === par); return [strokes(list), list.length]; }, (v) => v.toFixed(2), true);
  }
  const careerCount = (id: string, name: string, pick: (h: Scored) => boolean) => career(C, id, name, "high", cards, 0, (c) => [scored(c).filter(pick).length, 0], whole, false);
  careerCount("career.eagles", "Most Eagles", (h) => d(h) <= -2);
  careerCount("career.birdies", "Most Birdies", birdie);
  careerCount("career.pars", "Most Pars", (h) => d(h) === 0);
  careerCount("career.bogeys", "Most Bogeys", bogey);
  careerCount("career.doubles", "Most Doubles or Worse", double);
  career(C, "career.birdieRate", "Birdies per Round", "high", full, 3, (c) => [scored(c).filter(birdie).length, 1], (v) => v.toFixed(2), true);
  career(C, "career.doubleRate", "Doubles or Worse per Round", "high", full, 3, (c) => [scored(c).filter(double).length, 1], (v) => v.toFixed(2), true);
  career(C, "career.bounceBack", "Best Bounce Back %", "high", cards, 10, (c) => { let chances = 0, backs = 0; c.holes.forEach((h, i) => { const a = got(h), b = c.holes[i + 1] ? got(c.holes[i + 1]) : null; if (a !== null && b !== null && a >= 1) { chances++; if (b <= -1) backs++; } }); return [backs, chances]; }, pct, true);
  for (const under of [80, 90]) career(C, `career.under${under}`, `Most Rounds Under ${under}`, "high", full, 0, (c) => [strokes(scored(c)) < under ? 1 : 0, 0], whole, false);
  const placed = (id: string, name: string, ok: (place: number, t: RecTrip) => boolean) => simple(id, name, "high", (who) => { const list = over_.filter((t) => t.places?.[who] !== undefined && ok(t.places[who], t)); return list.length ? { ...many(list.length, who)!, parts: list.map((t) => ({ trip: t.id, text: `#${t.places![who]}` })) } : null; });
  placed("career.titles", "Most Individual Titles", (p) => p === 1);
  placed("career.seconds", "Most Runner-Up Finishes", (p) => p === 2);
  placed("career.top3", "Most Top 3 Finishes", (p) => p <= 3);
  placed("career.last", "Most Last Places", (p, t) => p > 1 && p === Math.max(...Object.values(t.places!)));
  const tripAvg = (t: RecTrip, who: Person) => { const l = t.cards.filter((c) => c.who === who && full18(c)); return l.length >= 3 ? sum(l.map((c) => over(scored(c)))) / l.length : null; };
  /** Trip to trip: way 1 = the average went down (improved), -1 = it went up (declined). */
  const tripToTrip = (way: 1 | -1) => people.flatMap((who) => { const list = trips.flatMap((t) => { const avg = tripAvg(t, who); return avg === null ? [] : [{ t, avg }]; }); return list.slice(1).map(({ t, avg }, i) => { const gap = (list[i].avg - avg) * way; return gap > 0 ? { value: gap, text: `${gap.toFixed(1)} Shots`, who: [who], trip: t.id, parts: [list[i], { t, avg }].map((x) => ({ trip: x.t.id, text: `+${x.avg.toFixed(1)}`.replace("+-", "-") })) } : null; }); });
  rank(C, "career.improved", "Most Improved Trip to Trip", "high", tripToTrip(1));
  rank(C, "career.declined", "Biggest Decline Trip to Trip", "high", tripToTrip(-1));

  // ---------------------------------------------------------------- Matches
  const M = "Matches";
  const record = (who: Person, list = matchesOf.get(who)!) => wl(list, who);
  const wlParts = (who: Person, list: Match2[]) => [...by(list, (m) => m.trip)].map(([t, l]) => ({ trip: t, text: wlText(wl(l, who)) }));
  simple("match.wins", "Most Wins", "high", (who) => { const r = record(who); return r.w ? { ...many(r.w, who)!, parts: wlParts(who, matchesOf.get(who)!) } : null; }, M);
  simple("match.pct", "Best Win %", "high", (who) => { const l = matchesOf.get(who)!, r = record(who); return l.length >= 5 ? { value: wlPct(r), text: `${pct(wlPct(r))} (${wlText(r)})`, who: [who], sub: r.w, parts: wlParts(who, l) } : null; }, M);
  simple("match.pctWorst", "Worst Win %", "low", (who) => { const l = matchesOf.get(who)!, r = record(who); return l.length >= 5 ? { value: wlPct(r), text: `${pct(wlPct(r))} (${wlText(r)})`, who: [who], sub: r.l, parts: wlParts(who, l) } : null; }, M);
  simple("match.halves", "Most Halves", "high", (who) => many(record(who).h, who), M);
  simple("match.losses", "Most Losses", "high", (who) => many(record(who).l, who), M);
  simple("match.points", "Most Match Points", "high", (who) => { const r = record(who), v = r.w + r.h / 2; return v ? { value: v, text: String(v), who: [who], parts: wlParts(who, matchesOf.get(who)!) } : null; }, M);
  for (const [key, format] of [["singles", "Singles"], ["fourball", "Fourball"], ["altShot", "Alternate Shot"]] as const) for (const worst of [false, true])
    simple(`match.${key}${worst ? "Worst" : ""}`, `${worst ? "Worst" : "Best"} ${format} Record`, worst ? "low" : "high", (who) => { const l = matchesOf.get(who)!.filter((m) => m.format === format), r = wl(l, who); return l.length >= 2 ? { value: wlPct(r), text: wlText(r), who: [who], sub: worst ? r.l : r.w, parts: wlParts(who, l) } : null; }, M);
  const winnersOf = (m: RecMatch) => m.winner === "halved" ? [] : m.sides[m.winner], losersOf = (m: RecMatch) => m.winner === "halved" ? [] : m.sides[m.winner === 0 ? 1 : 0];
  const courseOf = (m: RecMatch) => tripOf.get(m.trip)!.rounds.find((r) => r.number === m.round)?.course;
  const ofMatch = (m: RecMatch, value: number, text: string, who: Person[]): RecordRow => ({ value, text, who, trip: m.trip, round: m.round, course: courseOf(m), match: m.id });
  const margins = matches.filter((m) => m.margin);
  rank(M, "match.biggestWin", "Biggest Win", "high", margins.map((m) => ofMatch(m, m.margin!.up * 100 + m.margin!.left, marginText(m.margin!), winnersOf(m))));
  rank(M, "match.biggestLoss", "Biggest Loss", "high", margins.map((m) => ofMatch(m, m.margin!.up * 100 + m.margin!.left, marginText(m.margin!), losersOf(m))));
  simple("match.on18", "Most Matches Won on 18", "high", (who) => { const won = margins.filter((m) => m.margin!.left === 0 && winnersOf(m).includes(who)), row = many(won.length, who); return row && { ...row, matches: won.map((m) => m.id) }; }, M);
  simple("match.lostOn18", "Most Matches Lost on 18", "high", (who) => { const lost = margins.filter((m) => m.margin!.left === 0 && losersOf(m).includes(who)), row = many(lost.length, who); return row && { ...row, matches: lost.map((m) => m.id) }; }, M);
  const deficit = (m: RecMatch) => { let lead = 0, worst = 0; for (const h of m.holes!) { lead += m.winner === 0 ? h.won : -h.won; worst = Math.min(worst, lead); } return -worst; };
  rank(M, "match.comeback", "Biggest Comeback in a Match", "high", matches.filter((m) => m.holes && m.winner !== "halved").map((m) => deficit(m) > 0 ? ofMatch(m, deficit(m), `${deficit(m)} Down`, winnersOf(m)) : null));
  rank(M, "match.blownLead", "Biggest Blown Lead in a Match", "high", matches.filter((m) => m.holes && m.winner !== "halved").map((m) => deficit(m) > 0 ? ofMatch(m, deficit(m), `${deficit(m)} Up`, losersOf(m)) : null));
  rank(M, "match.earliest", "Earliest Finish", "high", margins.filter((m) => m.margin!.left > 0).map((m) => ofMatch(m, m.margin!.left, `${m.margin!.left} Holes Left`.replace("1 Holes", "1 Hole"), winnersOf(m))));

  // ---------------------------------------------------------------- Partners and Rivals
  const PR = "Partners and Rivals";
  const pairs = [...by(matches.flatMap((m) => ([0, 1] as const).filter((s) => m.sides[s].length === 2).map((s) => ({ m, pair: [...m.sides[s]].sort() }))), (x) => x.pair.join("|")).values()].map((l) => ({ pair: l[0].pair, n: l.length, ids: l.map((x) => x.m.id), r: wl(l.map((x) => x.m), l[0].pair[0]) }));
  const pairRow = (p: (typeof pairs)[number], value: number, sub?: number): RecordRow => ({ value, text: wlText(p.r), who: p.pair, matches: p.ids, ...(sub === undefined ? {} : { sub }) });
  rank(PR, "pair.best", "Best Pair", "high", pairs.filter((p) => p.n >= 2).map((p) => pairRow(p, wlPct(p.r), p.r.w)));
  rank(PR, "pair.worst", "Worst Pair", "low", pairs.filter((p) => p.n >= 2).map((p) => pairRow(p, wlPct(p.r), p.r.l)));
  rank(PR, "pair.most", "Most Matches Together", "high", pairs.map((p) => ({ ...pairRow(p, p.n), text: String(p.n) })));
  const rivals = [...by(matches.filter((m) => !m.forfeit).flatMap((m) => m.sides[0].flatMap((a) => m.sides[1].map((b) => ({ m, two: [a, b].sort() })))), (x) => x.two.join("|")).values()].map((l) => {
    const two = l[0].two, r = wl(l.map((x) => x.m), two[0]), flip = r.l > r.w;
    return { who: flip ? [two[1], two[0]] : two, n: l.length, ids: l.map((x) => x.m.id), r: flip ? { w: r.l, l: r.w, h: r.h } : r };
  });
  const rival = (x: (typeof rivals)[number], value: number, text: string, sub?: number): RecordRow => ({ value, text, who: x.who, matches: x.ids, ...(sub === undefined ? {} : { sub }) });
  rank(PR, "rival.most", "Most Played Rivalry", "high", rivals.map((x) => rival(x, x.n, `${x.n} (${wlText(x.r)})`)));
  rank(PR, "rival.oneSided", "Most One-Sided Rivalry", "high", rivals.filter((x) => x.r.w > x.r.l).map((x) => rival(x, x.r.w - x.r.l, wlText(x.r), -x.r.l)));
  rank(PR, "rival.closest", "Closest Rivalry", "low", rivals.filter((x) => x.n >= 3).map((x) => rival(x, x.r.w - x.r.l, wlText(x.r), x.n)));
  rank(PR, "rival.neverBeaten", "Never Beaten by a Rival", "high", rivals.filter((x) => x.n >= 3 && x.r.l === 0 && x.r.w > 0).map((x) => rival(x, x.r.w, wlText(x.r), x.n)));

  // ---------------------------------------------------------------- Teams
  const TM = "Teams";
  const teamTrips = over_.filter((t) => t.teams);
  const newestName = new Map(teamTrips.flatMap((t) => t.teams!.names.map((n) => [teamKey(n), n] as const)));
  rank(TM, "team.titles", "Most Team Titles", "high", [...by(teamTrips.filter((t) => t.teams!.winner === 0 || t.teams!.winner === 1), (t) => teamKey(t.teams!.names[t.teams!.winner as Side]))].map(([key, l]) => ({ value: l.length, text: String(l.length), who: [`team:${newestName.get(key)}`], parts: l.map((t) => ({ trip: t.id, text: score(t.teams!.totals) })) })));
  const pointTrips = teamTrips.filter((t) => t.teams!.totals && !t.teams!.byStrokes && sum(t.teams!.totals) > 0);
  const teamRow = (t: RecTrip, side: Side | null, value: number, text: string, extra: Partial<RecordRow> = {}): RecordRow => ({ value, text, who: side === null ? t.teams!.names.map((n) => `team:${n}`) : [`team:${t.teams!.names[side]}`], trip: t.id, ...extra });
  const share = (t: RecTrip, n: number) => n / sum(t.teams!.totals!);
  rank(TM, "team.points", "Biggest Share of the Points", "high", pointTrips.flatMap((t) => ([0, 1] as const).map((s) => teamRow(t, s, share(t, t.teams!.totals![s]), pct(share(t, t.teams!.totals![s]))))));
  const lead = (t: RecTrip) => Math.abs(t.teams!.totals![0] - t.teams!.totals![1]);
  const decidedTrips = pointTrips.filter((t) => t.teams!.winner === 0 || t.teams!.winner === 1);
  rank(TM, "team.biggest", "Biggest Team Win", "high", decidedTrips.map((t) => teamRow(t, t.teams!.winner as Side, share(t, lead(t)), score(t.teams!.totals))));
  rank(TM, "team.closest", "Closest Team Finish", "low", pointTrips.map((t) => teamRow(t, t.teams!.winner === "tied" ? null : t.teams!.winner as Side, share(t, lead(t)), score(t.teams!.totals))));
  rank(TM, "team.comeback", "Biggest Team Comeback", "high", decidedTrips.map((t) => { const s = t.teams!.winner as Side; let gap = 0, worst = 0, at = 0; for (const r of t.teams!.rounds) { gap += r.points[s] - r.points[s ? 0 : 1]; if (gap < worst - EPS) { worst = gap; at = r.round; } } return worst < 0 ? teamRow(t, s, share(t, -worst), `${-worst} Back After Round ${at}`) : null; }));
  rank(TM, "team.session", "Best Team Round", "high", pointTrips.flatMap((t) => t.teams!.rounds.filter((r) => matches.filter((m) => m.trip === t.id && m.round === r.round).length >= 2).map((r) => { const s: Side = r.points[1] > r.points[0] ? 1 : 0, gap = Math.abs(r.points[0] - r.points[1]); return gap ? teamRow(t, s, gap / sum(r.points), score(r.points), { round: r.round, sub: matches.filter((m) => m.trip === t.id && m.round === r.round).length }) : null; })));
  const cardAt = new Map(cards.map((c) => [`${c.trip}:${c.round}:${c.who}`, c]));
  const bestBalls = matches.filter((m) => m.format === "Fourball" && !m.forfeit).flatMap((m) => m.sides.map((side) => { const two = side.map((who) => cardAt.get(`${m.trip}:${m.round}:${who}`)); if (two.length !== 2 || !two.every((c): c is RecCard => !!c && full18(c))) return null; const best = two[0].holes.map((h) => Math.min(h.strokes!, two[1].holes.find((x) => x.n === h.n)!.strokes!)), par = sum(two[0].holes.map((h) => h.par!)); return { ...ofMatch(m, sum(best) - par, `${sum(best)} (${toParText(sum(best) - par)})`, side), cards: two.map((c) => c.id) }; }));
  rank(TM, "team.bestBall", "Lowest Best Ball", "low", bestBalls);
  rank(TM, "team.bestBallHigh", "Highest Best Ball", "high", bestBalls);
  const altShots = matches.filter((m) => m.format === "Alternate Shot" && m.shared?.length === 18).flatMap((m) => m.sides.map((side, s) => { const total = sum(m.shared!.map((h) => h.scores[s])), par = sum(m.shared!.map((h) => h.par)); return ofMatch(m, total - par, `${total} (${toParText(total - par)})`, side); }));
  rank(TM, "team.altShot", "Lowest Alternate Shot Round", "low", altShots);
  rank(TM, "team.altShotHigh", "Highest Alternate Shot Round", "high", altShots);

  // ---------------------------------------------------------------- Courses
  const K = "Courses";
  const byCourse = [...by(full, (c) => c.courseKey).values()];
  each(K, "course.low", "Course Records", byCourse.map((l) => { const low = Math.min(...l.map((c) => strokes(scored(c)))), best = l.filter((c) => strokes(scored(c)) === low); return { value: low, text: String(low), who: [...new Set(best.map((c) => c.who))], course: l[0].course, trip: best[0].trip, round: best[0].round, cards: best.map((c) => c.id) }; }).sort((a, b) => a.course.localeCompare(b.course)));
  const average = (l: RecCard[]) => sum(l.map((c) => over(scored(c)))) / l.length;
  const courseRow = (l: RecCard[], value: number, text: string): RecordRow => ({ value, text, who: [], course: l[0].course, cards: l.map((c) => c.id) });
  rank(K, "course.hardest", "Hardest Course", "high", byCourse.filter((l) => l.length >= 4).map((l) => courseRow(l, average(l), avgPar(average(l)))));
  rank(K, "course.easiest", "Easiest Course", "low", byCourse.filter((l) => l.length >= 4).map((l) => courseRow(l, average(l), avgPar(average(l)))));
  rank(K, "course.most", "Most Played Course", "high", [...by(trips.flatMap((t) => t.rounds.filter((r) => t.cards.some((c) => c.round === r.number) || t.matches.some((m) => m.round === r.number))), (r) => r.courseKey).values()].map((l) => ({ value: l.length, text: `${l.length} Rounds`.replace(/^1 Rounds/, "1 Round"), who: [], course: l[0].course })));
  const stretches = [...by(cards.filter(complete).flatMap((c) => { const hs = [...scored(c)].sort((a, b) => a.n - b.n); return hs.slice(0, -2).map((_, i) => ({ c, part: hs.slice(i, i + 3) })); }), (x) => `${x.c.courseKey}#${x.part[0].n}`).values()].filter((l) => l.length >= 4).map((l) => ({ l, avg: sum(l.map((x) => over(x.part))) / l.length }));
  for (const [key, name, way] of [["hardStretch", "Hardest 3-Hole Stretch", "high"], ["easyStretch", "Easiest 3-Hole Stretch", "low"]] as const) rank(K, `course.${key}`, name, way, stretches.map(({ l, avg }) => ({ value: avg, text: avgPar(avg), who: [], course: l[0].c.course, holes: l[0].part.map((h) => h.n) })));
  const ownedCourses = byCourse.flatMap((l) => [...by(l, (c) => c.who)].filter(([, mine]) => mine.length >= 2).map(([who, mine]) => ({ ...courseRow(mine, average(mine), avgPar(average(mine))), who: [who], sub: mine.length, cards: mine.map((c) => c.id) })));
  rank(K, "course.owned", "Best Average at One Course", "low", ownedCourses);
  rank(K, "course.ownedWorst", "Worst Average at One Course", "high", ownedCourses);

  // ---------------------------------------------------------------- Field
  const F = "Field";
  const fields = [...by(full, (c) => `${c.trip}:${c.round}`).values()].filter((l) => l.length >= 4);
  const fieldRow = (l: RecCard[], value: number, text: string): RecordRow => ({ value, text, who: [], trip: l[0].trip, round: l[0].round, course: l[0].course, cards: l.map((c) => c.id) });
  rank(F, "field.best", "Best Day by the Group", "low", fields.map((l) => fieldRow(l, average(l), avgPar(average(l)))));
  rank(F, "field.worst", "Toughest Day", "high", fields.map((l) => fieldRow(l, average(l), avgPar(average(l)))));
  const fieldBirdies = (l: RecCard[]) => sum(l.map((c) => scored(c).filter(birdie).length));
  rank(F, "field.birdies", "Most Birdies by the Group", "high", fields.map((l) => fieldRow(l, fieldBirdies(l), String(fieldBirdies(l)))));
  const fieldDoubles = (l: RecCard[]) => sum(l.map((c) => scored(c).filter(double).length));
  rank(F, "field.doubles", "Most Doubles or Worse by the Group", "high", fields.map((l) => fieldRow(l, fieldDoubles(l), String(fieldDoubles(l)))));
  rank(F, "field.tied", "Most Tied for Low Round", "high", fields.map((l) => { const low = Math.min(...l.map((c) => strokes(scored(c)))), t = l.filter((c) => strokes(scored(c)) === low); return t.length >= 2 ? { ...fieldRow(t, t.length, `${t.length} at ${low}`), who: t.map((c) => c.who) } : null; }));

  // ---------------------------------------------------------------- Milestones
  const holeFeat = (ok: (h: Scored) => boolean) => holesOf.filter((x) => ok(x.h)).map(({ c, h }) => on(c, 1, `Hole ${h.n}`, [h]));
  const cardFeat = (list: RecCard[], ok: (hs: Scored[], c: RecCard) => boolean, hs?: (list: Scored[]) => Scored[]) => list.filter((c) => ok(scored(c), c)).map((c) => on(c, 1, String(strokes(scored(c))), hs?.(scored(c))));
  feat("feat.ace", "Hole in One", holeFeat((h) => h.strokes === 1));
  feat("feat.ace4", "Hole in One on a Par 4", holeFeat((h) => h.strokes === 1 && h.par >= 4));
  feat("feat.albatross", "Albatross", holeFeat((h) => d(h) <= -3));
  feat("feat.eagle", "Eagle", holeFeat((h) => d(h) === -2));
  feat("feat.eagles2", "Two Eagles in a Round", cardFeat(full, (hs) => hs.filter((h) => d(h) <= -2).length >= 2));
  const inRow = (hs: Scored[], n: number, ok: (h: Scored) => boolean) => runOf(hs, ok).length >= n;
  feat("feat.eaglesRow", "Back-to-Back Eagles", cardFeat(cards.filter(complete), (hs) => inRow(hs, 2, (h) => d(h) <= -2)));
  for (const [n, word] of [[3, "Three"], [4, "Four"], [5, "Five"]] as const) feat(`feat.birdies${n}`, `${word} Birdies in a Row`, cardFeat(cards.filter(complete), (hs) => inRow(hs, n, birdie)));
  for (const par of [3, 5]) feat(`feat.birdiePar${par}s`, `Birdie Every Par ${par}`, cardFeat(full, (hs) => { const l = hs.filter((h) => h.par === par); return l.length >= 2 && l.every(birdie); }, (hs) => hs.filter((h) => h.par === par)));
  feat("feat.firstLast", "Birdie 1 and 18", cardFeat(full, (hs) => [1, 18].every((n) => birdie(hs.find((h) => h.n === n)!)), (hs) => hs.filter((h) => h.n === 1 || h.n === 18)));
  feat("feat.birdieRound5", "Five Birdies in a Round", cardFeat(full, (hs) => hs.filter(birdie).length >= 5, (hs) => hs.filter(birdie)));
  feat("feat.allGreens", "All 18 Greens", cardFeat(allGreens, (_, c) => greens(c).length === 18));
  feat("feat.allFairways", "Every Fairway", cardFeat(allDrives, (_, c) => drives(c).length > 0 && hit(c).length === drives(c).length));
  feat("feat.putts25", "Under 25 Putts", putted.filter((c) => putts(c) < 25).map((c) => on(c, 1, `${putts(c)} Putts`)));
  feat("feat.cleanTrip", "No 3-Putts All Trip", runs.filter((r) => r.cards.length >= 3 && r.cards.every((c) => c.holes.every((h) => h.putts !== null && h.putts <= 2))).map((r) => trip(r, 1, "Done", r.cards)));
  const nine = (list: RecCard[], ok: (hs: Scored[]) => boolean) => list.flatMap((c) => { const hs = scored(c); return (c.size === 9 ? [hs] : [front(hs), back(hs)]).filter((l) => l.length === 9 && ok(l)).map((l) => on(c, 1, `${strokes(l)} (${toParText(over(l))})`, l)); });
  const done = cards.filter(complete);
  feat("feat.bogeyFree", "Bogey-Free Round", cardFeat(full, (hs) => hs.every(parOrBetter)));
  feat("feat.bogeyFreeNine", "Bogey-Free Nine", nine(done, (l) => l.every(parOrBetter)));
  feat("feat.allPars", "All Pars for Nine", nine(done, (l) => l.every((h) => d(h) === 0)));
  feat("feat.underNine", "Under Par for Nine", nine(done, (l) => over(l) < 0));
  feat("feat.evenRound", "Even Par Round", cardFeat(full, (hs) => over(hs) <= 0));
  feat("feat.underRound", "Under Par Round", cardFeat(full, (hs) => over(hs) < 0));
  for (const n of [80, 75, 70]) feat(`feat.break${n}`, `Break ${n}`, cardFeat(full, (hs) => strokes(hs) < n));
  feat("feat.noDoubles", "Round With No Doubles", cardFeat(full, (hs) => hs.every((h) => d(h) <= 1)));
  feat("feat.sameNines", "Same Front and Back, No Bogeys", cardFeat(full, (hs) => strokes(front(hs)) === strokes(back(hs)) && hs.every(parOrBetter)));
  feat("feat.everyone90", "Everyone Under 90", fields.filter((l) => l.every((c) => strokes(scored(c)) < 90)).map((l) => fieldRow(l, 1, `High ${Math.max(...l.map((c) => strokes(scored(c))))}`)));
  feat("feat.eagleWin", "Win a Match With an Eagle", matches.filter((m) => m.holes && m.winner !== "halved").flatMap((m) => { const at = m.holes![clinchAt(m.holes!)]; if (at.won !== (m.winner === 0 ? 1 : -1)) return []; return winnersOf(m).flatMap((who) => { const c = cardAt.get(`${m.trip}:${m.round}:${who}`), h = c && scored(c).find((x) => x.n === at.n); return h && d(h) <= -2 ? [{ ...ofMatch(m, 1, `Hole ${at.n}`, [who]), holes: [at.n], cards: [c!.id] }] : []; }); }));
  feat("feat.win10and8", "Win 10 & 8", margins.filter((m) => m.margin!.up >= 10).map((m) => ofMatch(m, 1, marginText(m.margin!), winnersOf(m))));
  feat("feat.undefeated", "Undefeated Trip", inTrip.filter((x) => x.t.over && x.n >= 5 && x.r.l === 0).map((x) => trip(x, 1, wlText(x.r))));
  feat("feat.perfect", "Win Every Match on a Trip", inTrip.filter((x) => x.t.over && x.n >= 5 && x.r.l === 0 && x.r.h === 0).map((x) => trip(x, 1, wlText(x.r))));
  feat("feat.singles", "Never Lost a Singles Match", people.flatMap((who) => { const l = matchesOf.get(who)!.filter((m) => m.format === "Singles"), r = wl(l, who); return l.length >= 4 && r.l === 0 ? [{ value: 1, text: wlText(r), who: [who] }] : []; }));
  feat("feat.champion10", "Win the Title by 10", titles.filter((w) => w.win >= 10).map((w) => trip(w, 1, `${w.win} Shots`)));
  feat("feat.wire", "Lead After Every Round", titles.filter((w) => w.cards.length >= 3 && behind(w).every((b) => b === 0)).map((w) => trip(w, 1, toParText(w.toPar))));
  feat("feat.underTrip", "Under Par for a Trip", runs.filter((r) => r.toPar < 0).map((r) => trip(r, 1, toParText(r.toPar), r.cards)));
  feat("feat.backToBack", "Back-to-Back Titles", over_.slice(1).flatMap((t, i) => championsOf(t).filter((who) => championsOf(over_[i]).includes(who)).map((who) => trip({ t, who }, 1, `${over_[i].year} and ${t.year}`))));
  feat("feat.titles3", "Three Titles", people.flatMap((who) => { const l = over_.filter((t) => championsOf(t).includes(who)); return l.length >= 3 ? [trip({ t: l[2], who }, 1, l.map((t) => t.year).join(", "))] : []; }));
  feat("feat.tripleCrown", "Triple Crown", over_.flatMap((t) => { const r = inTrip.filter((x) => x.t === t && x.n >= 3), best = Math.max(...r.map((x) => wlPct(x.r))); return championsOf(t).filter((who) => wonTeam(t, who) && r.some((x) => x.who === who && wlPct(x.r) >= best - EPS)).map((who) => trip({ t, who }, 1, wlText(r.find((x) => x.who === who)!.r))); }));
  feat("feat.birdieCourse", "Birdie Every Hole on a Course", [...by(cards.filter((c) => c.size === 18), (c) => `${c.courseKey}|${c.who}`).values()].filter((l) => new Set(l.flatMap((c) => scored(c).filter(birdie).map((h) => h.n))).size === 18).map((l) => ({ value: 1, text: "Done", who: [l[0].who], course: l[0].course, cards: l.map((c) => c.id) })));
  return out;
}

/** "19½ – 13½": the higher score first. */
export function score(points: [number, number] | null): string {
  if (!points) return "";
  const half = (n: number) => n % 1 === 0.5 ? `${Math.floor(n) || ""}½` : String(Math.round(n * 100) / 100);
  return `${half(Math.max(...points))} – ${half(Math.min(...points))}`;
}
