import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import { SafeAreaView } from "react-native-safe-area-context";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { TestimonialSheet } from "~/components/testimonials/TestimonialSheet.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { MILESTONES, milestoneCopy, type TestimonialMilestone } from "~/lib/testimonialAsk.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type Screen = "open" | "push";
type After = "waiting" | "dismissed" | "sent";

/**
 * Dev only (Building blocks → Simulators, spec "Testimonial collector" 2026-12-14): after a milestone, the next time the
 * golfer opens the app the "Share a Review!" slide-up appears over their Play home. Also shows the optional lock-screen
 * push for each milestone. Made-up data; nothing is saved or sent.
 */
export default function TestimonialAskSim() {
  const [milestone, setMilestone] = useState<TestimonialMilestone>("fifthRound");
  const [screen, setScreen] = useState<Screen>("open");
  const [after, setAfter] = useState<After>("waiting");
  const copy = milestoneCopy(milestone);
  return (
    <SimulatorShell ownsSafeArea title="Testimonial ask" controls={<>
      <SimRow label="Milestone hit" items={MILESTONES.map((m) => [m.id, m.label] as [TestimonialMilestone, string])} value={milestone} onChange={(m) => { setMilestone(m); setAfter("waiting"); }} />
      <SimRow label="Show" items={[["open", "Open the app"], ["push", "Push"]] as [Screen, string][]} value={screen} onChange={(s) => { setScreen(s); setAfter("waiting"); }} />
      <SimButton label="Open the app again" onPress={() => { setScreen("open"); setAfter("waiting"); }} />
      <Text style={styles.note}>Fires when: {copy.trigger}. The slide-up shows the next time they open the app, once. One ask per person per 90 days; closing it counts as "not now".</Text>
    </>}>
      <FairwayBackground>
        <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title={screen === "push" ? "Lock screen" : "Play"} tone="dark" /></SafeAreaView>
        {screen === "push" ? <View style={styles.push} accessibilityLabel={`Push notification: ${copy.pushTitle}. ${copy.pushBody}`}>
          <View style={styles.pushIcon}><Text style={styles.pushIconText}>B</Text></View>
          <View style={styles.pushText}>
            <View style={styles.pushTop}><Text style={styles.pushApp}>BALATA</Text><Text style={styles.pushNow}>now</Text></View>
            <Text style={styles.pushTitle}>{copy.pushTitle}</Text>
            <Text style={styles.pushBody}>{copy.pushBody}</Text>
          </View>
        </View> : after === "sent" ? <GoldBox style={styles.thanks}>
          <SymbolView name="checkmark.circle.fill" size={44} tintColor={colors.goldBright} />
          <Text style={styles.thanksTitle}>Thank you</Text>
          <Text style={styles.thanksBody}>We read every one. If we share yours, it will use the name you chose.</Text>
        </GoldBox> : after === "dismissed" ? <Text style={styles.pretend}>Closed: counts as "not now". It will not show again for 90 days. Tap "Open the app again" in SIM to replay.</Text> : null}
        {screen === "open" && after === "waiting" && <TestimonialSheet milestone={milestone} fullName="Cade Barone" onClose={() => setAfter("dismissed")} onSend={() => setAfter("sent")} />}
      </FairwayBackground>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: gutter },
  note: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, paddingTop: 4 },
  pretend: { color: colors.cream, fontFamily: fonts.regular, fontSize: 14, textAlign: "center", paddingHorizontal: gutter, marginTop: 20 },
  thanks: { marginHorizontal: gutter, marginTop: 12, padding: 24, alignItems: "center", gap: 10 },
  thanksTitle: { color: colors.cream, fontFamily: fonts.bold, fontSize: 26 },
  thanksBody: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, textAlign: "center" },
  push: { flexDirection: "row", gap: 12, marginHorizontal: gutter, marginTop: 24, padding: 14, borderRadius: 22, backgroundColor: "rgba(40,20,24,0.85)" },
  pushIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.page, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  pushIconText: { color: colors.goldBright, fontFamily: fonts.bold, fontSize: 20 },
  pushText: { flex: 1, gap: 2 },
  pushTop: { flexDirection: "row", justifyContent: "space-between" },
  pushApp: { color: colors.wizardMuted, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1 },
  pushNow: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 12 },
  pushTitle: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 },
  pushBody: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
});
