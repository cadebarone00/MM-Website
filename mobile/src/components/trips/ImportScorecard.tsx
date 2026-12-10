import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { FairwayResult, GreenResult, TripDraft } from "@/lib/platform/pastTripModel";
import type { SheetRound } from "@/lib/platform/pastTripScoreRounds";
import { colors, fonts, radius } from "~/lib/theme.ts";

type Update = (change: (d: TripDraft) => void) => void;
type Cell = { row: string; kind: "score" | "putts"; hole: number };

const NAME_W = 92, HOLE_W = 32, SUM_W = 40, ROW_H = 32;
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/**
 * Import a trip → Scores (owner 2026-12-09: "scorecards horizontally for every course played with stats under the
 * scorecard for each player"): one card per round that scrolls sideways — Hole and Par on top, a row per player (or
 * shared-ball side), Out / In / Tot. Tap a box and the number pad types it and moves on to the next hole by itself.
 * With stats on: Putts (number pad), FW and GIR (tap: ✓ / ✗ / blank; no FW on par 3s) under each player.
 */
export function ImportScorecard({ round, draft, update }: { round: SheetRound; draft: TripDraft; update: Update }) {
  const [cell, setCell] = useState<Cell | null>(null);
  const holes = Array.from({ length: round.holes }, (_, h) => h);
  const front = holes.slice(0, Math.min(9, round.holes)), back = round.holes === 18 ? holes.slice(9) : [];
  const score = (key: string) => draft.scores.find((s) => s.round === round.number && s.player === key);
  const sideHoles = (row: SheetRound["rows"][number]) => row.side ? draft.matches.find((m) => m.id === row.side!.match)?.sideHoles?.[row.side.side] ?? null : null;
  const holesOf = (row: SheetRound["rows"][number]) => row.side ? sideHoles(row) : score(row.key)?.holes ?? null;
  const sum = (list: (number | null)[] | null | undefined, from: number[]) => { const v = from.map((h) => list?.[h]).filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const parSum = (from: number[]) => sum(round.par, from);

  /** Writes one value into the draft: a score (player or side), putts, fairway or green. */
  const write = (row: SheetRound["rows"][number], field: "holes" | "putts" | "fairway" | "green", hole: number, value: number | string | null) => update((d) => {
    if (row.side) {
      const m = d.matches.find((x) => x.id === row.side!.match);
      if (!m) return;
      const both = m.sideHoles ?? [Array(18).fill(null), Array(18).fill(null)];
      const line = [...both[row.side.side]]; line[hole] = value as number | null; both[row.side.side] = line; m.sideHoles = [both[0], both[1]];
      return;
    }
    let s = d.scores.find((x) => x.round === round.number && x.player === row.key);
    if (!s) { s = { round: round.number, player: row.key, total: null, holes: null }; d.scores.push(s); }
    const list = [...((s[field] as (number | string | null)[] | null | undefined) ?? Array(18).fill(null))]; list[hole] = value;
    (s as Record<string, unknown>)[field] = list;
    if (field === "holes") s.total = null;
    if (s.total === null && !(s.holes ?? []).some((x) => x !== null) && !(s.putts ?? []).some((x) => x !== null)) d.scores = d.scores.filter((x) => x !== s);
  });
  const rowOf = (key: string) => round.rows.find((r) => r.key === key)!;
  /** Number pad: types into the box, then moves to the next hole (then the next player's first hole). */
  const press = (value: number | null) => {
    if (!cell) return;
    write(rowOf(cell.row), cell.kind === "score" ? "holes" : "putts", cell.hole, value);
    if (value === null) return;
    const at = round.rows.findIndex((r) => r.key === cell.row);
    if (cell.hole + 1 < round.holes) setCell({ ...cell, hole: cell.hole + 1 });
    else if (cell.kind === "score" && at + 1 < round.rows.length) setCell({ row: round.rows[at + 1].key, kind: "score", hole: 0 });
    else setCell(null);
  };
  const cycle = (row: SheetRound["rows"][number], field: "fairway" | "green", hole: number) => {
    const now = (score(row.key)?.[field] ?? [])[hole] ?? null;
    write(row, field, hole, now === null ? "center" : now === "center" ? "right" : null);
  };

  const box = (text: string | number | null, on: boolean, onPress?: () => void, label?: string, dim = false) => <Pressable key={label} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={label}
    style={[styles.cell, on && styles.cellOn]}><Text style={[styles.cellText, dim && styles.dim]}>{text ?? ""}</Text></Pressable>;
  const sums = (list: (number | null)[] | null | undefined, extra?: React.ReactNode) => <>
    <View style={styles.sum}><Text style={styles.sumText}>{sum(list, front) ?? ""}</Text></View>
    {back.length > 0 && <View style={styles.sum}><Text style={styles.sumText}>{sum(list, back) ?? ""}</Text></View>}
    {extra ?? <View style={styles.sum}><Text style={styles.sumText}>{sum(list, holes) ?? ""}</Text></View>}
  </>;
  const holeCells = (render: (h: number) => React.ReactNode) => <>{front.map(render)}{back.length > 0 && <View style={styles.split} />}{back.map(render)}</>;

  return <View style={styles.card}>
    <Text style={styles.title} numberOfLines={1}>{round.title}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View>
        <View style={[styles.row, styles.head]}><Text style={[styles.name, styles.headText]}>Hole</Text>{holeCells((h) => <View key={h} style={styles.cell}><Text style={styles.headText}>{h + 1}</Text></View>)}
          <View style={styles.sum}><Text style={styles.headText}>{back.length ? "Out" : "Tot"}</Text></View>{back.length > 0 && <><View style={styles.sum}><Text style={styles.headText}>In</Text></View><View style={styles.sum}><Text style={styles.headText}>Tot</Text></View></>}</View>
        <View style={styles.row}><Text style={[styles.name, styles.parText]}>Par</Text>{holeCells((h) => <View key={h} style={styles.cell}><Text style={styles.parText}>{round.par[h] ?? ""}</Text></View>)}
          <View style={styles.sum}><Text style={styles.parText}>{parSum(front) ?? ""}</Text></View>{back.length > 0 && <><View style={styles.sum}><Text style={styles.parText}>{parSum(back) ?? ""}</Text></View><View style={styles.sum}><Text style={styles.parText}>{parSum(holes) ?? ""}</Text></View></>}</View>
        {round.rows.map((row) => {
          const list = holesOf(row), s = row.side ? undefined : score(row.key);
          const typedOnly = !row.side && !(list ?? []).some((x) => x != null);
          return <View key={row.key} style={styles.player}>
            <View style={styles.row}>
              <Text style={styles.name} numberOfLines={2}>{row.name}</Text>
              {holeCells((h) => box(list?.[h] ?? null, cell?.row === row.key && cell.kind === "score" && cell.hole === h, () => setCell({ row: row.key, kind: "score", hole: h }), `${row.name} hole ${h + 1}`))}
              {/* Only the total known: type it in Tot (owner 2026-12-09). */}
              {sums(list, typedOnly ? <TextInput value={s?.total == null ? "" : String(s.total)} keyboardType="number-pad" maxLength={3} style={[styles.sum, styles.totalInput]} accessibilityLabel={`${row.name} total`}
                onChangeText={(v) => update((d) => { let x = d.scores.find((y) => y.round === round.number && y.player === row.key); if (!x) { x = { round: round.number, player: row.key, total: null, holes: null }; d.scores.push(x); } x.total = v.trim() === "" ? null : Number(v); if (x.total === null && !(x.putts ?? []).some((y) => y !== null)) d.scores = d.scores.filter((y) => y !== x); })} /> : undefined)}
            </View>
            {round.stats && !row.side && <>
              <View style={styles.row}><Text style={[styles.name, styles.statName]}>Putts</Text>{holeCells((h) => box(s?.putts?.[h] ?? null, cell?.row === row.key && cell.kind === "putts" && cell.hole === h, () => setCell({ row: row.key, kind: "putts", hole: h }), `${row.name} putts hole ${h + 1}`, true))}{sums(s?.putts)}</View>
              <View style={styles.row}><Text style={[styles.name, styles.statName]}>FW</Text>{holeCells((h) => round.par[h] === 3 ? box("–", false, undefined, `${row.name} fairway hole ${h + 1}`, true)
                : box(mark(s?.fairway?.[h]), false, () => cycle(row, "fairway", h), `${row.name} fairway hole ${h + 1}`, true))}</View>
              <View style={styles.row}><Text style={[styles.name, styles.statName]}>GIR</Text>{holeCells((h) => box(mark(s?.green?.[h]), false, () => cycle(row, "green", h), `${row.name} green hole ${h + 1}`, true))}</View>
            </>}
          </View>;
        })}
      </View>
    </ScrollView>
    {cell && <View style={styles.pad}>
      <Text style={styles.padTitle}>{rowOf(cell.row).name} · {cell.kind === "putts" ? "Putts" : "Score"} · Hole {cell.hole + 1}</Text>
      <View style={styles.keys}>
        {(cell.kind === "putts" ? [0, 1, 2, 3, 4, 5] : KEYS).map((k) => <Pressable key={k} accessibilityRole="button" onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && styles.keyDown]}><Text style={styles.keyText}>{k}</Text></Pressable>)}
        <Pressable accessibilityRole="button" onPress={() => press(null)} style={({ pressed }) => [styles.key, pressed && styles.keyDown]}><Text style={styles.keyText}>⌫</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setCell(null)} style={({ pressed }) => [styles.key, styles.done, pressed && styles.keyDown]}><Text style={[styles.keyText, styles.doneText]}>Done</Text></Pressable>
      </View>
    </View>}
  </View>;
}

const mark = (v: FairwayResult | GreenResult | null | undefined) => v === "center" ? "✓" : v ? "✗" : "";

const styles = StyleSheet.create({
  card: { gap: 8, padding: 12, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  row: { flexDirection: "row", alignItems: "center", height: ROW_H },
  head: { borderBottomWidth: 1, borderBottomColor: colors.boardBorderSoft },
  player: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft, paddingVertical: 2 },
  name: { width: NAME_W, paddingRight: 6, fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  headText: { fontFamily: fonts.bold, fontSize: 11, color: colors.boardGold, textAlign: "center" },
  parText: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, textAlign: "center" },
  statName: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, paddingLeft: 8 },
  cell: { width: HOLE_W, height: ROW_H - 4, alignItems: "center", justifyContent: "center", borderRadius: 6 },
  cellOn: { backgroundColor: "rgba(220,196,149,0.3)", borderWidth: 1, borderColor: colors.goldBright },
  cellText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  dim: { fontSize: 12, color: colors.boardInk },
  split: { width: 1, height: ROW_H - 8, backgroundColor: colors.boardBorderSoft, marginHorizontal: 2 },
  sum: { width: SUM_W, height: ROW_H - 4, alignItems: "center", justifyContent: "center" },
  sumText: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream, fontVariant: ["tabular-nums"] },
  totalInput: { borderWidth: 1, borderColor: colors.boardBorderSoft, borderRadius: 6, color: colors.cream, textAlign: "center", fontFamily: fonts.bold, fontSize: 13, padding: 0 },
  pad: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.boardBorderSoft },
  padTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardGold },
  keys: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  key: { width: "18%", height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)" },
  keyDown: { backgroundColor: "rgba(255,255,255,0.2)" },
  keyText: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  done: { backgroundColor: colors.goldBright },
  doneText: { color: colors.maroon900 },
});
