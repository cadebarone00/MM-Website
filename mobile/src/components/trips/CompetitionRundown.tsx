import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { competitionRundown, locksOnTurnOn, type Rundown } from "@/lib/platform/competitionLock";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { ScrollView } from "~/components/ScrollView.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * The competition rundown (Round Moments Step 5d, project_specs.md "Competition lock", owner 2026-12-16): before the
 * organizer turns on the round that locks the competition, everything they're locking in, then the warning.
 * Start Round N / Go back.
 */
export function rundownFor(trip: SavedGolfTrip, values: Record<string, unknown>, basis: SetupBasis, round: number): Rundown | null {
  const turned = trip.rounds.filter((r) => !!r.turnedOnAt).map((r) => r.roundNumber);
  if (!locksOnTurnOn(values, basis, turned, round)) return null;
  const names = new Map(trip.members.flatMap((m) => { const id = m.profileId ?? m.withdrawnProfileId; return id ? [[id, m.displayName] as [string, string]] : []; }));
  return competitionRundown(values, basis, memberPlaceIds(trip.members), names);
}

export function CompetitionRundown({ rundown, round, onStart, onBack }: { rundown: Rundown; round: number; onStart: () => void; onBack: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onBack}>
    <SafeAreaView style={styles.page} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>THE COMPETITION</Text>
        <Text style={styles.title} accessibilityRole="header">{`Starting Round ${round} locks it in`}</Text>
        {rundown.team && <View style={styles.card}>
          <Text style={styles.label}>{`TEAM COMP: ${rundown.team.type.toUpperCase()}`}</Text>
          {rundown.team.teams.map((t) => <View key={t.name} style={styles.team}>
            <Text style={styles.teamName}>{t.name}</Text>
            <Text style={styles.text}>{t.players.join(", ") || "No players yet"}</Text>
          </View>)}
          <Text style={styles.text}>{`Won by: ${rundown.team.wonBy}`}</Text>
        </View>}
        {rundown.individual && <View style={styles.card}>
          <Text style={styles.label}>INDIVIDUAL COMP</Text>
          <Text style={styles.text}>{rundown.individual.type}</Text>
        </View>}
        <View style={styles.card}>
          <Text style={styles.label}>ROUNDS THAT COUNT</Text>
          {rundown.rounds.map((r) => <View key={r.number} style={styles.round}>
            <Text style={styles.teamName}>{`Round ${r.number}  ${courseDisplayName(r.course)}`}</Text>
            <Text style={styles.text}>{`${r.format}: ${r.detail}`}</Text>
          </View>)}
        </View>
        <Text style={styles.warning}>{`Starting Round ${round} locks the competition: the type, the teams and how it's won can't change after this. Rounds that haven't started can still be edited.`}</Text>
      </ScrollView>
      <View style={styles.foot}>
        <Pressable accessibilityRole="button" style={styles.button} onPress={onStart}><Text style={styles.buttonText}>{`Start Round ${round}`}</Text></Pressable>
        <Pressable accessibilityRole="button" style={styles.back} onPress={onBack}><Text style={styles.backText}>Go back</Text></Pressable>
      </View>
    </SafeAreaView>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  body: { paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 24, gap: 14 },
  kicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.4, color: colors.tripLabel },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.tripInk },
  card: { borderWidth: 1, borderColor: colors.tripBorder, borderRadius: radius.card, backgroundColor: colors.tripFill, padding: 16, gap: 8 },
  label: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, color: colors.tripGold },
  team: { gap: 2 },
  round: { gap: 2 },
  teamName: { fontFamily: fonts.bold, fontSize: 16, color: colors.tripInk },
  text: { fontFamily: fonts.regular, fontSize: 15, color: colors.tripMuted },
  warning: { fontFamily: fonts.semibold, fontSize: 15, color: colors.tripGold },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, gap: 8 },
  button: { minHeight: 58, borderRadius: radius.card, backgroundColor: colors.tripGold, alignItems: "center", justifyContent: "center" },
  buttonText: { fontFamily: fonts.bold, fontSize: 20, color: colors.page },
  back: { minHeight: minTap, alignItems: "center", justifyContent: "center" },
  backText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.tripLabel },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
