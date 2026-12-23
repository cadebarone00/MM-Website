import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { DEFAULT_FAIRWAY_TINT } from "~/lib/fairwayBackground.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** Dev only (Building blocks → Fairway Background, owner 2026-12-08): the moving fairway behind a sample card, with tint to try. */
export default function FairwayBackgroundSample() {
  const [tint, setTint] = useState(DEFAULT_FAIRWAY_TINT);
  return (
    <SimulatorShell ownsSafeArea title="Fairway Background" controls={(
      <SimRow label="Tint" items={[[0.25, "Light"], [DEFAULT_FAIRWAY_TINT, "Default"], [0.65, "Dark"]]} value={tint} onChange={setTint} />
    )}>
      <FairwayBackground tint={tint}>
        <SafeAreaView style={styles.page} edges={["top"]}>
          <View style={styles.gutter}><PageHeader title="Fairway Background" back tone="dark" /></View>
          <View style={styles.card}>
            <Text style={styles.title}>Sample card</Text>
            <Text style={styles.body}>The fairway plays slowly behind any page. It pauses when you leave and shows a still photo when Reduce Motion is on.</Text>
          </View>
        </SafeAreaView>
      </FairwayBackground>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  gutter: { paddingHorizontal: gutter },
  card: { marginHorizontal: gutter, marginTop: 24, padding: 20, borderRadius: radius.card, backgroundColor: "rgba(18,60,45,0.88)", borderWidth: 1, borderColor: colors.tripBorder },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.goldBright, marginBottom: 8 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.searchInk },
});
