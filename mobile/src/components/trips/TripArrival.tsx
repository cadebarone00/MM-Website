import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { useFonts, Spectral_500Medium_Italic } from "@expo-google-fonts/spectral";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "~/components/Button.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { apiGet } from "~/lib/api.ts";
import { useReduceMotion } from "~/lib/motion.ts";
import { fonts, gutter, motion, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { ArrivalTeams, ArrivalView } from "~/lib/tripArrival.ts";

type WeatherReply = { status: "ok"; weather: { condition: string | null; windSpeed: string | null } } | { status: string };

/** "Sunny, wind 5 mph" at the trip's place (the app's NWS reader; no temperature in it). Null = nothing to show. */
function useArrivalWeather(on: boolean, lat: number | null, lon: number | null): string | null {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!on || lat === null || lon === null) return;
    let live = true;
    void apiGet<WeatherReply>(`/api/app/weather?lat=${Math.round(lat * 10) / 10}&lon=${Math.round(lon * 10) / 10}`).then((reply) => {
      if (!live || !reply.ok || reply.data.status !== "ok" || !("weather" in reply.data)) return;
      const { condition, windSpeed } = reply.data.weather;
      const line = [condition, windSpeed ? `wind ${windSpeed}` : null].filter(Boolean).join(", ");
      setText(line || null);
    }).catch(() => {});
    return () => { live = false; };
  }, [on, lat, lon]);
  return text;
}

/**
 * The Arrival (project_specs.md, owner 2026-12-22, approved mockup): a full page right after the Maroon Masters curtain.
 * The trip's name, place and dates, then where the trip is (countdown / today's round / the final), the team score with the
 * leader's corner glow, a few rows, and "Enter the Clubhouse" (or swipe up) to Trip Home. Spectral only.
 */
export function TripArrival({ view, lat = null, lon = null, onEnter }: { view: ArrivalView; lat?: number | null; lon?: number | null; onEnter: () => void }) {
  const colors = useTripColors();
  // The italic is loaded where it's used (theme.ts fonts.italic); until it is, the place shows in regular Spectral.
  const [italicReady] = useFonts({ Spectral_500Medium_Italic });
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const weather = useArrivalWeather(view.phase === "day", lat, lon);
  const rows = weather ? [...view.rows, ["Weather", weather] as [string, string]] : view.rows;

  // Leaving: a short fade (none with Reduce Motion), then Trip Home.
  const fade = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);
  const enter = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (reduceMotion) { onEnter(); return; }
    Animated.timing(fade, { toValue: 0, duration: motion.base, useNativeDriver: true }).start(() => onEnter());
  };
  const enterRef = useRef(enter);
  enterRef.current = enter;
  // Swipe up anywhere to go in.
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy < -12 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
    onPanResponderRelease: (_, g) => { if (g.dy < -60 || g.vy < -0.5) enterRef.current(); },
  })).current;

  return (
    <Animated.View {...pan.panHandlers} style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: colors.page, opacity: fade }]}
      accessibilityViewIsModal>
      <LinearGradient pointerEvents="none" colors={[colors.page, colors.boardBottom]} style={StyleSheet.absoluteFill} />
      <LinearGradient pointerEvents="none" colors={[withAlpha(colors.goldBright, 0.2), "transparent"]} end={{ x: 0.5, y: 0.45 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.body, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.crest} accessibilityRole="header">
          {view.year && <Text style={[styles.year, { color: colors.gold }]}>{view.year}</Text>}
          <Text style={[styles.title, { color: colors.cream }]}>{view.title}</Text>
          <LinearGradient pointerEvents="none" colors={["transparent", colors.gold, "transparent"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.rule} />
          {view.place && <Text style={[styles.place, !italicReady && { fontFamily: fonts.regular }, { color: colors.avatarGold }]}>{view.place}</Text>}
          {!!view.dates && <Text style={[styles.dates, { color: withAlpha(colors.cream, 0.62) }]}>{view.dates}</Text>}
        </View>

        {view.countdown && (
          <LiftedBox contentStyle={styles.countBox}>
            <Text style={[styles.countNumber, { color: colors.cream }]}>{view.countdown.days}</Text>
            <Text style={[styles.countLabel, { color: colors.boardInk }]}>{view.countdown.label}</Text>
          </LiftedBox>
        )}
        {view.round && (
          <LiftedBox contentStyle={styles.roundBox}>
            <Text style={[styles.label, { color: colors.avatarGold }]}>{view.round.label}</Text>
            {!!view.round.course && <Text style={[styles.course, { color: colors.cream }]} numberOfLines={1} adjustsFontSizeToFit>{view.round.course}</Text>}
            {view.round.teeTime && <Text style={[styles.tee, { color: colors.boardInk }]}>Your tee time {view.round.teeTime}</Text>}
          </LiftedBox>
        )}
        {view.champion && <ChampionBox champion={view.champion} teams={view.teams} />}
        {!view.champion && view.teams && <TeamsBox teams={view.teams} />}

        {rows.length > 0 && (
          <View style={[styles.rows, { borderTopColor: withAlpha(colors.cream, 0.14) }]}>
            {rows.map(([label, value]) => (
              <View key={label} style={[styles.row, { borderBottomColor: withAlpha(colors.cream, 0.14) }]}>
                <Text style={[styles.rowLabel, { color: withAlpha(colors.cream, 0.62) }]}>{label}</Text>
                <Text style={[styles.rowValue, { color: colors.cream }]} numberOfLines={1}>{value}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.spacer} />
        <Button label="Enter the Clubhouse" variant="glass" onPress={enter} />
      </View>
    </Animated.View>
  );
}

/** The team score in the match-box glass, with the leader's corner glow (the owner's favorite). */
function TeamsBox({ teams }: { teams: ArrivalTeams }) {
  const colors = useTripColors();
  const glow = teams.leader ? { color: colors.avatarGold, corner: teams.leader } : null;
  return (
    <LiftedBox glass glow={glow} outline="none" contentStyle={styles.teams}>
      <View style={styles.team}>
        <Text style={[styles.teamName, { color: colors.cream }]} numberOfLines={1}>{teams.left.name}</Text>
        {teams.leader === "left" && <Text style={[styles.teamNote, { color: withAlpha(colors.cream, 0.62) }]}>Leads</Text>}
      </View>
      <View style={styles.scores} accessible accessibilityLabel={`${teams.left.name} ${teams.left.points}, ${teams.right.name} ${teams.right.points}`}>
        <Text style={[styles.score, { color: teams.leader === "right" ? colors.boardInk : colors.cream }]}>{teams.left.points}</Text>
        <Text style={[styles.score, { color: teams.leader === "left" ? colors.boardInk : colors.cream }]}>{teams.right.points}</Text>
      </View>
      <View style={[styles.team, styles.teamRight]}>
        <Text style={[styles.teamName, { color: colors.cream }]} numberOfLines={1}>{teams.right.name}</Text>
        {teams.leader === "right" && <Text style={[styles.teamNote, { color: withAlpha(colors.cream, 0.62) }]}>Leads</Text>}
      </View>
    </LiftedBox>
  );
}

/** Champions + final score (also Trip Home's golf box once the trip is over). */
export function ChampionBox({ champion, teams }: { champion: string; teams: ArrivalTeams | null }) {
  const colors = useTripColors();
  const corner = teams?.leader ?? "left";
  return (
    <LiftedBox glass glow={{ color: colors.avatarGold, corner }} outline="none" contentStyle={styles.champion}>
      <Text style={[styles.label, { color: colors.avatarGold }]}>CHAMPIONS</Text>
      <Text style={[styles.championName, { color: colors.cream }]} numberOfLines={1} adjustsFontSizeToFit>{champion}</Text>
      {teams && <View style={styles.finalScore}>
        <Text style={[styles.score, { color: colors.cream }]}>{teams.leader === "right" ? teams.right.points : teams.left.points}</Text>
        <Text style={[styles.score, { color: colors.boardInk }]}>{teams.leader === "right" ? teams.left.points : teams.right.points}</Text>
      </View>}
    </LiftedBox>
  );
}

const styles = StyleSheet.create({
  page: { zIndex: 50 },
  body: { flex: 1, paddingHorizontal: gutter, gap: 14 },
  crest: { alignItems: "center", gap: 6, paddingTop: 6 },
  year: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 3.8 },
  title: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 40, textAlign: "center" },
  rule: { width: 56, height: 1, marginTop: 6, marginBottom: 2 },
  place: { fontFamily: fonts.italic, fontSize: 18 },
  dates: { fontFamily: fonts.regular, fontSize: 14 },
  countBox: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 10, paddingVertical: 12 },
  countNumber: { fontFamily: fonts.bold, fontSize: 60, lineHeight: 66, fontVariant: ["tabular-nums"] },
  countLabel: { fontFamily: fonts.regular, fontSize: 15 },
  roundBox: { alignItems: "center", gap: 2, paddingVertical: 14 },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.5 },
  course: { fontFamily: fonts.bold, fontSize: 22, marginTop: 2 },
  tee: { fontFamily: fonts.regular, fontSize: 14 },
  teams: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 16 },
  team: { flex: 1, minWidth: 0 },
  teamRight: { alignItems: "flex-end" },
  teamName: { fontFamily: fonts.bold, fontSize: 16 },
  teamNote: { fontFamily: fonts.regular, fontSize: 12 },
  scores: { flexDirection: "row", alignItems: "baseline", gap: 14 },
  score: { fontFamily: fonts.bold, fontSize: 30, fontVariant: ["tabular-nums"] },
  champion: { alignItems: "center", gap: 2, paddingVertical: 18, paddingHorizontal: 16 },
  championName: { fontFamily: fonts.bold, fontSize: 26 },
  finalScore: { flexDirection: "row", alignItems: "baseline", gap: 14, marginTop: 4 },
  rows: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  rowLabel: { fontFamily: fonts.regular, fontSize: 14 },
  rowValue: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, textAlign: "right" },
  spacer: { flex: 1 },
});
