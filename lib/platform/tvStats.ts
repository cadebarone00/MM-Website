import { distanceMeters } from "./golfGps/distance.ts";
import { gpsStrokes, shotStart, type HoleShots } from "./golfGps/shots/model.ts";
import { puttFeet } from "./golfGps/shots/putting.ts";
import type { SharedShot } from "./golfGps/shots/share.ts";
import type { LiveShotHole, LiveShotPick } from "./liveShots.ts";
import { ballLabels, PLAYER_COLORS } from "./playerMarks.ts";

/**
 * Balata Live TV's stats and "Earlier Today" replays (project_specs.md "Balata Live TV as a golf broadcast", owner
 * 2026-12-31), from the round's finished GPS holes. Pure. Every stat carries its own title.
 */
/** A finished hole old enough that nothing here gives a waiting shot away. */
export interface TvHole { player: string; name: string; hole: number; par: number; tee: HoleShots["tee"]; pin: HoleShots["pin"]; shots: SharedShot[] }
export interface TvFlight { at: TvHole; index: number; label: string; color: string; /** Which wave it flies in, from 0. */ wave: number }
export interface TvStat { key: string; title: string; sub: string; rows: { name: string; value: string; color?: string }[];
  /** Its picture in 3D; none = the numbers alone. */ scene?: { view: "hole" | "green"; flights: TvFlight[] } }

const YARD = 0.9144;
const asHole = (h: TvHole): HoleShots => ({ hole: h.hole, tee: h.tee, pin: h.pin, shots: h.shots, ending: h.shots.at(-1)?.holed ? "holed" : null });
const strokes = (h: TvHole) => gpsStrokes(asHole(h)) ?? 0;
const finished = (h: TvHole) => h.shots.at(-1)?.holed === true;
/** Each player's look, the same in every stat. */
function marks(holes: TvHole[]) {
  const names = [...new Set(holes.map((h) => h.name))].sort(), labels = ballLabels(names);
  return new Map(names.map((name, i) => [name, { label: labels[i], color: PLAYER_COLORS[i % PLAYER_COLORS.length] }]));
}
type Marks = ReturnType<typeof marks>;
const group = (holes: TvHole[]) => { const by = new Map<number, TvHole[]>(); for (const h of holes) by.set(h.hole, [...(by.get(h.hole) ?? []), h]); return [...by.values()]; };
const flight = (at: TvHole, index: number, wave: number, m: Marks): TvFlight => ({ at, index, wave, ...m.get(at.name)! });

function hardestHole(holes: TvHole[], m: Marks): TvStat | null {
  const played = group(holes.filter(finished)).filter((g) => g.length >= 3).map((g) => ({ g, over: g.reduce((sum, h) => sum + strokes(h) - h.par, 0) / g.length }));
  const worst = played.sort((a, b) => b.over - a.over || a.g[0].hole - b.g[0].hole)[0];
  if (played.length < 2 || !worst || worst.over <= 0) return null;
  const { g } = worst;
  return { key: "hardest", title: "Hardest Hole", sub: `Hole ${g[0].hole}, Par ${g[0].par}, Average ${(worst.over + g[0].par).toFixed(1)}`,
    rows: [...g].sort((a, b) => strokes(a) - strokes(b)).map((h) => ({ name: h.name, value: String(strokes(h)), color: m.get(h.name)!.color })),
    scene: { view: "hole", flights: g.flatMap((h) => h.shots.flatMap((s, i) => (s.end ? [flight(h, i, i, m)] : []))) } };
}

const driveYards = (h: TvHole) => (h.par >= 4 && h.shots[0]?.end && !h.shots[0].penalty ? Math.round(distanceMeters(h.tee, h.shots[0].end) / YARD) : 0);
function longestDrives(holes: TvHole[], m: Marks): TvStat | null {
  const best = group(holes.filter((h) => driveYards(h) > 0)).filter((g) => g.length >= 2)
    .map((g) => [...g].sort((a, b) => driveYards(b) - driveYards(a)).slice(0, 3)).sort((a, b) => driveYards(b[0]) - driveYards(a[0]))[0];
  return best ? { key: "drives", title: "Longest Drives", sub: `Hole ${best[0].hole}, Par ${best[0].par}`,
    rows: best.map((h) => ({ name: h.name, value: `${driveYards(h)} Yards`, color: m.get(h.name)!.color })), scene: { view: "hole", flights: best.map((h) => flight(h, 0, 0, m)) } } : null;
}

/** One per par 3 with at least two balls on the green. */
function closest(holes: TvHole[], m: Marks): TvStat[] {
  const far = (h: TvHole) => puttFeet(h.shots[0].end!, h.pin);
  return group(holes.filter((h) => h.par === 3 && h.shots[0]?.end)).sort((a, b) => a[0].hole - b[0].hole).flatMap((g): TvStat[] => {
    const on = g.filter((h) => h.shots[0].lie === "green").sort((a, b) => far(a) - far(b));
    return on.length < 2 ? [] : [{ key: `closest:${g[0].hole}`, title: "Closest to the Pin", sub: `Hole ${g[0].hole}, Par 3`,
      rows: on.slice(0, 5).map((h) => ({ name: h.name, value: h.shots[0].holed ? "Hole in One" : `${far(h)} Feet`, color: m.get(h.name)!.color })), scene: { view: "green", flights: g.map((h) => flight(h, 0, 0, m)) } }];
  });
}

/** The putt that finished a hole, in feet (0 = not a putt). */
const madePutt = (h: TvHole) => { const last = h.shots.length - 1, from = finished(h) ? shotStart(asHole(h), last) : null; return from?.lie === "green" ? puttFeet(from.point, h.pin) : 0; };
function longestPutt(holes: TvHole[], m: Marks): TvStat | null {
  const best = [...holes].sort((a, b) => madePutt(b) - madePutt(a))[0], feet = best ? madePutt(best) : 0;
  return feet >= 8 ? { key: "putt", title: "Longest Putt", sub: `Hole ${best.hole}, Par ${best.par}`, rows: [{ name: best.name, value: `${feet} Feet`, color: m.get(best.name)!.color }],
    scene: { view: "green", flights: [flight(best, best.shots.length - 1, 0, m)] } } : null;
}

/** The numbers alone, each under its own title. */
function leaders(holes: TvHole[]): TvStat[] {
  const by = new Map<string, TvHole[]>();
  for (const h of holes.filter(finished)) by.set(h.name, [...(by.get(h.name) ?? []), h]);
  const people = [...by.entries()];
  if (people.length < 2) return [];
  const most = Math.max(...people.map(([, list]) => list.length));
  const table = (key: string, title: string, sub: string, value: (list: TvHole[]) => { sort: number; text: string } | null): TvStat[] => {
    const rows = people.flatMap(([name, list]) => { const v = value(list); return v ? [{ name, ...v }] : []; }).sort((a, b) => b.sort - a.sort).slice(0, 8);
    return rows.length < 2 ? [] : [{ key, title, sub, rows: rows.map((r) => ({ name: r.name, value: r.text })) }];
  };
  // Shares only for players who have played most of what anyone has, so one hole never leads.
  const share = (list: TvHole[], of: (h: TvHole) => boolean, hit: (h: TvHole) => boolean) => {
    const all = list.filter(of), got = all.filter(hit).length;
    return list.length * 2 < most || all.length < 2 ? null : { sort: got / all.length + got / 1000, text: `${got} of ${all.length}` };
  };
  const putts = (h: TvHole) => h.shots.filter((_, i) => shotStart(asHole(h), i).lie === "green").length;
  const onIn = (h: TvHole) => { const i = h.shots.findIndex((s) => s.lie === "green" || s.holed); return i < 0 ? 99 : gpsStrokes({ ...asHole(h), shots: h.shots.slice(0, i + 1), ending: null }) ?? 99; };
  return [
    ...table("birdies", "Most Birdies", "This Round", (list) => { const n = list.filter((h) => strokes(h) < h.par).length; return n ? { sort: n, text: String(n) } : null; }),
    ...table("fairways", "Fairways Hit", "This Round", (list) => share(list, (h) => h.par >= 4, (h) => h.shots[0]?.lie === "fairway" || h.shots[0]?.lie === "green")),
    ...table("greens", "Greens Hit", "This Round", (list) => share(list, () => true, (h) => onIn(h) <= h.par - 2)),
    ...table("putts", "Fewest Putts", "Average a Hole", (list) => { const n = list.reduce((sum, h) => sum + putts(h), 0) / list.length; return list.length * 2 < most || list.length < 2 ? null : { sort: -n, text: n.toFixed(1) }; }),
  ];
}

/** The stat for turn `n`: the kinds take turns, and each kind goes through its own. Null = nothing to show yet. `scenes` = 3D is up. */
export function tvStat(holes: TvHole[], n: number, scenes: boolean, extra: TvStat[] = []): TvStat | null {
  const m = marks(holes), one = (s: TvStat | null) => (s ? [s] : []), numbers = leaders(holes);
  const kinds = [...(scenes ? [one(hardestHole(holes, m)), one(longestDrives(holes, m)), closest(holes, m), one(longestPutt(holes, m))] : []), numbers.length ? numbers : extra].filter((k) => k.length);
  if (!kinds.length) return null;
  const kind = kinds[n % kinds.length];
  return kind[Math.floor(n / kinds.length) % kind.length];
}

/** Fewer good shots than this and they aren't shown a second time. */
const ENOUGH_TO_REPEAT = 8;
/** Good shots from earlier in the round, best first: `used` = keys already replayed. Asks for `limit`; empty = nothing worth it. */
export function replays(holes: TvHole[], used: ReadonlySet<string>, limit: number): { picks: LiveShotPick[]; again: boolean } {
  const drives = holes.map(driveYards).filter(Boolean).sort((a, b) => b - a), longDrive = drives[Math.min(9, drives.length - 1)] ?? Infinity;
  const all = holes.flatMap((h, order) => {
    const at: LiveShotHole = { ...h, fresh: [], order };
    return h.shots.flatMap((s, index) => {
      const from = shotStart(asHole(h), index), putt = from.lie === "green", feet = s.end ? puttFeet(s.end, h.pin) : Infinity;
      const points = s.penalty || !s.end ? 0
        // A short birdie putt counts about the same as the shot that set it up, so replays aren't all tap-ins.
        : s.holed && strokes(h) === h.par - 1 && putt && puttFeet(from.point, h.pin) < 10 ? 50
        : s.holed && strokes(h) < h.par ? 100 + (h.par - strokes(h)) * 20
        : s.holed && !putt ? 95
        : s.holed && puttFeet(from.point, h.pin) >= 12 ? 60 + puttFeet(from.point, h.pin) / 2
        : !putt && feet <= 12 ? 55 - feet
        : index === 0 && driveYards(h) >= longDrive ? 40 + driveYards(h) / 100 : 0;
      return points ? [{ key: `${h.player}:${h.hole}:${index}`, at, index, points }] : [];
    });
  }).sort((a, b) => b.points - a.points);
  let left = all.filter((p) => !used.has(p.key)), again = false;
  if (!left.length && all.length >= ENOUGH_TO_REPEAT) { left = all; again = true; }
  return { again, picks: left.slice(0, limit).sort((a, b) => a.at.order - b.at.order || a.index - b.index).map(({ key, at, index }) => ({ key, at, index })) };
}
