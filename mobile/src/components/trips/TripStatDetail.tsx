import { useContext, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { minusSign } from "~/lib/playBoxLook.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { standoutPlays, type TripRound } from "@/lib/platform/tripInsights";
import { roundLine } from "@/lib/platform/tripStats";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";
import { SlideUp } from "~/components/SlideUp.tsx";
import { RoundSheetSlider, Scorecard } from "~/components/RoundRecap.tsx";
import { ScoreMark } from "~/components/round/Leaderboard.tsx";
import { ShotMapSheet } from "~/components/gps/ShotMapSheet.tsx";
import { useShotMaps } from "~/lib/useShotMaps.ts";
import { shotHoles } from "~/lib/shotMap.ts";
import { TripPlayerLive } from "./TripPlayerCard.tsx";

/**
 * Golf → Stats → Course (owner 2026-12-17): tap a standout tile. A hole or stretch lists what every player made there
 * (best first); Best / Toughest round opens that scorecard, with the Stats / To Par slider when the round took stats.
 */
export type StatDetail =
  | { kind: "holes"; title: string; course: string; from: number; to: number }
  | { kind: "round"; title: string; index: number };

const toPar = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : minusSign(String(n));

/** The round's card; its holes with GPS shots open in 3D (owner 2026-12-31). */
function RoundCard({ round, name }: { round: TripRound; name: string }) {
  const trip = useContext(TripPlayerLive);
  const map = useShotMaps([round.roundNumber ? trip?.shotsOf?.(name, round.roundNumber) ?? null : null])[0];
  const [hole, setHole] = useState<number | null>(null);
  const by = (pick: "strokes" | "par") => Array.from({ length: 18 }, (_, i) => round.holes.find((h) => h.number === i + 1)?.[pick] ?? null);
  return <>
    <Scorecard holes={round.holes} shotHoles={shotHoles(map?.holes, by("strokes"))} onShotHole={setHole} />
    {hole !== null && map && <ShotMapSheet hole={hole} par={by("par")} players={[{ name, map, scores: by("strokes"), source: round.roundNumber ? trip?.shotsOf?.(name, round.roundNumber) ?? null : null }]} onClose={() => setHole(null)} />}
  </>;
}

export function TripStatDetail({ detail, rounds, nameOf, onClose }: { detail: StatDetail; rounds: TripRound[]; nameOf: (id: string) => string; onClose: () => void }) {
  if (detail.kind === "round") {
    const round = rounds[detail.index];
    return <SlideUp onClose={onClose}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">{detail.title}</Text>
        {round && <>
          {/* No dots (owner 2026-12-17): the player, then the course and score on their own lines. */}
          <View style={styles.roundHead}>
            <View style={styles.flex}>
              <Text style={styles.player2} numberOfLines={1}>{nameOf(round.profileId)}</Text>
              <Text style={styles.sub} numberOfLines={1}>{courseDisplayName(round.course.name)}</Text>
              {round.roundNumber ? <Text style={styles.sub}>Round {round.roundNumber}</Text> : null}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.player2}>{round.total}</Text>
              <Text style={styles.sub}>{toPar(roundLine(round).toPar ?? 0)}</Text>
            </View>
          </View>
          <RoundCard round={round} name={nameOf(round.profileId)} />
          <RoundSheetSlider holes={round.holes} />
        </>}
      </ScrollView>
    </SlideUp>;
  }
  const plays = standoutPlays(rounds, nameOf, detail.course, detail.from, detail.to);
  const numbers = Array.from({ length: detail.to - detail.from + 1 }, (_, i) => detail.from + i);
  const pars = numbers.map((n) => rounds.find((r) => r.course.name === detail.course)?.holes.find((h) => h.number === n)?.par ?? 0);
  // Owner 2026-12-17: a small scorecard. The course name over the player names, each score drawn like the card
  // (birdie circle, bogey square, par plain), best to worst, no ranking or to-par numbers.
  const right = { width: Math.max(numbers.length * 44, 132) };
  return <SlideUp onClose={onClose}>
    <ScrollView contentContainerStyle={styles.body}>
      <Text style={styles.title} accessibilityRole="header">{detail.title}</Text>
      <View>
        {/* The course name sits over the player names, level with the hole numbers (owner 2026-12-17). */}
        <View style={styles.row}>
          <Text style={[styles.course, styles.flex]} numberOfLines={2}>{courseDisplayName(detail.course)}</Text>
          <View style={[styles.cells, right]}>{numbers.map((n) => <View key={n} style={[styles.cell, numbers.length === 1 && styles.wide]}>
            <Text style={styles.holeNo} numberOfLines={1}>{numbers.length === 1 ? `Hole ${n}` : n}</Text>
          </View>)}</View>
        </View>
        {plays.map((p, i) => <View key={`${p.name}-${i}`} style={[styles.row, styles.player, i % 2 === 0 && styles.stripe]}>
          {/* Which round (owner 2026-12-17): the same course can be played more than once on a trip. */}
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
            {p.roundNumber ? <Text style={styles.roundNo}>Round {p.roundNumber}</Text> : null}
          </View>
          <View style={[styles.cells, right]}>{p.strokes.map((x, k) => <View key={k} style={styles.cell}>
            <ScoreMark value={x} par={pars[k]} size={24} fontSize={15} color={colors.cream} />
          </View>)}</View>
        </View>)}
      </View>
    </ScrollView>
  </SlideUp>;
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: gutter, paddingBottom: 48, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  roundHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  player2: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10 },
  player: { minHeight: 48, paddingVertical: 4, borderRadius: radius.chip },
  stripe: { backgroundColor: withAlpha(colors.white, 0.05) },
  course: { marginBottom: 4, fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  cells: { flexDirection: "row", justifyContent: "space-evenly" },
  cell: { width: 44, alignItems: "center" },
  wide: { width: 88 },
  holeNo: { marginBottom: 4, fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  roundNo: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
});
