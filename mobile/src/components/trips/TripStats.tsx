import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { minusSign } from "~/lib/playBoxLook.ts";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { ScoreEdit } from "@/lib/platform/playerRounds";
import { BOARD_DEFS, courseInsights, tripStatBoards, type HoleStat, type PlayerStat, type StatGroup, type StretchStat, type TripRound } from "@/lib/platform/tripInsights";
import { roundLine, type TripStatsRow, type TripStatsTotals } from "@/lib/platform/tripStats";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GoldBox } from "./GoldBox.tsx";
import { StatBoard } from "./StatBoard.tsx";
import { holeRows, playerRows, roundRows, statValue, stretchRows, type BoardRow } from "~/lib/statBoardRows.ts";

/** The leaderboard a tap opens (owner 2027-01-02). */
type Board = { title: string; detail?: string; column: string; rows: BoardRow[]; people?: boolean };

/**
 * Golf → Stats in the app (website GolfTripStats, project_specs.md Golf Trips part 2d slice 2): the trip's stats from
 * saved rounds only, in two views, Course (courses ranked, standout holes and stretches, by par, every hole) and
 * Individual (best / worst per stat, tap for everyone, then every player's totals and rounds), plus the organizer's
 * own score changes. Same shared maths as the website (lib/platform/tripInsights.ts). Nothing is filled in from samples.
 */
export type TripStatsView = { players: (TripStatsRow & { name: string })[]; trip: TripStatsTotals | null; rounds?: TripRound[];
  /** Each round's trip handicap by profile id (live trips, owner 2026-12-16). */ handicaps?: Record<number, Record<string, number>>;
  /** False until the trip's first round starts: no Trip Handicap yet (owner 2026-12-20). */ started?: boolean;
  /** The same, counting cards not submitted yet (owner 2027-01-02, live trip Stats). Stats screens show this when present. */
  live?: { players: (TripStatsRow & { name: string })[]; trip: TripStatsTotals | null; rounds: TripRound[] } };
/** What a Stats screen shows: the live set when there is one. */
export const statsShown = (view: TripStatsView) => view.live ?? view;
export type ScoreChangeLine = { name: string; edit: ScoreEdit };

const toPar = (n: number, decimals = 2) => { const v = Number(n.toFixed(decimals)); return v === 0 ? "E" : v > 0 ? `+${v}` : minusSign(String(v)); };
export const value = (unit: PlayerStat["unit"], n: number) => unit === "pct" ? `${n}%` : unit === "toPar" ? toPar(n, Math.abs(n) >= 3 ? 1 : 2) : n.toFixed(1);
const shortCourse = (name: string) => courseDisplayName(name).split(/\s+/).slice(0, 2).join(" ");
const first = (name: string) => name.split(/\s+/)[0];
const holeLine = (h: HoleStat) => `${shortCourse(h.course)} #${h.hole}  ${h.plays} played`;
const stretchLine = (s: StretchStat) => `${shortCourse(s.course)} #${s.from}–${s.to}`;
/** Website stat tones: green = easy / best, red = hard / worst. Text is cream at 60–75% like the website. */
const EASY = "#8fd0a5", HARD = "#e08a8a";
const ink = (alpha: number) => `rgba(251,248,241,${alpha})`;
const one = (n: number | null) => n === null ? "—" : n.toFixed(1);
const show = (n: number | null, suffix = "") => n === null ? "—" : `${n}${suffix}`;

/** A trip's stats before any round is submitted: every player listed, every number blank (owner 2026-12-06). */
export function emptyTripStats(players: { profileId: string; name: string }[]): TripStatsView {
  return { players: players.map((p) => ({ ...p, rounds: 0, scoringAvg: 0, puttsAvg: null, fairwayPct: null, greenPct: null })), trip: null, rounds: [], started: false };
}

/** The whole Stats layout always shows; numbers are "—" until rounds are submitted (`stats` undefined or no totals yet). */
export function TripStats({ stats: given, changes = [], spectator = false }: { stats: TripStatsView | undefined; changes?: ScoreChangeLine[]; spectator?: boolean }) {
  // Live trip Stats (owner 2027-01-02): every number counts cards not submitted yet, from hole 1 of round 1.
  const stats = given ? statsShown(given) : emptyTripStats([]);
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [view, setView] = useState<"course" | "individual">("course");
  const [openPlayer, setOpenPlayer] = useState<string | null>(null);
  const names = new Map(stats.players.map((p) => [p.profileId, p.name]));
  const nameOf = (id: string) => names.get(id) ?? id;
  const rounds = stats.rounds ?? [];
  const liveIds = new Set(rounds.filter((r) => r.live).map((r) => r.profileId));
  const totalsRow = (key: string, name: string, s: TripStatsTotals | null, total = false) => (
    <Pressable key={key} accessibilityRole={total ? "text" : "button"} accessibilityState={total ? undefined : { expanded: openPlayer === key }} disabled={total}
      onPress={() => setOpenPlayer(openPlayer === key ? null : key)} style={[styles.tr, total && styles.totalRow]}>
      <Text style={[styles.th, total && { color: colors.goldBright }]} numberOfLines={1}>{name}{liveIds.has(key) ? <Text style={styles.liveTag}>  LIVE</Text> : null}</Text>
      {(s && s.rounds > 0 ? [String(s.rounds), one(s.scoringAvg), one(s.puttsAvg), show(s.fairwayPct, "%"), show(s.greenPct, "%")] : ["\u2014", "—", "—", "—", "—"]).map((cell, i) => <Text key={i} style={styles.td}>{cell}</Text>)}
    </Pressable>
  );
  const roundsOf = (id: string) => rounds.filter((r) => r.profileId === id).map((r, i) => {
    const line = roundLine(r); // the Stats truth's numbers for this one round; nothing is worked out here
    return <View key={`${id}:${i}`} style={[styles.tr, styles.roundRow]}>
      <Text style={[styles.th, styles.roundName]} numberOfLines={1}>{shortCourse(r.course.name)} {line.toPar === null ? "" : toPar(line.toPar, 0)}</Text>
      {["", String(r.total), line.putts === null ? "—" : String(line.putts), show(line.fairwayPct, "%"), show(line.greenPct, "%")].map((cell, j) => <Text key={j} style={styles.td}>{cell}</Text>)}
    </View>;
  });
  return (
    <Box title={spectator ? "Round Stats" : "Trip Stats"}>
      <View style={styles.switch} accessibilityRole="tablist" accessibilityLabel="Stats view">
        {(["course", "individual"] as const).map((v) => <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: view === v }} onPress={() => setView(v)} style={[styles.switchItem, view === v && styles.on]}>
          <Text style={[styles.switchText, view === v && styles.onText]}>{v === "course" ? "Course" : "Individual"}</Text>
        </Pressable>)}
      </View>
      {view === "course" ? <CourseView rounds={rounds} nameOf={nameOf} /> : <>
        <IndividualView rounds={rounds} nameOf={nameOf} />
        <Text style={styles.heading}>All players</Text>
        <View style={styles.tr}>{["Player", "Rds", "Avg", "Putts", "FWY", "GIR"].map((h, i) => <Text key={h} style={[i ? styles.td : styles.th, styles.headCell]}>{h}</Text>)}</View>
        {stats.players.flatMap((p) => [totalsRow(p.profileId, p.name, p), ...(openPlayer === p.profileId ? roundsOf(p.profileId) : [])])}
        {totalsRow("trip", "Trip", stats.trip, true)}
      </>}
      {changes.length > 0 && <View accessibilityLabel="Organizer's own score changes" style={{ gap: 4 }}>
        <Text style={styles.heading}>Organizer’s own score changes</Text>
        {changes.map(({ name, edit }, i) => <Text key={i} style={styles.muted}>{name}, hole {edit.hole} {edit.field}: {String(edit.from ?? "—")} → {String(edit.to ?? "—")}. {edit.reason}</Text>)}
      </View>}
    </Box>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <GoldBox style={styles.box}><Text style={styles.title}>{title}</Text>{children}</GoldBox>;
}

function CourseView({ rounds, nameOf }: { rounds: TripRound[]; nameOf: (id: string) => string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const c = courseInsights(rounds, nameOf);
  const [open, setOpen] = useState<Board | null>(null);
  // Every tile opens its full leaderboard (owner 2027-01-02): every hole / stretch / round in order; tap one for who made
  // what there, or that scorecard.
  const holes = (title: string, order: "hard" | "easy" | "birdies" | "bogeys"): Board => ({ title, column: "HOLE", rows: holeRows(c.holes, order) });
  const stretches = (title: string, order: "hard" | "easy"): Board => ({ title, column: "STRETCH", rows: stretchRows(c.stretches, order) });
  const cards = (title: string, order: "best" | "worst"): Board => ({ title, column: "ROUND", rows: roundRows(c.rounds, order), people: true });
  const tiles: { label: string; main: string; sub: string; hard: boolean; detail: Board }[] = [
    ...(c.hardestHole ? [{ label: "Hardest hole", main: toPar(c.hardestHole.avgToPar), sub: holeLine(c.hardestHole), hard: true, detail: holes("Hardest hole", "hard") }] : []),
    ...(c.easiestHole ? [{ label: "Easiest hole", main: toPar(c.easiestHole.avgToPar), sub: holeLine(c.easiestHole), hard: false, detail: holes("Easiest hole", "easy") }] : []),
    ...(c.mostBirdied ? [{ label: "Most birdies", main: `${c.mostBirdied.birdies} of ${c.mostBirdied.plays}`, sub: holeLine(c.mostBirdied), hard: false, detail: holes("Most birdies", "birdies") }] : []),
    ...(c.mostBogeyed ? [{ label: "Most bogeys", main: `${c.mostBogeyed.bogeys} of ${c.mostBogeyed.plays}`, sub: holeLine(c.mostBogeyed), hard: true, detail: holes("Most bogeys", "bogeys") }] : []),
    ...(c.hardestStretch ? [{ label: "Hardest stretch", main: toPar(c.hardestStretch.avgToPar), sub: stretchLine(c.hardestStretch), hard: true, detail: stretches("Hardest stretch", "hard") }] : []),
    ...(c.easiestStretch ? [{ label: "Easiest stretch", main: toPar(c.easiestStretch.avgToPar), sub: stretchLine(c.easiestStretch), hard: false, detail: stretches("Easiest stretch", "easy") }] : []),
    ...(c.bestRound ? [{ label: "Best round", main: `${c.bestRound.total} (${toPar(c.bestRound.toPar, 0)})`, sub: `${first(c.bestRound.name)}  ${shortCourse(c.bestRound.course)}`, hard: false,
      detail: cards("Best round", "best") }] : []),
    ...(c.worstRound ? [{ label: "Toughest round", main: `${c.worstRound.total} (${toPar(c.worstRound.toPar, 0)})`, sub: `${first(c.worstRound.name)}  ${shortCourse(c.worstRound.course)}`, hard: true,
      detail: cards("Toughest round", "worst") }] : []),
  ];
  const labels = ["Hardest hole", "Easiest hole", "Most birdies", "Most bogeys", "Hardest stretch", "Easiest stretch", "Best round", "Toughest round"];
  // Every hole's colors (website GolfTripStats.module.css .mix).
  const t = c.totals, mix = [["Eagles+", t.eagles, "#e7c76a"], ["Birdies", t.birdies, "#8fd0a5"], ["Pars", t.pars, "rgba(251,248,241,0.55)"], ["Bogeys", t.bogeys, "#e0a17a"], ["Doubles+", t.doubles, "#d0606a"]] as const;
  const totalHoles = mix.reduce((a, [, n]) => a + n, 0);
  return <View>
    <>
      <Text style={[styles.heading, { marginTop: 0 }]}>Courses  Hardest First</Text>
      <View style={{ gap: 2 }}>
        {c.courses.map((course, i) => <View key={course.course} style={[styles.ranked, i % 2 === 0 && styles.stripe]}><Text style={styles.rank}>{i + 1}</Text><Text style={styles.rankName} numberOfLines={1}>{courseDisplayName(course.course)}</Text><Text style={styles.rankValue}>{toPar(course.avgToPar, 1)}</Text></View>)}
      </View>
      {c.courses.length === 0 && <Text style={styles.muted}>{"\u2014"}</Text>}
    </>
    {/* Standout tiles: a red edge for the hard ones, green for the easy ones. */}
    <View style={styles.tiles}>
      {labels.map((label) => { const tile = tiles.find((item) => item.label === label); return tile ? <Pressable key={tile.label} accessibilityRole="button" onPress={() => setOpen(tile.detail)}
        style={({ pressed }) => [styles.tile, { borderLeftColor: tile.hard ? HARD : EASY }, pressed && { opacity: 0.7 }]}>
        <Text style={styles.tileLabel}>{tile.label}</Text>
        <Text style={styles.tileMain}>{tile.main}</Text>
        <Text style={styles.tileSub} numberOfLines={1}>{tile.sub}</Text>
      </Pressable> : <View key={label} style={styles.tile}><Text style={styles.tileLabel}>{label}</Text><Text style={styles.tileMain}>{"\u2014"}</Text><Text style={styles.tileSub}>{"\u2014"}</Text></View>; })}
    </View>
    {open && <StatBoard {...open} rounds={rounds} nameOf={nameOf} onClose={() => setOpen(null)} />}
    <Text style={styles.heading}>By par</Text>
    <View style={styles.parRow}>{c.byPar.map((p) => <View key={p.par} style={styles.parTile}><Text style={styles.parLabel}>Par {p.par}s</Text><Text style={styles.parValue}>{p.avgToPar === null ? "—" : toPar(p.avgToPar)}</Text></View>)}</View>
    <>
      <Text style={styles.heading}>Every hole</Text>
      {totalHoles > 0 && <View style={styles.mix} accessibilityLabel={mix.map(([l, n]) => `${l} ${n}`).join(", ")}>{mix.map(([l, n, color]) => n > 0 && <View key={l} style={{ flexGrow: n, minWidth: 3, backgroundColor: color }} />)}</View>}
      <View style={styles.legend}>{mix.map(([l, n, color]) => <View key={l} style={styles.legendItem}><View style={[styles.dot, { backgroundColor: color }]} /><Text style={styles.legendText}>{l} <Text style={styles.legendNum}>{totalHoles ? n : "\u2014"}</Text></Text></View>)}</View>
    </>
  </View>;
}

/** The Individual stats in boxes of similar stats (owner 2027-01-02): Totals, Streaks, One Round, then the Rates. */
const GROUPS: StatGroup[] = ["Totals", "Streaks", "One Round", "Rates"];

function IndividualView({ rounds, nameOf }: { rounds: TripRound[]; nameOf: (id: string) => string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const boards = tripStatBoards(rounds, nameOf);
  const [open, setOpen] = useState<Board | null>(null);
  // Every stat is listed from the start; a dash until someone has a number (fixed layout, owner 2026-12-06).
  return <View style={{ gap: 4 }}>
    {GROUPS.map((group) => <View key={group} style={{ gap: 4 }}>
      <Text style={[styles.heading, group === "Totals" && { marginTop: 0 }]}>{group}</Text>
      {BOARD_DEFS.filter((def) => def.group === group).map((def) => {
        const s = boards.find((item) => item.id === def.id);
        if (!s) return <View key={def.id} style={styles.leader}><View style={styles.leaderHead}><Text style={[styles.leaderLabel, { flex: 1.1 }]} numberOfLines={1}>{def.label}</Text><BestWorst name={"\u2014"} shown={"\u2014"} edge={EASY} /><BestWorst name={"\u2014"} shown={"\u2014"} edge={HARD} /></View></View>;
        const best = s.ranking[0], worst = s.ranking.at(-1)!;
        return <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.label}, see everyone`} onPress={() => setOpen({ title: s.label, detail: s.detail, column: "PLAYER", rows: playerRows(s), people: true })}
          style={({ pressed }) => [styles.leader, pressed && { opacity: 0.7 }]}>
          {/* Website .leaderHead: the stat, then best (green edge) and worst (red edge) pills. */}
          <View style={styles.leaderHead}>
            <Text style={[styles.leaderLabel, { flex: 1.1 }]} numberOfLines={1}>{s.label}</Text>
            <BestWorst name={first(best.name)} shown={statValue(s.unit, best.value)} edge={EASY} />
            {s.ranking.length > 1 ? <BestWorst name={first(worst.name)} shown={statValue(s.unit, worst.value)} edge={HARD} /> : <View style={{ flex: 1 }} />}
          </View>
        </Pressable>;
      })}
    </View>)}
    {open && <StatBoard {...open} rounds={rounds} nameOf={nameOf} onClose={() => setOpen(null)} />}
  </View>;
}

function BestWorst({ name, shown, edge }: { name: string; shown: string; edge: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.bw, { borderLeftColor: edge }]}><Text style={styles.bwName} numberOfLines={1}>{name}</Text><Text style={styles.bwValue}>{shown}</Text></View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // TestFlight look (website GolfTripStats.module.css, compact pass): all Spectral (owner 2026-12-22: Barlow retired).
  box: { marginHorizontal: gutter, padding: 16, gap: 10, borderRadius: 20, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.3), backgroundColor: colors === defaultColors ? colors.boardBottom : "#2d0a0c" },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  heading: { marginTop: 14, marginBottom: 6, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: ink(0.6), textTransform: "uppercase" },
  switch: { flexDirection: "row", gap: 4, borderRadius: radius.control, padding: 3, backgroundColor: withAlpha(colors.white, 0.06) },
  switchItem: { flex: 1, minHeight: 30, alignItems: "center", justifyContent: "center", borderRadius: 9 },
  switchText: { fontFamily: fonts.bold, fontSize: 12, color: ink(0.75) },
  on: { backgroundColor: colors.avatarGold },
  onText: { color: colors === defaultColors ? colors.ink : "#2a0d16" },
  ranked: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 28, paddingHorizontal: 6, borderRadius: radius.chip },
  stripe: { backgroundColor: withAlpha(colors.white, 0.04) },
  rank: { width: 20, textAlign: "right", fontFamily: fonts.semibold, fontSize: 13, color: ink(0.5) },
  rankName: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  rankValue: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tile: { width: "48%", flexGrow: 1, paddingVertical: 7, paddingHorizontal: 9, gap: 1, borderRadius: radius.close, borderLeftWidth: 3, backgroundColor: withAlpha(colors.white, 0.05) },
  tileLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.55, color: ink(0.6), textTransform: "uppercase" },
  tileMain: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 18, color: colors.cream },
  tileSub: { fontFamily: fonts.semibold, fontSize: 11, color: ink(0.7) },
  parRow: { flexDirection: "row", gap: 6 },
  parTile: { flex: 1, alignItems: "center", gap: 2, padding: 6, borderRadius: radius.close, backgroundColor: withAlpha(colors.white, 0.05) },
  parLabel: { fontFamily: fonts.semibold, fontSize: 11, color: ink(0.6) },
  parValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  mix: { flexDirection: "row", gap: 2, height: 14, borderRadius: 7, overflow: "hidden" },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 6, marginTop: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 9, height: 9, borderRadius: radius.mark },
  legendText: { fontFamily: fonts.semibold, fontSize: 12, color: ink(0.75) },
  legendNum: { fontFamily: fonts.bold, color: colors.cream },
  liveTag: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.tripLive },
  leader: { paddingVertical: 6, paddingHorizontal: 8, borderRadius: radius.close, backgroundColor: withAlpha(colors.white, 0.05) },
  leaderHead: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: minTap },
  leaderLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  bw: { flex: 1, flexDirection: "row", justifyContent: "space-between", gap: 4, minWidth: 0, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 6, borderLeftWidth: 2, backgroundColor: withAlpha(colors.black, 0.18) },
  bwName: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  bwValue: { fontFamily: fonts.bold, fontSize: 12, color: colors.avatarGold },
  tr: { flexDirection: "row", alignItems: "center", minHeight: 36, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  th: { flex: 2, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  td: { flex: 1, textAlign: "center", fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, fontVariant: ["tabular-nums"] },
  headCell: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: ink(0.6), textTransform: "uppercase" },
  totalRow: { borderTopColor: colors.boardBorderSoft },
  roundRow: { minHeight: 30 },
  roundName: { paddingLeft: 10, fontFamily: fonts.regular, color: colors.boardInk },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
