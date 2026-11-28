import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { TripCardOdds } from "@/lib/platform/tripCard";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * My Trips → one trip, laid out like Sleeper's leagues list (project_specs.md "My Trips cards, Sleeper style, with
 * Predict odds"): name + status pill, where · players · format, then my team vs theirs with my team's chance to win
 * the trip, then my next match with my chance to win it. Odds are saved on the server (live, just for fun).
 * - No odds yet (no teams / matches, not worked out yet): the lines are still there, greyed out at 50%.
 * - Predict switched off by the organizer: no lines at all.
 * Fixed heights in every state, so nothing shifts when the odds arrive; the line slides to the new number.
 */

export type TripPhase = "live" | "upcoming" | "past";

const pct = (p: number) => `${Math.round(p * 100)}%`;
const pts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const firstNames = (names: string[]) => names.map((n) => n.split(/\s+/)[0]).join(" & ");

export function TripCard({ trip, phase, odds, onPress }: { trip: GolfTripSummary; phase: TripPhase; odds: TripCardOdds | undefined; onPress: () => void }) {
  const off = !!odds && "off" in odds;
  const view = odds && !("off" in odds) ? odds : null;
  const count = trip.expectedTravelerCount ?? trip.memberCount;
  const meta = [trip.destination, `${count} ${count === 1 ? "player" : "players"}`, view?.format].filter(Boolean).join(" · ");
  const champion = phase === "past" && view !== null && view.myTeam !== null && view.team[0] > 0.999;
  const pill = champion ? "CHAMPION" : phase === "live" ? "LIVE" : phase === "past" ? "FINAL" : "PLANNING";

  const record = view && `(${view.record.won}-${view.record.lost}${view.record.halved ? `-${view.record.halved}` : ""})`;
  const theirRecord = view && `(${view.record.lost}-${view.record.won}${view.record.halved ? `-${view.record.halved}` : ""})`;
  const next = view?.next ?? null;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${trip.name}. ${meta}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.badge}><SymbolView name="flag.fill" size={20} tintColor={colors.avatarGold} /></View>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{trip.name}</Text>
          <View style={[styles.pill, champion && styles.pillChampion]}>
            {champion && <SymbolView name="trophy.fill" size={12} tintColor={colors.goldBright} />}
            <Text style={[styles.pillText, phase === "live" && styles.pillLive]}>{pill}</Text>
          </View>
        </View>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>

        {!off && <>
          <View style={styles.teamNames}>
            <Text style={[styles.teamName, !view && styles.greyText]} numberOfLines={1}>{view ? view.teamNames[0] : "Your team"}{record ? <Text style={styles.record}> {record}</Text> : null}</Text>
            <Text style={[styles.teamName, styles.right, !view && styles.greyText]} numberOfLines={1}>{theirRecord ? <Text style={styles.record}>{theirRecord} </Text> : null}{view ? view.teamNames[1] : "Opponent"}</Text>
          </View>
          <View style={styles.oddsRow}>
            <Text style={[styles.points, !view && styles.greyText]}>{view ? pts(view.points[0]) : "–"}</Text>
            <OddsLine chance={view ? view.team[0] : null} label="chance my team wins the trip" />
            <Text style={[styles.points, styles.right, !view && styles.greyText]}>{view ? pts(view.points[1]) : "–"}</Text>
          </View>

          <Text style={styles.nextLabel} numberOfLines={1}>
            {next ? ["NEXT MATCH", `R${next.round}`, next.course, next.format].filter(Boolean).join(" · ").toUpperCase() : "NEXT MATCH"}
          </Text>
          <View style={styles.oddsRow}>
            <Text style={[styles.side, !next && styles.greyText]} numberOfLines={1}>{next ? firstNames(next.mine) : "You"}</Text>
            <OddsLine chance={next ? next.chances[0] : null} label="chance I win my next match" compact />
            <Text style={[styles.side, styles.right, !next && styles.greyText]} numberOfLines={1}>{next ? firstNames(next.theirs) : "TBD"}</Text>
          </View>
        </>}
      </View>
    </Pressable>
  );
}

/** The % and its line. `chance` null = no odds yet: greyed out at 50%. Slides to a new number (snaps with Reduce Motion). */
function OddsLine({ chance, label, compact = false }: { chance: number | null; label: string; compact?: boolean }) {
  const value = chance ?? 0.5;
  const width = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live) return;
      if (reduce) width.setValue(value);
      else Animated.timing(width, { toValue: value, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    });
    return () => { live = false; };
  }, [value, width]);
  const grey = chance === null;
  return (
    <View style={[styles.line, compact && styles.lineCompact]} accessible accessibilityLabel={grey ? `No odds yet. ${label}` : `${pct(value)} ${label}`}>
      <Text style={[styles.pct, grey && styles.greyText]}>{pct(value)}</Text>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, grey && styles.fillGrey, { width: width.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: 14, paddingVertical: 14 },
  pressed: { opacity: 0.85 },
  badge: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.avatarRing, backgroundColor: colors.avatarFill, alignItems: "center", justifyContent: "center", marginTop: 2 },
  body: { flex: 1, minWidth: 0 },
  topRow: { height: 28, flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  pill: { height: 24, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.tripPillFill },
  pillChampion: { backgroundColor: "rgba(227,194,127,0.16)" },
  pillText: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 0.6, color: colors.tripGold },
  pillLive: { color: colors.tripLive },
  meta: { height: 22, fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  teamNames: { height: 22, marginTop: 8, flexDirection: "row", justifyContent: "space-between", gap: 12 },
  teamName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  record: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  right: { textAlign: "right" },
  oddsRow: { height: 30, flexDirection: "row", alignItems: "center", gap: 10 },
  points: { width: 44, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  side: { width: 78, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  line: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  lineCompact: {},
  pct: { width: 38, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.wizardTrack, overflow: "hidden" },
  fill: { height: 5, borderRadius: 3, backgroundColor: colors.goldBright },
  fillGrey: { backgroundColor: colors.tabInactive },
  greyText: { color: colors.tabInactive },
  nextLabel: { height: 18, marginTop: 6, fontFamily: fonts.capsBold, fontSize: 11, letterSpacing: 0.8, color: colors.tripLabel },
});
