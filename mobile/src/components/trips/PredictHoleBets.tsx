import { useContext, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { GlassGlowBox } from "~/components/GlassGlowBox.tsx";
import { accentFor } from "~/lib/paperAccent.ts";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";
import type { HoleBet, Market } from "@/lib/platform/predictBets";
import { holeScoreKey, holeShotKey, type Pool } from "@/lib/platform/predictPools";
import { canBuy } from "@/lib/platform/predictMarket";
import { holesByPlayer, holesFor, nextByHole, nextHoles, type HoleTab, type NextHole } from "~/lib/predictNextHole.ts";
import { PredictBetSheet, type SheetExtra, type SheetPeriod } from "./PredictBetSheet.tsx";
import { TripPlayerLive } from "./TripPlayerCard.tsx";
import { useRoundYards } from "./TripScoringSheet.tsx";
import type { PredictStyles } from "./TripPredict.tsx";

export type HolesMarket = Extract<Market, { kind: "holes" }>;
const TABS: HoleTab[] = ["Fairway", "Green", "Score"];

/**
 * Props → Hole Bets (owner 2026-12-29 / 30, project_specs.md "Predict: two new bets"), drawn with the other boxes' own
 * styles (`styles`): the name, when it starts, the next hole and its yards, then the top 3 players with a bar and one price,
 * the "Yes" (hits the fairway / hits the green / under their score line); the bet screen has the No. Three separate bets:
 * Fairway (hole 1 and 3 random par 4s / 5s), Green (the par 3s), Score (all of them). Each player is listed on their own
 * next open hole; a different hole than the one at the top gets its own line. Tapping the box opens the same chart page as
 * every other bet: the bets as its switch, the player's next hole on the chart, and a row per hole that opens.
 */
export function PredictHoleBets({ market, pools, onPick, locked, fmt, whenText, place, player, volume, styles, tripId, sample, money, when, onSheet }: {
  market: HolesMarket; pools: Map<string, Pool>; onPick: (pool: Pool, outcome: number) => void;
  locked: (pool: Pool, outcome: number) => boolean; fmt: (p: number) => string; whenText?: string; place: number;
  /** A player's name opens their scores and stats, like the other boxes. */ player?: { tappable: (name: string) => boolean; onPress?: (name: string) => void };
  volume?: Record<string, number[]>; styles: PredictStyles;
  /** For its chart page. */ tripId: string; sample: boolean; money: "price" | "multiple"; when?: string; /** The page opened or closed. */ onSheet: (open: boolean) => void;
}) {
  const [tabPick, setTab] = useState<HoleTab>("Fairway");
  const [page, setPage] = useState<{ player: string | null } | null>(null); // the chart page, and whose row was tapped
  const [expanded, setExpanded] = useState(false);
  const tapped = useRef<string | null>(null); // the row under the finger (cleared at each new touch on the box)
  const tapStart = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const trip = useContext(TripPlayerLive), round = market.round + 1;
  const yards = useRoundYards(trip?.courseRefOf?.(round) ?? null, trip?.teeOf?.(round)?.tee ?? null);
  if (!market.holes.some((x) => !x.held)) return null;
  const live = market.holes.filter((x) => !x.held).sort((a, b) => a.hole - b.hole), tabs = TABS.filter((t) => holesFor(live, t).length > 0);
  const tab = tabs.includes(tabPick) ? tabPick : tabs[0], score = tab === "Score", holes = holesFor(live, tab);

  /** A row's bet: its pool (a score: the opening line) and which side is the card's Yes. */
  const poolIn = (t: HoleTab, { hole: x, row: r }: NextHole) => pools.get(t === "Score" ? holeScoreKey(market.round, x.hole, r.id, r.line) : holeShotKey(market.round, x.hole, t === "Green" ? "gr" : "fw", r.id));
  const yes = score ? 1 : 0;
  const holeText = (x: HoleBet) => { const y = yards?.[x.hole - 1]; return `Hole ${x.hole}${y ? ` · ${y} yds` : ""}`; };

  const rowOf = (x: NextHole) => {
    const pool = poolIn(tab, x), r = x.row;
    if (!pool) return null;
    const chance = pool.chances[yes], won = !!pool.done && chance > 1 - 1e-9, back = !!pool.done && chance > 1e-9 && !won;
    const shut = !!pool.locked || locked(pool, yes), off = !!pool.done || shut || !canBuy(chance);
    const text = won ? "Won" : back ? "Back" : pool.done || !canBuy(chance) ? "–" : shut ? "🔒" : fmt(chance);
    const line = r.line, tap = player?.onPress && player.tappable(r.name) ? player.onPress : undefined;
    const what = tab === "Score" ? `under ${line}` : `hits the ${tab.toLowerCase()}`;
    return <View key={`${r.id}:${x.hole.hole}`} style={[styles.winnerTeam, !!pool.done && !won && styles.winnerDim]} onStartShouldSetResponderCapture={() => { tapped.current = r.id; return false; }}>
      <View style={styles.winnerNameWrap}>
        <Text style={styles.winnerName} numberOfLines={1} suppressHighlighting={false}
          {...(tap ? { onPress: () => tap(r.name), accessibilityRole: "button" as const, accessibilityLabel: `${r.name}: scores and stats` } : {})}>
          {r.name}{score ? <Text style={own.muted}>  Under {line}</Text> : null}
        </Text>
        <View style={styles.winnerTrack}><View style={[styles.winnerFill, { width: `${Math.round(Math.max(0, Math.min(1, chance)) * 100)}%`, backgroundColor: colors.avatarGold }]} /></View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${r.name} ${what} on hole ${x.hole.hole}, ${won ? "won" : back ? "coins back" : off ? "locked" : text}`} disabled={off} hitSlop={6}
        onPress={() => onPick(pool, yes)} style={({ pressed }) => [styles.winnerPill, won && styles.winnerWon, pressed && { opacity: 0.6 }]}>
        <Text style={styles.winnerPrice}>{text}</Text>
      </Pressable>
    </View>;
  };

  const switcher = <View style={styles.underTabs} accessibilityRole="tablist" accessibilityLabel="Hole Bets: which bet">
    {tabs.map((name) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => { setTab(name); setExpanded(false); }} style={styles.underTab}>
      <Text style={[styles.tabText, tab === name && styles.tabTextOn]}>{name}</Text>
      <View style={[styles.tabLine, tab === name && styles.tabLineOn]} />
    </Pressable>)}
  </View>;

  // What the prices are for, small, right above them (owner 2026-12-30).
  const priceHead = <Text style={[styles.colHead, own.priceHead]}>{score ? "Under" : "Hit"}</Text>;

  // The hole most players are on next goes at the top; best chance first, like the other boxes.
  const groups = nextByHole(nextHoles(holes), (x) => poolIn(tab, x)?.chances[yes] ?? -1);
  const rows = groups.flatMap((g) => g.players.map((x) => ({ x, hole: g.hole }))), seen = expanded ? rows : rows.slice(0, 3);
  const body: ReactNode[] = seen.map(({ x, hole }, i) => <View key={x.row.id}>
    {hole !== (i ? seen[i - 1].hole : groups[0].hole) && <Text style={[own.hole, own.nextHole]}>{holeText(hole)}</Text>}
    {rowOf(x)}
  </View>);
  const coinsBet = Object.entries(volume ?? {}).reduce((sum, [key, v]) => (key.startsWith(`holeBets:${market.round}:`) ? sum + v.reduce((a, b) => a + b, 0) : sum), 0);
  const openPage = (id: string | null) => { setPage({ player: id }); onSheet(true); };
  const closePage = () => { setPage(null); onSheet(false); };
  /** One bet's chart page: each player's next hole (their last one when none is open) for the chart, then a row per hole. */
  const pageOf = (t: HoleTab): SheetPeriod & { after: SheetExtra[] } => {
    const list = holesFor(live, t), next = nextHoles(list);
    return { scope: "round", n: market.round, tag: null, title: "Hole Bets", category: `Round ${round} Props`, when,
      items: holesByPlayer(list).flatMap((p) => { const pool = poolIn(t, next.find((x) => x.row.id === p.id) ?? p.holes[p.holes.length - 1]); return pool ? [{ label: p.name, pool }] : []; }),
      after: list.map((x): SheetExtra => t === "Score"
        ? { kind: "total", info: { title: holeText(x), noun: "strokes", rows: x.rows.map((r) => ({ name: r.name, start: r.line, lines: r.lines.map((l) => ({ line: l.line, key: holeScoreKey(market.round, x.hole, r.id, l.line) })).filter((l) => pools.has(l.key)) })).filter((r) => r.lines.length > 0) } }
        : { kind: "yesNo", title: holeText(x), rows: x.rows.map((r) => ({ name: r.name, key: holeShotKey(market.round, x.hole, t === "Green" ? "gr" : "fw", r.id) })) }) };
  };
  const shown = page ? pageOf(tab) : null, tappedNext = page?.player ? nextHoles(holes).find((x) => x.row.id === page.player) : undefined;
  return <>
    <GlassGlowBox accent={accentFor(place)} style={styles.winnerCard}>
      {/* The same touch rules as the other boxes: the buttons inside answer first, a scroll or a swipe doesn't open it. */}
      <View style={styles.winnerInner} accessible={false} onStartShouldSetResponderCapture={() => { tapped.current = null; return false; }} onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => true}
        onResponderGrant={(e) => { tapStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: false }; }}
        onResponderMove={(e) => { const t = tapStart.current; if (t && Math.hypot(e.nativeEvent.pageX - t.x, e.nativeEvent.pageY - t.y) > 8) t.moved = true; }}
        onResponderRelease={() => { const moved = tapStart.current?.moved; tapStart.current = null; if (!moved) openPage(tapped.current); }}
        onResponderTerminate={() => { tapStart.current = null; }}>
        <View style={styles.winnerHead} accessible accessibilityRole="button" accessibilityLabel={`Hole Bets${groups[0] ? `, ${holeText(groups[0].hole)}` : ""}: open chart`} onAccessibilityTap={() => openPage(null)}>
          <Text style={styles.winnerTitle}>Hole Bets</Text>
          {!!whenText && <Text style={styles.winnerStarts}>Starts</Text>}
          {!!whenText && <Text style={styles.winnerWhen} numberOfLines={1} adjustsFontSizeToFit>{whenText}</Text>}
          {groups[0] && <Text style={own.hole}>{holeText(groups[0].hole)}</Text>}
        </View>
        {switcher}
        {rows.length ? <View>{priceHead}{body}</View> : <Text style={[styles.empty, own.none]}>No open {tab === "Score" ? "holes" : `${tab.toLowerCase()} bets`} left</Text>}
        {rows.length > 3 && <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={styles.showAll}><Text style={styles.link}>{expanded ? "Show top 3" : `Show all ${rows.length}`}</Text></Pressable>}
        <Text style={styles.winnerVol}>Vol {Math.round(coinsBet).toLocaleString()}</Text>
      </View>
    </GlassGlowBox>
    {shown && <PredictBetSheet heading="Hole Bets" options={tabs.map((t) => ({ label: t, on: t === tab, pick: () => { setTab(t); setExpanded(false); return pageOf(t); } }))}
      tripId={tripId} sample={sample} title={shown.title} category={shown.category} when={shown.when} items={shown.items} after={shown.after} partsOnly
      startKey={tappedNext && poolIn(tab, tappedNext)?.key} openRow={tappedNext && `more:${holes.findIndex((x) => x.hole === tappedNext.hole.hole)}`}
      poolOf={(key) => pools.get(key)} volume={volume} money={money} onClose={closePage}
      // Like every other page: it closes, then the bet screen opens. A closed or decided pick only says so.
      onBuy={(pool, outcome) => { if (pool.locked || !canBuy(pool.chances[outcome]) || locked(pool, outcome)) { onPick(pool, outcome); return; } closePage(); setTimeout(() => onPick(pool, outcome), 450); }} />}
  </>;
}

const soft = withAlpha(colors.white, 0.7);
/** Only what the other boxes don't have. */
const own = StyleSheet.create({
  hole: { marginTop: 6, fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.cream, textAlign: "center", fontVariant: ["tabular-nums"] },
  /** As wide as the price pill, so the word sits centered over it. */
  priceHead: { alignSelf: "flex-end", width: 76, marginTop: 8, marginBottom: -4, textAlign: "center" },
  nextHole: { marginTop: 12 },
  muted: { fontFamily: fonts.semibold, fontSize: 13, color: soft },
  none: { marginHorizontal: 0 },
});
