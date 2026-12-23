import React, { useEffect, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { FairwayResult, GreenResult, TripDraft } from "@/lib/platform/pastTripModel";
import type { SheetRound } from "@/lib/platform/pastTripScoreRounds";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

type Update = (change: (d: TripDraft) => void) => void;
type Row = SheetRound["rows"][number];
type Field = "holes" | "putts";

// Every box the same square (owner 2026-12-19).
const NAME_W = 96, BOX = 30, CELL_W = BOX + 4, SUM_W = 40, ROW_H = BOX + 6, STAT_H = BOX + 6;

/**
 * Import a trip → Scores → By Hand (owner 2026-12-19): one round at a time on one continuous scorecard (holes 1–18 in a
 * line, Out after 9, In and Tot at the end), a row per player, names pinned on the left. Tap a box, type the score and
 * the next hole is ready (the card scrolls along); "1" waits for 10, 11, 12; the last hole goes on to the next player.
 * With stats on: Putts, FW and GIR rows under each player.
 */
export function ImportHandEntry({ rounds, draft, update }: { rounds: SheetRound[]; draft: TripDraft; update: Update }) {
  const [pick, setPick] = useState(rounds[0]?.number ?? 1);
  const r = rounds.find((x) => x.number === pick) ?? rounds[0];
  const boxes = useRef(new Map<string, React.ComponentRef<typeof TextInput> | null>());
  const card = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  // The box being typed in glows (owner 2026-12-19); `fresh` = nothing typed in it yet since it was tapped.
  const [focused, setFocused] = useState<string | null>(null);
  const fresh = useRef(false);
  // A par 3 has no fairway box (owner 2026-12-19): clear any fairway left on one (filled in before its par was set,
  // or pasted), so Next never stops on a box you can't see.
  const stale = draft.scores.some((sc) => {
    const pars = rounds.find((x) => x.number === sc.round)?.par ?? [];
    return (sc.fairway ?? []).some((f, h) => f != null && pars[h] === 3);
  });
  useEffect(() => {
    if (!stale) return;
    update((d) => {
      for (const sc of d.scores) {
        const pars = rounds.find((x) => x.number === sc.round)?.par ?? [];
        if (sc.fairway?.some((f, h) => f != null && pars[h] === 3)) sc.fairway = sc.fairway.map((f, h) => pars[h] === 3 ? null : f);
      }
    });
  }, [stale, rounds, update]);
  if (!r) return null;

  const holes = Array.from({ length: r.holes }, (_, h) => h);
  const front = holes.slice(0, Math.min(9, r.holes)), back = r.holes === 18 ? holes.slice(9) : [];
  const score = (key: string) => draft.scores.find((s) => s.round === r.number && s.player === key);
  const holesOf = (row: Row) => row.side ? draft.matches.find((m) => m.id === row.side!.match)?.sideHoles?.[row.side.side] ?? null : score(row.key)?.holes ?? null;
  const statsFor = (row: Row) => r.stats && !row.side;

  const write = (row: Row, hole: number, value: number | null, field: Field) => update((d) => {
    if (row.side) {
      const m = d.matches.find((x) => x.id === row.side!.match);
      if (!m || field !== "holes") return;
      const both = m.sideHoles ?? [Array(18).fill(null), Array(18).fill(null)];
      const line = [...both[row.side.side]]; line[hole] = value; both[row.side.side] = line; m.sideHoles = [both[0], both[1]];
      return;
    }
    let s = d.scores.find((x) => x.round === r.number && x.player === row.key);
    if (!s) { s = { round: r.number, player: row.key, total: null, holes: null }; d.scores.push(s); }
    const list = [...(s[field] ?? Array(18).fill(null))]; list[hole] = value; s[field] = list;
    if (field === "holes") s.total = null;
    // Blank FW / GIR = missed (owner 2026-12-19): a typed score fills that hole's blanks with a miss; tap only the hits.
    if (field === "holes" && value !== null && r.stats) {
      const fw = [...(s.fairway ?? Array(18).fill(null))], gir = [...(s.green ?? Array(18).fill(null))];
      if (r.par[hole] !== 3 && fw[hole] == null) fw[hole] = "right";
      if (gir[hole] == null) gir[hole] = "right";
      s.fairway = fw; s.green = gir;
    }
    if (!(s.holes ?? []).some((x) => x !== null) && !(s.putts ?? []).some((x) => x !== null) && s.total === null) d.scores = d.scores.filter((x) => x !== s);
  });
  /** The next box: the next hole on this line; scores then go on to the next player, putts stop at the last hole. */
  const next = (rowAt: number, hole: number, field: Field) => {
    const key = r.rows[rowAt].key;
    const target = hole + 1 < r.holes ? `${key}:${field}:${hole + 1}` : field === "holes" && rowAt + 1 < r.rows.length ? `${r.rows[rowAt + 1].key}:holes:0` : null;
    if (target) boxes.current.get(target)?.focus(); else Keyboard.dismiss();
  };
  // No blue highlight (owner 2026-12-19): the box isn't selected on tap, so the first key typed replaces what was there.
  const type = (row: Row, rowAt: number, hole: number, text: string, field: Field, before: string) => {
    const digits = text.replace(/\D/g, "");
    // The first key after a tap replaces the old score wherever it landed; after that ("1" waiting) keys add on.
    const added = digits.length > before.length ? (digits.startsWith(before) ? digits.slice(before.length) : digits.slice(0, digits.length - before.length)) : "";
    const v = fresh.current ? added.slice(-1) || (digits.length < before.length ? "" : digits) : digits.slice(-2);
    fresh.current = false;
    if (v === "") { write(row, hole, null, field); return; }
    write(row, hole, Number(v), field);
    // A light tap on the finger for each number entered (owner 2026-12-19).
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (field === "putts" || v !== "1") next(rowAt, hole, field);
  };
  /** FW / GIR: tap for a hit, tap again for a miss (blank counts as a miss). */
  const cycle = (row: Row, field: "fairway" | "green", hole: number) => { Haptics.selectionAsync().catch(() => {}); update((d) => {
    let s = d.scores.find((x) => x.round === r.number && x.player === row.key);
    if (!s) { s = { round: r.number, player: row.key, total: null, holes: null }; d.scores.push(s); }
    const list = [...((s[field] as (FairwayResult | GreenResult | null)[] | null | undefined) ?? Array(18).fill(null))];
    const now = list[hole] ?? null;
    list[hole] = now === "center" ? "right" : "center";
    (s as Record<string, unknown>)[field] = list;
  }); };
  /** Keeps the box being typed in on screen. */
  const reveal = (hole: number) => {
    const x = hole * CELL_W + (hole >= 9 ? SUM_W : 0);
    card.current?.scrollTo({ x: Math.max(0, x - width / 2 + CELL_W), animated: true });
  };

  /** A line of holes: Out after the front nine, In and Tot at the end. */
  const line = (cell: (h: number) => React.ReactNode, sums: [React.ReactNode, React.ReactNode, React.ReactNode], height: number) =>
    <View style={[styles.line, { height }]}>
      {front.map((h) => <View key={h} style={styles.cell}>{cell(h)}</View>)}
      <View style={styles.sumCell}>{back.length ? sums[0] : sums[2]}</View>
      {back.map((h) => <View key={h} style={styles.cell}>{cell(h)}</View>)}
      {back.length > 0 && <><View style={styles.sumCell}>{sums[1]}</View><View style={styles.sumCell}>{sums[2]}</View></>}
    </View>;
  const total = (list: (number | null)[] | null | undefined, from: number[]) => {
    const v = from.map((h) => list?.[h]).filter((x): x is number => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) : null;
  };
  const sums = (list: (number | null)[] | null | undefined, style: object) =>
    [front, back, holes].map((part, k) => <Text key={k} style={style}>{total(list, part) ?? ""}</Text>) as [React.ReactNode, React.ReactNode, React.ReactNode];
  const hits = (list: (FairwayResult | GreenResult | null)[] | null | undefined) => [front, back, holes].map((part, k) => {
    const marked = part.map((h) => list?.[h]).filter((x) => x != null);
    return <Text key={k} style={styles.statSum}>{marked.length ? `${marked.filter((x) => x === "center").length}/${marked.length}` : ""}</Text>;
  }) as [React.ReactNode, React.ReactNode, React.ReactNode];

  // Scores marked to par like a scorecard (owner 2026-12-19): circle birdie, two circles eagle, square bogey, two squares double or worse.
  const input = (row: Row, rowAt: number, h: number, field: Field, value: number | null | undefined) => {
    const key = `${row.key}:${field}:${h}`, text = value == null ? "" : String(value);
    return <View style={styles.boxWrap}>
      {field === "holes" && <ParMark score={value} par={r.par[h]} />}
      <TextInput ref={(el) => { boxes.current.set(key, el); }} value={text}
        onChangeText={(t) => type(row, rowAt, h, t, field, text)} onFocus={() => { fresh.current = true; setFocused(key); reveal(h); }} onBlur={() => setFocused((f) => f === key ? null : f)}
        keyboardType="number-pad" maxLength={3} caretHidden selection={{ start: text.length, end: text.length }} contextMenuHidden selectionColor="transparent"
        accessibilityLabel={`${row.name} ${field === "putts" ? "putts" : "score"} hole ${h + 1}`}
        style={[styles.box, focused === key && styles.focus]} /></View>;
  };
  const tap = (row: Row, h: number, field: "fairway" | "green") => {
    if (field === "fairway" && r.par[h] === 3) return <Text style={styles.na}>–</Text>;
    const v = (score(row.key)?.[field] ?? [])[h] ?? null;
    return <Pressable accessibilityRole="button" accessibilityLabel={`${row.name} ${field} hole ${h + 1}`} onPress={() => cycle(row, field, h)}
      style={[styles.box, styles.tapBox, v === "center" ? styles.hit : v ? styles.miss : null]}>
      <Text style={[styles.tapText, v === "center" ? styles.hitText : v ? styles.missText : null]}>{v === "center" ? "✓" : v ? "✗" : ""}</Text></Pressable>;
  };

  return <View style={styles.wrap}>
    {rounds.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsBar} contentContainerStyle={styles.tabs}>{rounds.map((x) => <Pressable key={x.number} accessibilityRole="tab" accessibilityState={{ selected: x.number === r.number }}
      onPress={() => setPick(x.number)} style={[styles.tab, x.number === r.number && styles.tabOn]}>
      <Text style={[styles.tabText, x.number === r.number && styles.tabTextOn]}>Round {x.number}</Text></Pressable>)}</ScrollView>}
    <Text style={styles.roundTitle} numberOfLines={1}>{r.title}</Text>
    <View style={styles.sheet}>
      {/* Names pinned on the left. */}
      <View style={styles.names}>
        <View style={[styles.nameRow, styles.headRow, { height: 28 }]}><Text style={styles.head}>Hole</Text></View>
        <View style={[styles.nameRow, { height: 24 }]}><Text style={styles.parLabel}>Par</Text></View>
        {r.rows.map((row) => <View key={row.key} style={styles.player}>
          <View style={[styles.nameRow, { height: ROW_H }]}><Text style={styles.name} numberOfLines={2}>{row.name}</Text></View>
          {statsFor(row) && ["Putts", "FW", "GIR"].map((t) => <View key={t} style={[styles.nameRow, { height: STAT_H }]}><Text style={styles.statLabel}>{t}</Text></View>)}
        </View>)}
      </View>
      <ScrollView ref={card} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View>
          <View style={styles.headRow}>{line((h) => <Text style={styles.head}>{h + 1}</Text>, [<Text key="o" style={styles.head}>Out</Text>, <Text key="i" style={styles.head}>In</Text>, <Text key="t" style={styles.head}>Tot</Text>], 28)}</View>
          {line((h) => <Text style={styles.par}>{r.par[h] ?? ""}</Text>, sums(r.par, styles.par), 24)}
          {r.rows.map((row, rowAt) => {
            const list = holesOf(row), st = score(row.key);
            return <View key={row.key} style={styles.player}>
              {line((h) => input(row, rowAt, h, "holes", list?.[h]), sums(list, styles.sum), ROW_H)}
              {statsFor(row) && <>
                {line((h) => input(row, rowAt, h, "putts", st?.putts?.[h]), sums(st?.putts, styles.statSum), STAT_H)}
                {line((h) => tap(row, h, "fairway"), hits(st?.fairway), STAT_H)}
                {line((h) => tap(row, h, "green"), hits(st?.green), STAT_H)}
              </>}
            </View>;
          })}
        </View>
      </ScrollView>
    </View>
  </View>;
}

/** The to-par mark drawn around a score, behind the typed number. */
function ParMark({ score, par }: { score: number | null | undefined; par: number | null | undefined }) {
  if (score == null || par == null || score === par) return null;
  const diff = score - par, round = diff < 0, two = Math.abs(diff) >= 2;
  return <View pointerEvents="none" style={[styles.mark, round && styles.round]}>
    {two && <View style={[styles.markInner, round && styles.round]} />}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  tabsBar: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  tabs: { flexDirection: "row", gap: 18, paddingRight: 12 },
  tab: { paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabOn: { borderBottomColor: colors.goldBright },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: withAlpha(colors.cream, 0.7) },
  tabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  roundTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardGold },
  sheet: { flexDirection: "row", paddingVertical: 10, borderRadius: radius.toast, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom, overflow: "hidden" },
  names: { width: NAME_W, paddingLeft: 10, borderRightWidth: 1, borderRightColor: colors.boardBorderSoft },
  nameRow: { justifyContent: "center", paddingRight: 6 },
  headRow: { borderBottomWidth: 1, borderBottomColor: colors.boardBorderSoft },
  player: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft, paddingVertical: 3 },
  name: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, paddingLeft: 8 },
  head: { fontFamily: fonts.bold, fontSize: 11, color: colors.boardGold, textAlign: "center" },
  parLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk },
  par: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk, textAlign: "center" },
  line: { flexDirection: "row", alignItems: "center" },
  cell: { width: CELL_W, alignItems: "center", justifyContent: "center" },
  sumCell: { width: SUM_W, alignItems: "center", justifyContent: "center" },
  boxWrap: { width: BOX, height: BOX, alignItems: "center", justifyContent: "center" },
  box: { width: BOX, height: BOX, padding: 0, borderRadius: 4, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: withAlpha(colors.white, 0.05),
    textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  mark: { position: "absolute", width: BOX - 6, height: BOX - 6, borderWidth: 1.2, borderColor: colors.cream, borderRadius: 2, alignItems: "center", justifyContent: "center" },
  markInner: { width: BOX - 12, height: BOX - 12, borderWidth: 1.2, borderColor: colors.cream, borderRadius: 1 },
  round: { borderRadius: radius.pill },
  focus: { borderWidth: 2, borderColor: colors.goldBright, backgroundColor: withAlpha(colors.avatarGold, 0.22), shadowColor: colors.goldBright, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  tapBox: { alignItems: "center", justifyContent: "center" },
  tapText: { fontFamily: fonts.bold, fontSize: 14, color: withAlpha(colors.cream, 0.7) },
  hit: { backgroundColor: "#7ED957", borderColor: "#7ED957" },
  miss: { backgroundColor: "#E5484D", borderColor: "#E5484D" },
  hitText: { color: "#173b05" },
  missText: { color: colors.white },
  na: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  sum: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream, fontVariant: ["tabular-nums"] },
  statSum: { fontFamily: fonts.semibold, fontSize: 11, color: colors.boardInk, fontVariant: ["tabular-nums"] },
});
