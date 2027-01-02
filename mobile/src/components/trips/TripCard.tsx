import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { TripCardInfo } from "@/lib/platform/tripCardInfo";
import { finalScoreText, type TripFinal } from "@/lib/platform/tripFinal";
import { folderCardTitle } from "@/lib/platform/tripFolders";
import { cardLines, cardMeta, type CardLine, type TripPhase } from "~/lib/tripCardLayout.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { teamPaint, type TeamPaint } from "./teamPaint.ts";
import { WinBar } from "./TripGolf.tsx";

/**
 * My Trips → one trip (project_specs.md "My Trips cards show what's really happening on each trip"): flag (its color
 * says live / upcoming / past) · name · joined/total, then where · format, then lines picked for that trip's setup
 * (competition, team format, Predict on/off) by cardLines in lib/tripCardLayout.ts. % bars only when Predict is on.
 * No info yet = just the top two lines. Each line kind has one fixed height, so nothing jumps when info arrives.
 */

export type { TripPhase };

/** The flag says which kind of trip it is (owner 2026-11-30, instead of Live / Upcoming / Past headings). */
const FLAG: Record<TripPhase, string> = { live: colors.tripLive, upcoming: colors.white, past: colors.avatarGold };

const pct = (p: number) => `${Math.round(p * 100)}%`;

export function TripCard({ trip, phase, info, final, onPress, title, edition }: { trip: GolfTripSummary; phase: TripPhase; info: TripCardInfo | undefined; /** A finished trip's result: shown instead of the odds lines. */ final?: TripFinal; onPress: () => void;
  /** Trip folders (owner 2026-12-23): the folder's name shown in place of the trip's own name, and this edition's name beside it. */
  title?: string; edition?: string | null }) {
  // Owner 2026-11-30: no LIVE / PLANNING / FINAL pill (the flag color says that): joined / players the trip is for.
  const total = trip.expectedTravelerCount ?? trip.memberCount;
  const meta = cardMeta(trip.destination, info);
  const lines = final ? [] : cardLines(info, phase);
  const paint = teamPaint(info?.teamColors ? { teamColors: info.teamColors } : undefined);
  const name = folderCardTitle(title ?? trip.name, edition);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}. ${meta}. ${final ? finalLabel(final) : `${trip.memberCount} of ${total} players joined`}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.badge}><SymbolView name="flag.fill" size={12} tintColor={FLAG[phase]} /></View>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <View style={styles.pill} accessible accessibilityLabel={`${trip.memberCount} of ${total} players joined`}>
            <Text style={styles.pillText}>{trip.memberCount}/{total}</Text>
          </View>
        </View>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
        {final && <FinalResult final={final} />}
        {lines.map((line, i) => <Line key={i} line={line} first={i === 0} paint={paint} />)}
      </View>
    </Pressable>
  );
}

function finalLabel(f: TripFinal): string {
  if (f.kind === "individual") return `Champion ${f.champion}`;
  const side = (i: 0 | 1) => `${f.names[i]}${f.score ? ` ${finalScoreText(f.score[i], f.byStrokes)}` : ""}`;
  // A tie settled by the tie breaker (owner 2027-01-02): the trophy goes to that team; the words say how.
  const result = f.winner === "tied" ? "Tied" : f.tieBroken === "retained" ? `Tied, retained by ${f.names[f.winner]}` : f.tieBroken === "picked" ? `Tied, ${f.names[f.winner]} won the tie` : `${f.names[f.winner]} won`;
  return `${side(0)}, ${side(1)}. ${result}`;
}

/** Trip Archive (owner 2026-12-20): both teams and the final score, the winner lit up; individual-only = the champion. */
function FinalResult({ final }: { final: TripFinal }) {
  const trophy = <SymbolView name="trophy.fill" size={13} tintColor={colors.goldBright} />;
  if (final.kind === "individual") return <View style={[styles.finalRow, styles.firstLine]}>{trophy}<Text style={[styles.finalName, styles.finalChampion]} numberOfLines={1}>{final.champion}</Text></View>;
  const { names, score, winner, byStrokes } = final;
  const paint = teamPaint(final.colors ? { teamColors: final.colors } : undefined);
  const name = (i: 0 | 1) => <View style={[styles.finalSide, i === 1 && styles.finalSideRight]}>
    {winner === i && trophy}
    <Text style={[styles.finalName, winner !== "tied" && winner !== i && styles.finalLost]} numberOfLines={1}>{names[i]}</Text>
  </View>;
  const points = (i: 0 | 1) => score && <Text style={[styles.finalScore, { color: paint[i].onDark }, winner !== "tied" && winner !== i && styles.finalLost]}>{finalScoreText(score[i], byStrokes)}</Text>;
  return <View style={[styles.finalRow, styles.firstLine]}>
    {name(0)}
    {points(0)}
    <Text style={styles.middle}>{score ? "–" : winner === "tied" ? "Tied" : "vs"}</Text>
    {points(1)}
    {name(1)}
  </View>;
}

/**
 * A Tourney or League in the same look as a trip card (owner 2026-12-12: Tourneys and Leagues tabs look exactly like Golf
 * Trips): the phase flag · name · a count on the right, then the where / when line. No odds lines.
 */
export function EventCard({ name, phase, count, countLabel, meta, onPress }: {
  name: string; phase: TripPhase; count?: string | null; countLabel?: string; meta: string; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[name, meta, countLabel].filter(Boolean).join(". ")} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.badge}><SymbolView name="flag.fill" size={12} tintColor={FLAG[phase]} /></View>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          {count ? <View style={styles.pill}><Text style={styles.pillText}>{count}</Text></View> : null}
        </View>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
      </View>
    </Pressable>
  );
}

/**
 * Two-sided odds = the Golf tab's big team board bar itself (owner 2026-11-30: look and act exactly like it).
 * No odds yet (teams not on teams / no matches yet) = a grey, level 50%.
 */
function TeamWinBar({ chance, rightChance, paint }: { chance: number | null; rightChance?: number | null; paint: [TeamPaint, TeamPaint] }) {
  const left = Math.round((chance ?? 0.5) * 100);
  return <View style={[styles.teamBar, chance === null && styles.greyBar]} accessibilityHint={chance === null ? "No odds yet" : undefined}>
    <WinBar left={left} right={rightChance == null ? 100 - left : Math.round(rightChance * 100)} paint={chance === null ? GREY_PAINT : paint} compact /></View>;
}
const GREY: TeamPaint = { glow: colors.tabInactive, onDark: colors.tabInactive, base: colors.tabInactive, text: colors.tabInactive };
const GREY_PAINT: [TeamPaint, TeamPaint] = [GREY, GREY];

function Line({ line, first, paint }: { line: CardLine; first: boolean; paint: [TeamPaint, TeamPaint] }) {
  switch (line.kind) {
    case "pair":
      return <View style={[styles.pair, first && styles.firstLine]}>
        <Text style={[styles.pairText, line.grey && styles.greyText]} numberOfLines={1}>{line.left}{line.leftNote ? <Text style={[styles.note, line.underPar && styles.underPar]}>{line.leftNote}</Text> : null}</Text>
        <Text style={[styles.pairText, styles.right, line.grey && styles.greyText]} numberOfLines={1}>{line.right}{line.rightNote ? <Text style={styles.note}>{line.rightNote}</Text> : null}</Text>
      </View>;
    case "odds": {
      const grey = line.chance === null;
      const tall = Array.isArray(line.left) || Array.isArray(line.right);
      return <View style={[styles.oddsRow, line.twoSided && styles.barRow, tall && styles.tallRow, first && styles.firstLine]}>
        <Side names={line.left} big={line.big} grey={grey} proj={line.proj?.[0]} />
        {line.twoSided ? <TeamWinBar chance={line.chance} rightChance={line.rightChance} paint={paint} /> : <OddsLine chance={line.chance} label={line.label} />}
        <Side names={line.right} big={line.big} grey={grey} right proj={line.proj?.[1]} />
      </View>;
    }
    case "versus": {
      const tall = Array.isArray(line.left) || Array.isArray(line.right);
      return <View style={[styles.oddsRow, tall && styles.tallRow, first && styles.firstLine]}>
        {/* A live score points a small arrow at the side that's up, in that team's colour, and sits 16pt off the middle
            toward that side (owner 2026-12-24). The names keep their places. */}
        <Side names={line.left} big={line.big} grey={line.grey} wide={!line.big} />
        <Text style={[styles.middle, line.big && styles.middleWide, line.lead && [styles.middleLive, { color: paint[line.lead === "left" ? 0 : 1].onDark, transform: [{ translateX: line.lead === "left" ? -16 : 16 }] }]]} numberOfLines={1}>{line.lead === "left" ? `‹ ${line.middle}` : line.lead === "right" ? `${line.middle} ›` : line.middle}</Text>
        <Side names={line.right} big={line.big} grey={line.grey} wide={!line.big} right />
      </View>;
    }
    case "bar":
      return <View style={styles.oddsRow} accessibilityLabel={line.label}><TeamWinBar chance={line.chance} rightChance={line.rightChance} paint={paint} /></View>;
    case "label":
      return <Text style={[styles.label, line.center && styles.labelCenter, first && styles.firstLine]} numberOfLines={1}>{line.text}</Text>;
    case "note":
      return <Text style={[styles.noteLine, styles.greyText]} numberOfLines={1}>{line.text}</Text>;
  }
}

/** One side of an odds / versus line: a score, a name, or a pair's names one on top of the other (owner 2026-11-30). */
/** `proj` (owner 2026-12-21): "Proj 17½", smaller and gold, beside the team's points (outside it, toward the bar). */
function Side({ names, big, grey, right, wide, proj }: { names: string | string[]; big?: boolean; grey?: boolean; right?: boolean; wide?: boolean; proj?: string }) {
  const list = Array.isArray(names) ? names : [names];
  if (proj && !Array.isArray(names)) return <View style={[styles.projSide, right && styles.projSideRight]}>
    <Text style={[styles.points, grey && styles.greyText]} numberOfLines={1}>{names}</Text>
    <Text style={styles.proj} numberOfLines={1}>{proj}</Text>
  </View>;
  return <View style={[big ? styles.pointsBox : styles.sideBox, wide && styles.wideBox]}>
    {list.map((name, i) => <Text key={i} style={[big ? styles.points : styles.side, right && styles.right, grey && styles.greyText]} numberOfLines={1}>{name}</Text>)}
  </View>;
}

/** Slides a 0–1 value to its new number (snaps with Reduce Motion). */
function useSlide(value: number) {
  const anim = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live) return;
      if (reduce) anim.setValue(value);
      else Animated.timing(anim, { toValue: value, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    });
    return () => { live = false; };
  }, [value, anim]);
  return anim;
}

/** A plain left-to-right bar: my chance against a whole field (individual / my team in Pairs, 3-Ball, 4-Ball). */
function OddsLine({ chance, label }: { chance: number | null; label: string }) {
  const value = chance ?? 0.5;
  const anim = useSlide(value);
  const grey = chance === null;
  return (
    <View style={styles.plainLine} accessible accessibilityLabel={grey ? `No odds yet. ${label}` : `${pct(value)} ${label}`}>
      <Text style={[styles.pct, grey && styles.greyText]}>{grey ? "–" : pct(value)}</Text>
      <View style={styles.track}>
        {!grey && <Animated.View style={[styles.fill, { width: anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />}
      </View>
    </View>
  );
}

// Owner 2026-11-30: a wide, tight rectangle. A small flag instead of the round badge; the words start 32px from the
// screen edge and the flag sits centred in the space before them (the badge reaches back over the 16px page gutter).
// Smaller words and spacing. Heights stay fixed per line kind.
const styles = StyleSheet.create({
  // Owner 2026-11-30: everything 1px tighter (padding, gaps, row heights).
  card: { flexDirection: "row", paddingVertical: 9 },
  pressed: { opacity: 0.85 },
  badge: { width: 2 * gutter, height: 23, marginLeft: -gutter, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, minWidth: 0 },
  topRow: { height: 23, flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  // Just the count, no see-through pill behind it (owner 2026-11-30).
  pill: { height: 20, alignItems: "flex-end", justifyContent: "center" },
  pillText: { fontFamily: fonts.semibold, fontSize: 12, fontVariant: ["tabular-nums"], color: colors.tripGold },
  meta: { height: 17, fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  firstLine: { marginTop: 5 },
  pair: { height: 17, flexDirection: "row", justifyContent: "space-between", gap: 12 },
  pairText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  note: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted },
  right: { textAlign: "right" },
  oddsRow: { height: 21, flexDirection: "row", alignItems: "center", gap: 8 },
  // A pairs match: two names on each side, the line centred between them.
  tallRow: { height: 37 },
  // The Golf tab bar has its % above the line, so its row is a little taller.
  barRow: { height: 27 },
  finalRow: { height: 27, flexDirection: "row", alignItems: "center", gap: 8 },
  finalSide: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 5 },
  finalSideRight: { justifyContent: "flex-end" },
  finalName: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  finalChampion: { color: colors.goldBright },
  finalScore: { fontFamily: fonts.bold, fontSize: 20, fontVariant: ["tabular-nums"] },
  finalLost: { opacity: 0.55 },
  pointsBox: { width: 34, justifyContent: "center" },
  // The Proj number sits close to the odds bar (owner 2026-12-24): 3pt from it, not the row's usual 8.
  projSide: { flexDirection: "row", alignItems: "baseline", gap: 7, marginRight: -5 },
  projSideRight: { flexDirection: "row-reverse", marginRight: 0, marginLeft: -5 },
  // Gold and a little smaller than the points (owner 2026-12-21: 17 → 14).
  proj: { fontFamily: fonts.semibold, fontSize: 11, color: colors.tripGold, fontVariant: ["tabular-nums"] },
  sideBox: { width: 78, justifyContent: "center" },
  wideBox: { flex: 1, width: undefined },
  points: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  side: { height: 17, lineHeight: 17, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  middle: { fontFamily: fonts.regular, fontSize: 11, color: colors.wizardMuted, textAlign: "center" },
  middleWide: { flex: 1 },
  middleLive: { fontFamily: fonts.bold, fontSize: 13 },
  labelCenter: { textAlign: "center" },
  underPar: { color: colors.scoreUnder },
  teamBar: { flex: 1, justifyContent: "center" },
  greyBar: { opacity: 0.7 },
  plainLine: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  pct: { width: 32, textAlign: "right", fontFamily: fonts.semibold, fontSize: 12, color: colors.goldBright },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.wizardTrack, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.goldBright },
  greyText: { color: colors.tabInactive },
  // Next match: the same font as the where · format line (owner 2026-11-30), not small caps.
  label: { height: 17, marginTop: 3, fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  noteLine: { height: 21, lineHeight: 21, fontFamily: fonts.regular, fontSize: 12 },
});
