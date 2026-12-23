import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { FairwayResult, GreenResult, TripDraft } from "@/lib/platform/pastTripModel";
import type { SheetRound } from "@/lib/platform/pastTripScoreRounds";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

type Update = (change: (d: TripDraft) => void) => void;
type Row = SheetRound["rows"][number];
type Cell = { round: number; row: string; kind: "score" | "putts"; hole: number };

const NAME_W = 92, HOLE_W = 32, SUM_W = 40, ROW_H = 32, TEAM_ROW_H = 46, TITLE_H = 28, ROUND_GAP = 14;
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/**
 * Import a trip → Scores (owner 2026-12-12: "round 1 to the left of round 2… the only reason to go down rows is for
 * stats and new names"): one wide sheet, edge to edge. Every round sits side by side in one line (its title, Hole and
 * Par on top, then Out / In / Tot), and each player (or shared-ball side) is one row across all of them, with Putts / FW
 * / GIR rows under the player when stats are on. The names stay pinned on the left while the rounds scroll sideways. Tap
 * a box and the number pad types it and moves on to the next hole by itself.
 */
export function ImportScoreGrid({ rounds, draft, update }: { rounds: SheetRound[]; draft: TripDraft; update: Update }) {
  // Two parts (owner 2026-12-12): rounds where everyone plays their own ball, then one-ball team rounds (Alt Shot…),
  // whose rows are pairs — taller, each partner's name on its own line.
  const team = rounds.filter((r) => r.rows.some((x) => x.side)), solo = rounds.filter((r) => !r.rows.some((x) => x.side));
  return <>
    {solo.length > 0 && <><Text style={styles.part}>Individual Scores</Text><Grid rounds={solo} draft={draft} update={update} /></>}
    {team.length > 0 && <><Text style={styles.part}>Team Rounds</Text><Grid rounds={team} draft={draft} update={update} tall /></>}
  </>;
}

function Grid({ rounds, draft, update, tall = false }: { rounds: SheetRound[]; draft: TripDraft; update: Update; tall?: boolean }) {
  const [cell, setCell] = useState<Cell | null>(null);
  // Team rows: taller, room for two names stacked.
  const rowH = tall ? TEAM_ROW_H : ROW_H;
  // Every row in the order it first appears; a round without that row leaves its boxes empty.
  const rows: Row[] = [];
  for (const r of rounds) for (const row of r.rows) if (!rows.some((x) => x.key === row.key)) rows.push(row);
  const statsFor = (row: Row) => !row.side && rounds.some((r) => r.stats && r.rows.some((x) => x.key === row.key));
  const roundOf = (n: number) => rounds.find((r) => r.number === n)!;

  const score = (round: number, key: string) => draft.scores.find((s) => s.round === round && s.player === key);
  const holesOf = (round: number, row: Row) => row.side ? draft.matches.find((m) => m.id === row.side!.match)?.sideHoles?.[row.side.side] ?? null : score(round, row.key)?.holes ?? null;
  const sum = (list: (number | null)[] | null | undefined, from: number[]) => { const v = from.map((h) => list?.[h]).filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };

  /** Writes one value into the draft: a score (player or side), putts, fairway or green. */
  const write = (round: number, row: Row, field: "holes" | "putts" | "fairway" | "green", hole: number, value: number | string | null) => update((d) => {
    if (row.side) {
      const m = d.matches.find((x) => x.id === row.side!.match);
      if (!m) return;
      const both = m.sideHoles ?? [Array(18).fill(null), Array(18).fill(null)];
      const line = [...both[row.side.side]]; line[hole] = value as number | null; both[row.side.side] = line; m.sideHoles = [both[0], both[1]];
      return;
    }
    let s = d.scores.find((x) => x.round === round && x.player === row.key);
    if (!s) { s = { round, player: row.key, total: null, holes: null }; d.scores.push(s); }
    const list = [...((s[field] as (number | string | null)[] | null | undefined) ?? Array(18).fill(null))]; list[hole] = value;
    (s as Record<string, unknown>)[field] = list;
    if (field === "holes") s.total = null;
    if (s.total === null && !(s.holes ?? []).some((x) => x !== null) && !(s.putts ?? []).some((x) => x !== null)) d.scores = d.scores.filter((x) => x !== s);
  });
  /** Number pad: types into the box, then the next hole (then that round's next row). */
  const press = (value: number | null) => {
    if (!cell) return;
    const r = roundOf(cell.round), row = r.rows.find((x) => x.key === cell.row)!;
    write(cell.round, row, cell.kind === "score" ? "holes" : "putts", cell.hole, value);
    if (value === null) return;
    const at = r.rows.findIndex((x) => x.key === cell.row);
    if (cell.hole + 1 < r.holes) setCell({ ...cell, hole: cell.hole + 1 });
    else if (cell.kind === "score" && at + 1 < r.rows.length) setCell({ ...cell, row: r.rows[at + 1].key, hole: 0 });
    else setCell(null);
  };
  const cycle = (round: number, row: Row, field: "fairway" | "green", hole: number) => {
    const now = (score(round, row.key)?.[field] ?? [])[hole] ?? null;
    write(round, row, field, hole, now === null ? "center" : now === "center" ? "right" : null);
  };

  const box = (text: string | number | null, on: boolean, onPress?: () => void, label?: string, dim = false) => <Pressable key={label} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={label}
    style={[styles.cell, on && styles.cellOn]}><Text style={[styles.cellText, dim && styles.dim]}>{text ?? ""}</Text></Pressable>;
  /** One round's block of boxes on one line: its holes (front, a thin split, back) then Out / In / Tot. */
  const line = (r: SheetRound, render: (h: number) => ReactNode, sums: ReactNode, height = ROW_H) => {
    const holes = Array.from({ length: r.holes }, (_, h) => h);
    const front = holes.slice(0, Math.min(9, r.holes)), back = r.holes === 18 ? holes.slice(9) : [];
    return <View style={[styles.row, { height }]}>{front.map(render)}{back.length > 0 && <View style={styles.split} />}{back.map(render)}{sums}</View>;
  };
  const sumCells = (r: SheetRound, list: (number | null)[] | null | undefined, total?: ReactNode) => {
    const holes = Array.from({ length: r.holes }, (_, h) => h), front = holes.slice(0, Math.min(9, r.holes)), back = r.holes === 18 ? holes.slice(9) : [];
    return <>
      <View style={styles.sum}><Text style={styles.sumText}>{sum(list, front) ?? ""}</Text></View>
      {back.length > 0 && <View style={styles.sum}><Text style={styles.sumText}>{sum(list, back) ?? ""}</Text></View>}
      {total ?? <View style={styles.sum}><Text style={styles.sumText}>{sum(list, holes) ?? ""}</Text></View>}
    </>;
  };
  const blank = (r: SheetRound, height = ROW_H) => line(r, (h) => <View key={h} style={styles.cell} />, sumCells(r, null, <View style={styles.sum} />), height);

  return <View style={styles.sheet}>
    <View style={styles.grid}>
      {/* The names, pinned on the left. */}
      <View style={styles.names}>
        <View style={{ height: TITLE_H }} />
        <View style={[styles.row, styles.head]}><Text style={[styles.name, styles.headText, styles.left]}>Hole</Text></View>
        <View style={styles.row}><Text style={[styles.name, styles.parText, styles.left]}>Par</Text></View>
        {rows.map((row) => <View key={row.key} style={styles.player}>
          <View style={[styles.row, { height: rowH }]}>{tall
            // Partners stacked, one name a line, never cut short.
            ? <View style={styles.nameStack}>{row.name.split(" & ").map((n, i) => <Text key={i} style={styles.name} numberOfLines={1}>{shortName(n)}</Text>)}</View>
            : <Text style={styles.name} numberOfLines={2}>{row.name}</Text>}</View>
          {statsFor(row) && <>{["Putts", "FW", "GIR"].map((t) => <View key={t} style={styles.row}><Text style={[styles.name, styles.statName]}>{t}</Text></View>)}</>}
        </View>)}
      </View>
      {/* Every round side by side, scrolled sideways together. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {rounds.map((r) => {
          const holes = Array.from({ length: r.holes }, (_, h) => h), front = holes.slice(0, Math.min(9, r.holes)), back = r.holes === 18 ? holes.slice(9) : [];
          return <View key={r.number} style={styles.round}>
            <Text style={styles.roundTitle} numberOfLines={1}>{r.title}</Text>
            <View style={styles.head}>{line(r, (h) => <View key={h} style={styles.cell}><Text style={styles.headText}>{h + 1}</Text></View>,
              <><View style={styles.sum}><Text style={styles.headText}>{back.length ? "Out" : "Tot"}</Text></View>{back.length > 0 && <><View style={styles.sum}><Text style={styles.headText}>In</Text></View><View style={styles.sum}><Text style={styles.headText}>Tot</Text></View></>}</>)}</View>
            {line(r, (h) => <View key={h} style={styles.cell}><Text style={styles.parText}>{r.par[h] ?? ""}</Text></View>,
              <><View style={styles.sum}><Text style={styles.parText}>{sum(r.par, front) ?? ""}</Text></View>{back.length > 0 && <><View style={styles.sum}><Text style={styles.parText}>{sum(r.par, back) ?? ""}</Text></View><View style={styles.sum}><Text style={styles.parText}>{sum(r.par, holes) ?? ""}</Text></View></>}</>)}
            {rows.map((row) => {
              const here = r.rows.some((x) => x.key === row.key);
              const list = here ? holesOf(r.number, row) : null, s = here && !row.side ? score(r.number, row.key) : undefined;
              const typedOnly = here && !row.side && !(list ?? []).some((x) => x != null);
              const on = (kind: Cell["kind"], h: number) => cell?.round === r.number && cell.row === row.key && cell.kind === kind && cell.hole === h;
              return <View key={row.key} style={styles.player}>
                {here ? line(r, (h) => box(list?.[h] ?? null, on("score", h), () => setCell({ round: r.number, row: row.key, kind: "score", hole: h }), `${row.name} round ${r.number} hole ${h + 1}`),
                  // Only the total known: type it in Tot (owner 2026-12-09).
                  sumCells(r, list, typedOnly ? <TextInput value={s?.total == null ? "" : String(s.total)} keyboardType="number-pad" maxLength={3} style={[styles.sum, styles.totalInput]} accessibilityLabel={`${row.name} round ${r.number} total`}
                    onChangeText={(v) => update((d) => { let x = d.scores.find((y) => y.round === r.number && y.player === row.key); if (!x) { x = { round: r.number, player: row.key, total: null, holes: null }; d.scores.push(x); } x.total = v.trim() === "" ? null : Number(v); if (x.total === null && !(x.holes ?? []).some((y) => y !== null)) d.scores = d.scores.filter((y) => y !== x); })} /> : undefined), rowH)
                  : blank(r, rowH)}
                {statsFor(row) && (here && r.stats ? <>
                  {line(r, (h) => box(s?.putts?.[h] ?? null, on("putts", h), () => setCell({ round: r.number, row: row.key, kind: "putts", hole: h }), `${row.name} round ${r.number} putts hole ${h + 1}`), sumCells(r, s?.putts))}
                  {line(r, (h) => r.par[h] === 3 ? box("–", false, undefined, `${row.name} round ${r.number} fairway hole ${h + 1}`, true)
                    : box(mark(s?.fairway?.[h]), false, () => cycle(r.number, row, "fairway", h), `${row.name} round ${r.number} fairway hole ${h + 1}`, true), sumCells(r, null, <View style={styles.sum} />))}
                  {line(r, (h) => box(mark(s?.green?.[h]), false, () => cycle(r.number, row, "green", h), `${row.name} round ${r.number} green hole ${h + 1}`, true), sumCells(r, null, <View style={styles.sum} />))}
                </> : <>{blank(r)}{blank(r)}{blank(r)}</>)}
              </View>;
            })}
          </View>;
        })}
      </ScrollView>
    </View>
    {cell && (() => {
      const row = roundOf(cell.round).rows.find((x) => x.key === cell.row);
      return <View style={styles.pad}>
        <Text style={styles.padTitle}>{row?.name} · Round {cell.round} · {cell.kind === "putts" ? "Putts" : "Score"} · Hole {cell.hole + 1}</Text>
        <View style={styles.keys}>
          {(cell.kind === "putts" ? [0, 1, 2, 3, 4, 5] : KEYS).map((k) => <Pressable key={k} accessibilityRole="button" onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && styles.keyDown]}><Text style={styles.keyText}>{k}</Text></Pressable>)}
          <Pressable accessibilityRole="button" onPress={() => press(null)} style={({ pressed }) => [styles.key, pressed && styles.keyDown]}><Text style={styles.keyText}>⌫</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setCell(null)} style={({ pressed }) => [styles.key, styles.done, pressed && styles.keyDown]}><Text style={[styles.keyText, styles.doneText]}>Done</Text></Pressable>
        </View>
      </View>;
    })()}
  </View>;
}

/** Team Rounds (owner 2026-12-14): "Cam Latto" → "C. Latto", so a pair takes less room; one-word names stay as they are. */
const shortName = (name: string) => { const parts = name.trim().split(/\s+/); return parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(" ")}` : name.trim(); };

const mark = (v: FairwayResult | GreenResult | null | undefined) => v === "center" ? "✓" : v ? "✗" : "";

const styles = StyleSheet.create({
  // Edge to edge (owner 2026-12-12): past the page's side margins.
  sheet: { gap: 8, paddingVertical: 12, marginHorizontal: -gutter, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  grid: { flexDirection: "row" },
  names: { width: NAME_W + 12, paddingLeft: 12, borderRightWidth: 1, borderRightColor: colors.boardBorderSoft },
  round: { marginLeft: ROUND_GAP, paddingRight: 4 },
  roundTitle: { height: TITLE_H, fontFamily: fonts.bold, fontSize: 13, color: colors.cream, paddingTop: 4 },
  row: { flexDirection: "row", alignItems: "center", height: ROW_H },
  head: { borderBottomWidth: 1, borderBottomColor: colors.boardBorderSoft },
  player: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft, paddingVertical: 2 },
  name: { width: NAME_W, paddingRight: 6, fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  nameStack: { gap: 1 },
  part: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream, marginTop: 6 },
  left: { textAlign: "left" },
  headText: { fontFamily: fonts.bold, fontSize: 11, color: colors.boardGold, textAlign: "center" },
  parText: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, textAlign: "center" },
  statName: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, paddingLeft: 8 },
  cell: { width: HOLE_W, height: ROW_H - 4, alignItems: "center", justifyContent: "center", borderRadius: 6 },
  cellOn: { backgroundColor: withAlpha(colors.avatarGold, 0.3), borderWidth: 1, borderColor: colors.goldBright },
  cellText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, fontVariant: ["tabular-nums"] },
  dim: { fontSize: 12, color: colors.boardInk },
  split: { width: 1, height: ROW_H - 8, backgroundColor: colors.boardBorderSoft, marginHorizontal: 2 },
  sum: { width: SUM_W, height: ROW_H - 4, alignItems: "center", justifyContent: "center" },
  sumText: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream, fontVariant: ["tabular-nums"] },
  totalInput: { borderWidth: 1, borderColor: colors.boardBorderSoft, borderRadius: 6, color: colors.cream, textAlign: "center", fontFamily: fonts.bold, fontSize: 13, padding: 0 },
  pad: { gap: 8, paddingTop: 8, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: colors.boardBorderSoft },
  padTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardGold },
  keys: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  key: { width: "18%", height: 44, borderRadius: radius.close, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.white, 0.08) },
  keyDown: { backgroundColor: withAlpha(colors.white, 0.2) },
  keyText: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  done: { backgroundColor: colors.goldBright },
  doneText: { color: colors.page },
});
