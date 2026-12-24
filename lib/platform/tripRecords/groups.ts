import type { TripRecord } from "./records.ts";

/**
 * Records grouped into boxes, each record beside its opposite (owner 2026-12-23,
 * docs/superpowers/specs/2026-12-23-records-opposites-design.md): each tab's boxes in order, and each box's lines in order.
 * A line is one record (full width) or a pair [good, its opposite]. Only the look: the math stays in records.ts.
 */
export type Line = string | [string, string];
export interface Group { title: string; lines: Line[]; /** Milestones: no opposites, so two to a line in order. */ twoUp?: true }

/** A streak and its opposite, in one round or across a trip. */
const streakPairs = (end: "" | "Trip"): Line[] => [
  [`streak.birdies${end}`, `streak.bogeys${end}`], [`streak.pars${end}`, `streak.doubles${end}`], [`streak.noDouble${end}`, `streak.noBirdie${end}`],
  [`streak.onePutts${end}`, `streak.threePutts${end}`], [`streak.fairways${end}`, `streak.fairwaysMissed${end}`], [`streak.greens${end}`, `streak.greensMissed${end}`],
  `streak.no3Putt${end}`,
];

export const RECORD_GROUPS: Record<string, Group[]> = {
  Round: [
    { title: "Low Scores", lines: [["round.low", "round.high"], ["round.toPar", "round.toParHigh"], ["round.net", "round.netHigh"], ["round.front", "round.frontHigh"], ["round.back", "round.backHigh"], ["round.nineHole", "round.nineHoleHigh"]] },
    { title: "Scoring", lines: [["round.birdies", "round.fewestBirdies"], ["round.pars", "round.fewestPars"], ["round.fewestBogeys", "round.bogeys"], ["round.fewestDoubles", "round.doubles"]] },
    { title: "Stretches", lines: [["round.start", "round.startWorst"], ["round.finish", "round.finishWorst"], ["round.stretch3", "round.stretch3Worst"], ["round.stretch6", "round.stretch6Worst"], ["round.comeback", "round.collapse"]] },
    { title: "By Par", lines: [["round.par3s", "round.par3sWorst"], ["round.par4s", "round.par4sWorst"], ["round.par5s", "round.par5sWorst"]] },
    { title: "The Card", lines: [["round.fewestKinds", "round.mostKinds"]] },
  ],
  Holes: [
    { title: "Par by Par", lines: [["hole.low3", "hole.high3"], ["hole.low4", "hole.high4"], ["hole.low5", "hole.high5"]] },
    { title: "Big Numbers", lines: [["hole.bestToPar", "hole.blowup"], "hole.high"] },
    { title: "Hole by Hole", lines: [["hole.easiest", "hole.hardest"], ["hole.mostBirdied", "hole.neverBirdied"], ["hole.owned", "hole.ownedWorst"]] },
  ],
  Streaks: [
    { title: "In One Round", lines: streakPairs("") },
    { title: "Across a Trip", lines: streakPairs("Trip") },
    { title: "Round After Round", lines: [["streak.under80", "streak.under90"]] },
    { title: "Matches and Teams", lines: [["streak.won", "streak.lost"], ["streak.unbeaten", "streak.winless"], ["streak.teamYears", "streak.teamYearsLost"]] },
  ],
  "Tee and Greens": [
    { title: "One Round", lines: [["tee.fairways", "tee.fewestFairways"], ["tee.greens", "tee.fewestGreens"], ["tee.missleft", "tee.missright"]] },
    { title: "Percentages", lines: [["tee.fairwayPctTrip", "tee.fairwayPctTripWorst"], ["tee.fairwayPct", "tee.fairwayPctWorst"], ["tee.greenPctTrip", "tee.greenPctTripWorst"], ["tee.greenPct", "tee.greenPctWorst"]] },
    { title: "Short Game", lines: [["tee.scrambles", "tee.grinder"], ["tee.scramblePct", "tee.scramblePctWorst"]] },
  ],
  Putting: [
    { title: "One Round", lines: [["putt.fewest", "putt.most"], ["putt.ones", "putt.threes"], "putt.hole"] },
    { title: "Averages", lines: [["putt.avgTrip", "putt.avgTripWorst"], ["putt.avg", "putt.avgWorst"], ["putt.onGreens", "putt.onGreensWorst"]] },
    { title: "Career Totals", lines: [["putt.zeros", "putt.cleanRounds"]] },
  ],
  "One Trip": [
    { title: "Scoring", lines: [["trip.toPar", "trip.toParHigh"], ["trip.birdies", "trip.fewestBirdies"], ["trip.pars", "trip.fewestPars"], ["trip.steady", "trip.unsteady"]] },
    { title: "Winning", lines: [["trip.margin", "trip.closest"], ["trip.comeback", "trip.championWorst"]] },
    { title: "Round to Round", lines: [["trip.improve", "trip.drop"]] },
    { title: "Matches", lines: [["trip.matchPoints", "trip.fewestMatchPoints"], ["trip.matchRecord", "trip.matchRecordWorst"]] },
  ],
  Career: [
    { title: "Played", lines: [["career.trips", "career.rounds"], ["career.holes", "career.strokes"]] },
    { title: "Scoring", lines: [["career.average", "career.averageWorst"], ["career.toPar", "career.toParWorst"], ["career.par3", "career.par3Worst"], ["career.par4", "career.par4Worst"], ["career.par5", "career.par5Worst"], ["career.birdieRate", "career.doubleRate"], ["career.improved", "career.declined"], "career.bounceBack"] },
    { title: "Totals", lines: [["career.birdies", "career.doubles"], ["career.pars", "career.bogeys"], ["career.under80", "career.under90"], "career.eagles"] },
    { title: "Finishes", lines: [["career.titles", "career.last"], ["career.seconds", "career.top3"]] },
  ],
  Matches: [
    { title: "Record", lines: [["match.wins", "match.losses"], ["match.pct", "match.pctWorst"], ["match.points", "match.halves"], ["match.on18", "match.lostOn18"]] },
    { title: "By Format", lines: [["match.singles", "match.singlesWorst"], ["match.fourball", "match.fourballWorst"], ["match.altShot", "match.altShotWorst"]] },
    { title: "Single Match", lines: [["match.biggestWin", "match.biggestLoss"], ["match.comeback", "match.blownLead"], "match.earliest"] },
  ],
  "Partners and Rivals": [
    { title: "Partners", lines: [["pair.best", "pair.worst"], "pair.most"] },
    { title: "Rivals", lines: [["rival.oneSided", "rival.closest"], ["rival.most", "rival.neverBeaten"]] },
  ],
  Teams: [
    { title: "Trip Results", lines: [["team.biggest", "team.closest"], ["team.titles", "team.points"], "team.comeback"] },
    { title: "Team Rounds", lines: [["team.bestBall", "team.bestBallHigh"], ["team.altShot", "team.altShotHigh"], "team.session"] },
  ],
  Courses: [
    { title: "Course Records", lines: ["course.low"] },
    { title: "Course by Course", lines: [["course.easiest", "course.hardest"], ["course.owned", "course.ownedWorst"], "course.most"] },
    { title: "Stretches", lines: [["course.easyStretch", "course.hardStretch"]] },
  ],
  Field: [
    { title: "The Whole Group", lines: [["field.best", "field.worst"], ["field.birdies", "field.doubles"], "field.tied"] },
  ],
  Milestones: [
    { title: "Aces and Eagles", twoUp: true, lines: ["feat.ace", "feat.ace4", "feat.albatross", "feat.eagle", "feat.eagles2", "feat.eaglesRow"] },
    { title: "Birdies", twoUp: true, lines: ["feat.birdies3", "feat.birdies4", "feat.birdies5", "feat.birdiePar3s", "feat.birdiePar5s", "feat.firstLast", "feat.birdieRound5", "feat.birdieCourse"] },
    { title: "Scoring", twoUp: true, lines: ["feat.bogeyFree", "feat.bogeyFreeNine", "feat.allPars", "feat.underNine", "feat.evenRound", "feat.underRound", "feat.break80", "feat.break75", "feat.break70", "feat.noDoubles", "feat.sameNines", "feat.everyone90"] },
    { title: "Tee to Green", twoUp: true, lines: ["feat.allGreens", "feat.allFairways", "feat.putts25", "feat.cleanTrip"] },
    { title: "Matches", twoUp: true, lines: ["feat.eagleWin", "feat.win10and8", "feat.undefeated", "feat.perfect", "feat.singles"] },
    { title: "Titles", twoUp: true, lines: ["feat.champion10", "feat.wire", "feat.underTrip", "feat.backToBack", "feat.titles3", "feat.tripleCrown"] },
  ],
};

/** One line on screen: a record, and its opposite beside it (null = full width). */
export interface ShownLine { left: TripRecord; right: TripRecord | null }

/**
 * One tab's records as boxes of lines, in order. A pair shows both halves; if only one of the pair exists on these trips
 * (Net, Missed Left/Right) it takes the full width; if neither does, the line is gone. Empty boxes are left out; a record on
 * no list lands in a last "More" box.
 */
export function groupRecords(section: string, records: TripRecord[]): { title: string; lines: ShownLine[] }[] {
  const mine = records.filter((r) => r.section === section), byId = new Map(mine.map((r) => [r.id, r]));
  const single = (r: TripRecord): ShownLine => ({ left: r, right: null });
  const groups = (RECORD_GROUPS[section] ?? []).map((g) => {
    if (g.twoUp) {
      const list = g.lines.flat().flatMap((id) => byId.get(id) ?? []);
      return { title: g.title, lines: list.flatMap((r, i) => i % 2 ? [] : [{ left: r, right: list[i + 1] ?? null }]) };
    }
    return { title: g.title, lines: g.lines.flatMap((line): ShownLine[] => {
      const [a, b] = (typeof line === "string" ? [line] : line).map((id) => byId.get(id) ?? null);
      return a && b ? [{ left: a, right: b }] : a ? [single(a)] : b ? [single(b)] : [];
    }) };
  });
  const listed = new Set(groups.flatMap((g) => g.lines.flatMap((l) => [l.left.id, l.right?.id])));
  return [...groups, { title: "More", lines: mine.filter((r) => !listed.has(r.id)).map(single) }].filter((g) => g.lines.length);
}

/** One holder of a record: a name, with their year on the right (or NEW in gold for the live trip). */
export interface HolderLine { name: string; when: string | null; isNew: boolean }

/**
 * Who holds a record, one line each (owner 2026-12-23): up to 3 people; 4 or more (or a tie longer than the list) as one
 * "# Tied" line. The same person twice is one line with both years. Years show on All Time only.
 */
export function holderLines(held: { name: string; year: number | null; live: boolean }[], o: { tied: number; shown: number; allTime: boolean }): HolderLine[] {
  const byName = new Map<string, { years: Set<number>; live: boolean }>();
  for (const h of held) {
    const got = byName.get(h.name) ?? { years: new Set<number>(), live: false };
    if (h.year !== null) got.years.add(h.year);
    got.live ||= h.live;
    byName.set(h.name, got);
  }
  // Tied counts people, not rounds (a long list still keeps everyone's first row, so every holder is here).
  if (byName.size > 3) return [{ name: `${byName.size} Tied`, when: null, isNew: false }];
  // Years only when the list is whole; 3 or more years read as a count so the name is never crowded out.
  const when = (years: Set<number>) => !o.allTime || !years.size || o.tied > o.shown ? null : years.size > 2 ? `${years.size} Years` : [...years].sort().join(", ");
  return [...byName].map(([name, x]) => ({ name, isNew: x.live, when: x.live ? null : when(x.years) }));
}

/** A record's places, like a golf leaderboard (owner 2026-12-24): "1", "T2", "T2", "4". Rows come best first. */
export function placeLabels(rows: { value: number; sub?: number }[]): string[] {
  const level = (a: { value: number; sub?: number }, b: { value: number; sub?: number }) => Math.abs(a.value - b.value) < 1e-9 && Math.abs((a.sub ?? 0) - (b.sub ?? 0)) < 1e-9;
  return rows.map((row) => {
    const place = rows.findIndex((r) => level(r, row)) + 1, tied = rows.filter((r) => level(r, row)).length > 1;
    return `${tied ? "T" : ""}${place}`;
  });
}
