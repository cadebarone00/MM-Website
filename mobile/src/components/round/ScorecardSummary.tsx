import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { scorecardOverview } from "@/lib/platform/scorecardOverview";
import { toParText } from "@/lib/platform/roundScoring";
import type { TrackedStats } from "@/lib/platform/personalRound";
import type { ShotResult } from "@/lib/platform/playerRounds";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";

export type ScorecardPerson = { key: string; name: string; strokes: (number | null)[] };
const shot = (value: ShotResult | null | undefined) => value === "center" ? "✓" : value === "left" ? "←" : value === "right" ? "→" : value === "up" ? "↑" : value === "down" ? "↓" : "—";

/** Shared vertical in-round card. Yardage and stats are shown only when supplied. */
export function ScorecardSummary({ people, meKey, par, yardage, range, tracked, myStats, onHole }: {
  people: ScorecardPerson[]; meKey: string; par: number[]; yardage?: (number | null)[] | null; range: [number, number];
  tracked?: TrackedStats; myStats?: MyStats; onHole?: (hole: number) => void;
}) {
  const holes = Array.from({ length: range[1] - range[0] }, (_, index) => range[0] + index);
  const columns: { key: string; title: string; value: (hole: number) => string }[] = people.map(person => ({
    key: person.key, title: person.key === meKey ? "You" : person.name.split(/\s+/)[0],
    value: h => person.strokes[h] == null ? "—" : String(person.strokes[h]),
  }));
  if (tracked && myStats) {
    if (tracked.putts) columns.push({ key: "putts", title: "Putts", value: h => myStats.putts[h] == null ? "—" : String(myStats.putts[h]) });
    if (tracked.fairways) columns.push({ key: "fairways", title: "FWY", value: h => par[h] === 3 ? "—" : shot(myStats.fairways[h]) });
    if (tracked.greens) columns.push({ key: "greens", title: "GIR", value: h => shot(myStats.greens[h]) });
    if (tracked.penalties) columns.push({ key: "penalties", title: "Pen", value: h => { const p = myStats.penalties[h]; return p?.fairway && p?.green ? "F/G" : p?.fairway ? "F" : p?.green ? "G" : "—"; } });
  }
  return <View style={styles.body}>
    <View><Text style={styles.title}>Scorecard</Text><Text style={styles.subtitle}>{onHole ? "Tap a hole to review your scores." : "Review your scores."}</Text></View>
    <View style={styles.summaries}>{people.map(person => {
      const { thru, toPar, total, holes: count } = scorecardOverview(person.strokes, par, range);
      return <View key={person.key} style={styles.summary}><Text numberOfLines={1} style={styles.name}>{person.name}{person.key === meKey ? " · You" : ""}</Text>
        <View style={styles.summaryNumbers}><Text style={styles.summaryScore}>{total === null ? "—" : total}</Text><Text style={styles.summaryDetail}>{thru ? `${toParText(toPar!)} · ${thru}/${count} holes` : "No scores yet"}</Text></View></View>;
    })}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}><Cell text="Hole" header width={48} /><Cell text="Yards" header width={56} /><Cell text="Par" header width={42} />{columns.map(column => <Cell key={column.key} text={column.title} header width={62} />)}</View>
        {holes.map(h => {
          const row = <><Cell text={String(h + 1)} width={48} /><Cell text={yardage?.[h] == null ? "—" : String(yardage[h])} width={56} /><Cell text={par[h] == null ? "—" : String(par[h])} width={42} />{columns.map(column => <Cell key={column.key} text={column.value(h)} width={62} />)}</>;
          return onHole ? <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Review hole ${h + 1}`} onPress={() => onHole(h)} style={styles.row}>{row}</Pressable> : <View key={h} style={styles.row}>{row}</View>;
        })}
      </View>
    </ScrollView>
  </View>;
}

function Cell({ text, width, header = false }: { text: string; width: number; header?: boolean }) {
  return <View style={[styles.cell, { width }]}><Text numberOfLines={1} style={[styles.cellText, header && styles.headerText]}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  title: { fontFamily: fonts.bold, fontSize: 25, color: colors.sheetInk },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.sheetMuted, marginTop: 2 },
  summaries: { gap: 8 },
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, borderRadius: radius.control, backgroundColor: colors.sheetGlass, borderWidth: 1, borderColor: colors.sheetLineSoft, padding: 12 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.sheetInk },
  summaryNumbers: { alignItems: "flex-end" },
  summaryScore: { fontFamily: fonts.bold, fontSize: 22, color: colors.sheetInk },
  summaryDetail: { fontFamily: fonts.regular, fontSize: 12, color: colors.sheetMuted },
  table: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.sheetLineSoft },
  header: { backgroundColor: colors.sheetGlass },
  cell: { minHeight: 36, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  cellText: { fontFamily: fonts.regular, fontSize: 13, color: colors.sheetInk },
  headerText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.sheetMuted },
});
