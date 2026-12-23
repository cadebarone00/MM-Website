import { Fragment, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { GameResult } from "@/lib/platform/roundGames";
import { cardNines, cashCell, leaderboardLines, nineTotal } from "@/lib/platform/roundBoard";
import { money } from "@/lib/platform/roundSetupForm";
import { Avatar } from "~/components/Avatar.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

/**
 * The round's leaderboard (website PlayRound Leaderboard, trip look): "Hole 8 · thru 7 · Skins", then POS · PLAYER · TOT,
 * SKINS for Skins, $ when there's money. Tap a name for that player's scorecard (nines, Par, Score marks, $ per hole).
 * Positions, totals and money come from the shared lib/platform/roundBoard.ts.
 * All cards (owner 2026-12-02): a switch that opens every scorecard; remembered on the phone for every round.
 */
const ALL_CARDS_KEY = "balata-board-all-cards";

export function Leaderboard({ rows: playerRows, par, range, result, holeMoney: playerHoleMoney, extraMoney: playerExtra, doubled, photoOf, yardsOf, teamRows, teamOnly = false }: {
  rows: { name: string; strokes: (number | null)[] }[]; par: number[]; range: [number, number]; result: GameResult | null;
  holeMoney: (number | null)[][] | null; extraMoney: number[] | null; doubled: boolean[];
  /** A player's profile photo by their name on the board (guests: none, so the default picture shows). */
  photoOf?: (name: string) => string | null | undefined;
  /** Yards per hole (1–18) for a row by its name (their tee, else the host's); null = no Yards row. */
  yardsOf?: (name: string) => (number | null)[] | null;
  /** Team games (owner 2026-11-30): a row per team. `teamOnly` (team formats) = no individual board; else an Individual | Team switch. */
  teamRows?: { name: string; strokes: (number | null)[] }[] | null; teamOnly?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [allCards, setAllCards] = useState(false);
  /** Cards closed by a tap while All cards is on. */
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => { AsyncStorage.getItem(ALL_CARDS_KEY).then((v) => setAllCards(v === "1")).catch(() => {}); }, []);
  const changeAllCards = (on: boolean) => {
    setAllCards(on); setClosed([]); setOpen(null);
    (on ? AsyncStorage.setItem(ALL_CARDS_KEY, "1") : AsyncStorage.removeItem(ALL_CARDS_KEY)).catch(() => {});
  };
  const isOpen = (name: string) => allCards ? !closed.includes(name) : open === name;
  const tapName = (name: string) => {
    if (allCards) setClosed(closed.includes(name) ? closed.filter((n) => n !== name) : [...closed, name]);
    else setOpen(open === name ? null : name);
  };
  const [tab, setTab] = useState<"team" | "individual">("team");
  const showTeams = Boolean(teamRows) && (teamOnly || tab === "team");
  const rows = showTeams ? teamRows! : playerRows;
  // Per-player $ rows don't fit team rows; the team's $ comes from the game's standings.
  const holeMoney = showTeams ? null : playerHoleMoney;
  const extraMoney = showTeams ? null : playerExtra;
  const board = leaderboardLines({ rows, par, range, result, holeMoney, extraMoney });
  return (
    <View style={styles.board} accessibilityLabel="Leaderboard">
      {teamRows && !teamOnly && (
        <View style={styles.tabs} accessibilityRole="tablist">
          {(["individual", "team"] as const).map((t) => (
            <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => { Haptics.selectionAsync().catch(() => {}); setTab(t); setOpen(null); setClosed([]); }}
              style={[styles.tab, tab === t && styles.tabOn]}>
              <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t === "team" ? "Team" : "Individual"}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.headRow}>
        <Text style={[styles.head, styles.headText]}>{board.head}</Text>
        <View style={styles.allCards}><PillToggle label="All cards" value={allCards} onChange={changeAllCards} tone="dark" small /></View>
      </View>
      <View style={styles.headings}>
        <Text style={[styles.colLabel, styles.pos]}>POS</Text>
        <Text style={[styles.colLabel, styles.player]}>PLAYER</Text>
        <Text style={[styles.colLabel, styles.num]}>TOT</Text>
        {board.skins && <Text style={[styles.colLabel, styles.num]}>SKINS</Text>}
        {board.hasMoney && <Text style={[styles.colLabel, styles.cash]}>$</Text>}
      </View>
      {board.lines.map((line) => (
        <Fragment key={line.name}>
          <View style={styles.row}>
            <View style={styles.rank}><Text style={styles.rankText}>{line.position}</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${line.name} scorecard`} accessibilityState={{ expanded: isOpen(line.name) }}
              onPress={() => { Haptics.selectionAsync().catch(() => {}); tapName(line.name); }} style={styles.player}>
              <View style={styles.who}>
                <Avatar name={line.name} photoUrl={showTeams ? null : photoOf?.(line.name)} size={28} />
                <Text style={styles.name} numberOfLines={1}>{line.name}</Text>
              </View>
            </Pressable>
            <Text style={[styles.number, styles.num, line.tone === "under" && styles.under, line.tone === "even" && styles.even]}>{line.total}</Text>
            {board.skins && <Text style={[styles.number, styles.num]}>{line.gameValue}</Text>}
            {board.hasMoney && <Text style={[styles.number, styles.cash, line.cash > 0 && styles.up, line.cash < 0 && styles.down]}>{line.cash ? money(line.cash) : "$0"}</Text>}
          </View>
          {isOpen(line.name) && <PlayerCard strokes={line.strokes} par={par} yards={yardsOf?.(line.name) ?? null} range={range} pnl={line.pnl} doubled={doubled} />}
        </Fragment>
      ))}
      {board.note ? <Text style={styles.note}>{board.note}</Text> : null}
      {result && (!board.perPlayer || result.title === "Balata Press") && (
        <View style={styles.standings}>
          <Text style={styles.standingsTitle}>{result.title}</Text>
          {result.title === "Balata Press" && result.note ? <Text style={styles.note}>{result.note}</Text> : null}
          {result.standings.map((s, i) => (
            <View key={i} style={styles.standingRow}>
              <Text style={styles.standingLabel}>{s.label}</Text>
              <Text style={styles.standingValue}>{s.value}{s.money !== undefined ? `${s.value ? " · " : ""}${s.money === 0 ? "$0" : money(s.money)}` : ""}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** One player's scorecard (website PlayerCard): front / back nine, Par, Yards (when known), Score with marks, and a $ row when there's money.
 *  Also the read-only card on someone's live round sheet (owner 2026-12-07: the standard scorecard). */
export function PlayerCard({ strokes, par, yards, range, pnl, doubled }: { strokes: (number | null)[]; par: number[]; yards: (number | null)[] | null; range: [number, number]; pnl: (number | null)[] | null; doubled: boolean[] }) {
  return (
    <View style={styles.card}>
      {cardNines(range).map((holes, i) => (
        <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.cardRow}>
              <Text style={[styles.cardHead, styles.faint]}>{i === 0 && range[0] === 0 ? "Out" : "In"}</Text>
              {holes.map((h) => <Text key={h} style={[styles.cell, styles.faint]}>{h + 1}{doubled[h] ? "²" : ""}</Text>)}
              <Text style={[styles.cell, styles.total, styles.faint]}>Tot</Text>
            </View>
            <View style={styles.cardRow}>
              <Text style={[styles.cardHead, styles.faint]}>Par</Text>
              {holes.map((h) => <Text key={h} style={[styles.cell, styles.faint]}>{par[h]}</Text>)}
              <Text style={[styles.cell, styles.total, styles.faint]}>{holes.reduce((t, h) => t + par[h], 0)}</Text>
            </View>
            {yards && holes.some((h) => yards[h] != null) && (
              <View style={styles.cardRow}>
                <Text style={[styles.cardHead, styles.faint]}>Yards</Text>
                {holes.map((h) => <Text key={h} style={[styles.cell, styles.yards, styles.faint]}>{yards[h] ?? ""}</Text>)}
                <Text style={[styles.cell, styles.total, styles.yards, styles.faint]}>{nineTotal(holes, yards) ?? ""}</Text>
              </View>
            )}
            <View style={styles.cardRow}>
              <Text style={styles.cardHead}>Score</Text>
              {holes.map((h) => <View key={h} style={styles.cellBox}>{strokes[h] != null ? <ScoreMark value={strokes[h]!} par={par[h]} /> : null}</View>)}
              <Text style={[styles.cell, styles.total]}>{nineTotal(holes, strokes) ?? ""}</Text>
            </View>
            {pnl && (
              <View style={styles.cardRow}>
                <Text style={styles.cardHead}>$</Text>
                {holes.map((h) => <Text key={h} style={[styles.cell, styles.bold, (pnl[h] ?? 0) > 0 && styles.up, (pnl[h] ?? 0) < 0 && styles.down]}>{cashCell(pnl[h])}</Text>)}
                <Text style={[styles.cell, styles.total, styles.bold]}>{cashCell(nineTotal(holes, pnl))}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      ))}
    </View>
  );
}

/**
 * Owner 2026-12-13, thin lines: birdie = circle, eagle = 2 circles, better than eagle = see-through filled circle with a
 * circle around it; bogey = box, double bogey = 2 boxes, triple or worse = see-through filled box with a box around it; par plain.
 */
export function ScoreMark({ value, par, size = 22, color = colors.white, ringColor = color, fontSize = 12, lift }: { value: number; par: number; size?: number; color?: string; ringColor?: string; fontSize?: number; /** px the number moves up (default ~2px at 15pt); 0 = natural center. */ lift?: number }) {
  const diff = value - par;
  const round = diff < 0;
  // Every number sits in the same fixed square, so a row of numbers is one perfectly straight line; the shapes are drawn
  // separately, each centered on that square, so they never move the number (owner 2026-12-13).
  const gap = Math.round(size * 0.16);
  const box = size + gap * 2 + 2;
  // Where the digits' middle really is: Spectral's line box is 1.059em above the baseline and 0.463em below (so the box's
  // middle is 0.761em down), digits are 0.66em tall (middle 0.33em above the baseline), and the number is lifted 0.13em.
  // So the digits' middle sits lift + (0.761 - 1.059 + 0.33) = lift + 0.032em above the square's middle (0.162em with the
  // default lift; the Scoring − / + box uses its own small lift, so its shapes follow its number, not the default).
  const numberLift = lift ?? fontSize * 0.13;
  const digitLift = numberLift + fontSize * 0.032;
  const ring = (ringSize: number, filled = false) => (
    <View pointerEvents="none" style={[styles.ring, {
      // Centered on the number's digits (owner 2026-12-13: same gap shape-top → digit-top as digit-bottom → shape-bottom).
      width: ringSize, height: ringSize, left: (box - ringSize) / 2, top: box / 2 - digitLift - ringSize / 2,
      borderRadius: round ? ringSize / 2 : 2, borderColor: ringColor,
    }, filled && { backgroundColor: toRgba(ringColor, 0.28) }]} />
  );
  return (
    <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center" }}>
      {diff !== 0 && ring(size, Math.abs(diff) >= 3)}
      {Math.abs(diff) >= 2 && ring(size + gap * 2)}
      <Text style={[styles.markText, { color, fontSize, transform: [{ translateY: -numberLift }] }]}>{value}</Text>
    </View>
  );
}

/** "#rrggbb" (or a named white) → a see-through rgba fill of the same color. */
function toRgba(color: string, alpha: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return `rgba(255,255,255,${alpha})`;
  const n = parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", alignSelf: "center", padding: 3, marginBottom: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.45) },
  tab: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.gold },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.homeCream },
  tabTextOn: { color: colors.page },
  board: { gap: 6 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  headText: { flex: 1 },
  allCards: { width: 124 },
  yards: { fontSize: 11 },
  head: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  headings: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 6 },
  colLabel: { paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.3), fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.boardInk, textAlign: "center" },
  pos: { width: 30 },
  player: { flex: 1, minWidth: 0, textAlign: "left" },
  num: { width: 40, textAlign: "center" },
  cash: { width: 56, textAlign: "right" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  rank: { width: 30, height: 30, borderRadius: radius.chip, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center" },
  rankText: { fontFamily: fonts.bold, fontSize: 13, color: colors.page },
  who: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  number: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  under: { color: colors.scoreUnder },
  even: { color: colors.scoreEven },
  up: { color: "#b9e0b0" },
  down: { color: "#e0a3a3" },
  bold: { fontFamily: fonts.bold },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  standings: { gap: 4, marginTop: 6 },
  standingsTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  standingRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  standingLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  standingValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  card: { gap: 8, paddingVertical: 6 },
  cardRow: { flexDirection: "row", alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.white, 0.12) },
  cardHead: { width: 44, paddingVertical: 6, paddingLeft: 4, fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  faint: { opacity: 0.6 },
  cell: { width: 30, paddingVertical: 6, textAlign: "center", fontFamily: fonts.regular, fontSize: 12, color: colors.white, fontVariant: ["lining-nums", "tabular-nums"] },
  cellBox: { width: 30, height: 30, alignItems: "center", justifyContent: "center" },
  total: { width: 38, fontFamily: fonts.semibold },
  /** Straight-line digits (Spectral's default 3/4/5/7/9 drop below the line) at one width each. */
  markText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, textAlign: "center", includeFontPadding: false, fontVariant: ["lining-nums", "tabular-nums"] },
  /** One thin outline (circle or box), placed exactly centered on the number. */
  ring: { position: "absolute", borderWidth: 0.75 },
});
