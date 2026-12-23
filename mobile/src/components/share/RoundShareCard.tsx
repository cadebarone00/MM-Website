import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { recapSummary } from "@/lib/platform/roundRecap";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { Scorecard } from "~/components/RoundRecap.tsx";
import { fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import type { StickerData } from "~/lib/storySticker.ts";

/**
 * The Scorecard card (spec "Integrations pack", Part 1b, owner 2026-12-17): every round's share picture, phone-story
 * shaped, sent to Instagram as the whole story. The scorecard idea from Cam's Round Wrapped card, in Balata's colors:
 * course and date top left, the score in a see-through circle joined to the OUT / IN scorecard (the recap's own, same
 * marks), the round in counts, and a big Balata logo (owner layout 2026-12-17). Later, a drawn course swaps in Cam's Course card (a paid feature).
 */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 640;
const white = (alpha: number) => `rgba(255,255,255,${alpha})`;

export function RoundShareCard({ data }: { data: Extract<StickerData, { kind: "round" }> }) {
  const colors = useTripColors();
  const summary = useMemo(() => recapSummary(data.holes), [data.holes]);
  const resultColor = data.match?.result === "won" ? "#8fd19e" : data.match?.result === "lost" ? "#f0a0a0" : white(0.85);
  const counts: [string, number][] = [["Eagles", summary.counts.eagles], ["Birdies", summary.counts.birdies], ["Pars", summary.counts.pars], ["Bogeys", summary.counts.bogeys], ["Double+", summary.counts.doubles]];
  return (
    <LinearGradient colors={[colors.raised, colors.page, "#081a13"]} locations={[0, 0.5, 1]} style={styles.card} collapsable={false}>
      <View style={[styles.frame, { borderColor: colors.tripBorder }]}>
        {/* Course and date, top left (owner 2026-12-17). */}
        <View>
          {!!data.eyebrow && <Text style={[styles.eyebrow, { color: colors.avatarGold }]} numberOfLines={1}>{data.eyebrow.toUpperCase()}</Text>}
          <Text style={styles.course} numberOfLines={3}>{data.course}</Text>
          {!!data.date && <Text style={styles.date}>{data.date}</Text>}
          {!!data.format && <Text style={[styles.caps, { color: white(0.6) }]} numberOfLines={1}>{data.format.toUpperCase()}</Text>}
        </View>

        <View style={styles.middle}>
          {/* The score in a see-through circle, joined to the scorecard by a short gold line. */}
          <View style={[styles.circle, { borderColor: colors.avatarGold }]} accessibilityLabel={`Score ${data.total}, ${data.toPar} to par`}>
            <Text style={styles.total}>{data.total}</Text>
            <Text style={[styles.toPar, { color: colors.avatarGold }]}>{data.toPar === "E" ? "EVEN" : data.toPar}</Text>
          </View>
          <View style={[styles.stem, { backgroundColor: colors.avatarGold }]} />
          <Scorecard holes={data.holes} />
          <View style={styles.counts}>
            {counts.map(([label, value]) => <View key={label} style={styles.count}>
              <Text style={[styles.countValue, value === 0 && styles.countZero]}>{value}</Text>
              <Text style={styles.countLabel}>{label.toUpperCase()}</Text>
            </View>)}
          </View>
          {data.match && <Text style={[styles.matchLine, { color: resultColor }]} numberOfLines={1}>{data.match.label}</Text>}
        </View>

        <View style={styles.bottom}>
          <BalataLogo light style={styles.logo} />
          <Text style={styles.site}>balatagolfapp.com</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { width: CARD_WIDTH, height: CARD_HEIGHT, padding: 14 },
  frame: { flex: 1, borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingTop: 18, paddingBottom: 10 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.6, marginBottom: 2 },
  course: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, color: "#ffffff" },
  date: { fontFamily: fonts.regular, fontSize: 14, color: white(0.72), marginTop: 4 },
  caps: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, marginTop: 2 },
  middle: { flex: 1, justifyContent: "center" },
  circle: { alignSelf: "center", width: 128, height: 128, borderRadius: 64, borderWidth: 1.5, backgroundColor: white(0.08), alignItems: "center", justifyContent: "center" },
  total: { fontFamily: fonts.bold, fontSize: 52, lineHeight: 58, color: "#ffffff" },
  toPar: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 1.2, marginTop: -4 },
  // Reaches down past the scorecard's 6pt top gap so it touches its gold top line.
  stem: { alignSelf: "center", width: 1.5, height: 20, marginBottom: -6 },
  counts: { flexDirection: "row", marginTop: 14 },
  count: { flex: 1, alignItems: "center" },
  countValue: { fontFamily: fonts.bold, fontSize: 24, color: "#ffffff" },
  countZero: { color: white(0.35) },
  countLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: white(0.7) },
  matchLine: { fontFamily: fonts.semibold, fontSize: 16, marginTop: 12, textAlign: "center" },
  bottom: { alignItems: "center" },
  logo: { width: 150, height: 50 },
  site: { fontFamily: fonts.regular, fontSize: 11, color: white(0.7), marginTop: -2 },
});
