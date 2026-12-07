import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { scorecardOverview } from "@/lib/platform/scorecardOverview";
import { toParText } from "@/lib/platform/roundScoring";
import type { TrackedStats } from "@/lib/platform/personalRound";
import type { ShotResult } from "@/lib/platform/playerRounds";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

export type ScorecardPerson = { key: string; name: string; strokes: (number | null)[] };
const shot = (value: ShotResult | null | undefined) => value === "center" ? "✓" : value === "left" ? "←" : value === "right" ? "→" : value === "up" ? "↑" : value === "down" ? "↓" : "—";

/** Shared vertical in-round card. Yardage and stats are shown only when supplied. */
export function ScorecardSummary({ people, meKey, par, yardage, range, tracked, myStats, onHole }: {
  people: ScorecardPerson[]; meKey: string; par: number[]; yardage?: (number | null)[] | null; range: [number, number];
  tracked?: TrackedStats; myStats?: MyStats; onHole?: (hole: number) => void;
}) {
  const palette = useTripColors();
  const styles = createStyles(palette);
  const holes = Array.from({ length: range[1] - range[0] }, (_, index) => range[0] + index);
  const personColumn = (person: ScorecardPerson) => ({
    key: person.key, title: person.key === meKey ? "Score" : person.name.split(/\s+/)[0], score: true,
    value: (h: number) => person.strokes[h] == null ? "—" : String(person.strokes[h]),
  });
  const columns: { key: string; title: string; score?: boolean; value: (hole: number) => string }[] = people.filter(person => person.key === meKey).map(personColumn);
  if (tracked && myStats) {
    if (tracked.putts) columns.push({ key: "putts", title: "Putts", value: h => myStats.putts[h] == null ? "—" : String(myStats.putts[h]) });
    if (tracked.fairways) columns.push({ key: "fairways", title: "FWY", value: h => par[h] === 3 ? "—" : shot(myStats.fairways[h]) });
    if (tracked.greens) columns.push({ key: "greens", title: "GIR", value: h => shot(myStats.greens[h]) });
    if (tracked.penalties) columns.push({ key: "penalties", title: "Pen", value: h => { const p = myStats.penalties[h]; return p?.fairway && p?.green ? "F/G" : p?.fairway ? "F" : p?.green ? "G" : "—"; } });
  }
  columns.push(...people.filter(person => person.key !== meKey).map(personColumn));
  return <View style={styles.body}>
    <View style={styles.summaries}>{people.map(person => {
      const { thru, toPar, total, holes: count } = scorecardOverview(person.strokes, par, range);
      return <View key={person.key} style={styles.summary}><Text numberOfLines={1} style={styles.name}>{person.name}{person.key === meKey ? " · You" : ""}</Text>
        <View style={styles.summaryNumbers}><Text style={styles.summaryScore}>{total === null ? "—" : total}</Text><Text style={styles.summaryDetail}>{thru ? `${toParText(toPar!)} · ${thru}/${count} holes` : "No scores yet"}</Text></View></View>;
    })}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.tableContainer}>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}><Cell styles={styles} text="Hole" header width={48} /><Cell styles={styles} text="Yds" header width={56} /><Cell styles={styles} text="Par" header width={48} />{columns.map(column => <Cell styles={styles} key={column.key} text={column.title} header width={62} />)}</View>
        {holes.map(h => {
          const row = <><Cell styles={styles} text={String(h + 1)} width={48} hole /><Cell styles={styles} text={yardage?.[h] == null ? "—" : String(yardage[h])} width={56} /><Cell styles={styles} text={par[h] == null ? "—" : String(par[h])} width={48} />{columns.map(column => column.score ? <ScoreCell styles={styles} key={column.key} text={column.value(h)} par={par[h]} /> : <Cell styles={styles} key={column.key} text={column.value(h)} width={62} />)}</>;
          return onHole ? <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Review hole ${h + 1}`} onPress={() => onHole(h)} style={styles.row}>{row}</Pressable> : <View key={h} style={styles.row}>{row}</View>;
        })}
      </View>
    </ScrollView>
  </View>;
}

function Cell({ styles, text, width, header = false, hole = false }: { styles: ReturnType<typeof createStyles>; text: string; width: number; header?: boolean; hole?: boolean }) {
  return <View style={[styles.cell, { width }, !header && styles.gridCell, hole && styles.holeCell]}><Text numberOfLines={1} style={[styles.cellText, header && styles.headerText]}>{text}</Text></View>;
}

/** Shapes keep birdies and bogeys distinguishable without relying on color. */
function ScoreCell({ styles, text, par }: { styles: ReturnType<typeof createStyles>; text: string; par: number }) {
  const score = text === "—" ? null : Number(text);
  const difference = score === null || !Number.isFinite(par) ? 0 : score - par;
  return <View style={[styles.cell, styles.scoreColumn]}><View style={[styles.scoreBox, score === null && styles.emptyScore, difference < 0 && styles.birdie, difference > 0 && styles.bogey]}>
    {Math.abs(difference) >= 2 && <View style={[styles.doubleMark, difference < 0 && styles.doubleRound]} />}
    <Text style={[styles.scoreText, difference < 0 && styles.birdieText, difference > 0 && styles.overParText, score === null && styles.emptyText]}>{text}</Text>
  </View></View>;
}

const createStyles = (palette: typeof colors) => StyleSheet.create({
  body: { marginHorizontal: -16 },
  summaries: { backgroundColor: palette.boardTop, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, overflow: "hidden", paddingBottom: 8 },
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  summaryNumbers: { alignItems: "flex-end" },
  summaryScore: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  summaryDetail: { fontFamily: fonts.regular, fontSize: 12, color: colors.tripMuted },
  tableContainer: { flexGrow: 1 },
  table: { flexGrow: 1, backgroundColor: palette.darkBackground, paddingHorizontal: 8, paddingBottom: 8, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center" },
  header: { paddingTop: 5 },
  cell: { height: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  gridCell: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.boardBorderSoft, backgroundColor: palette.boardTop },
  holeCell: { backgroundColor: palette.maroon500 },
  cellText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  headerText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.tripMuted },
  scoreColumn: { width: 62, paddingLeft: 10 },
  scoreBox: { width: 45, height: 45, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  emptyScore: { backgroundColor: colors.tripFill, borderWidth: 1, borderColor: colors.boardBorderSoft },
  birdie: { borderRadius: 23, backgroundColor: colors.gold },
  bogey: { backgroundColor: palette.maroon500, borderWidth: 2, borderColor: colors.gold },
  doubleMark: { position: "absolute", top: 3, bottom: 3, left: 3, right: 3, borderWidth: 1, borderColor: colors.cream },
  doubleRound: { borderRadius: 20, borderColor: colors.sheetInk },
  scoreText: { fontFamily: fonts.bold, fontSize: 18, color: colors.sheetInk },
  birdieText: { color: colors.sheetInk },
  overParText: { color: colors.cream },
  emptyText: { color: colors.tripMuted },
});
