import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Play → ☰ menu → Drills (owner 2026-12-10): the library of mini games / drills.
 * Empty for now: this page is the space each drill will be added to (one drill = one row here, its own page under drills/).
 */
export default function Drills() {
  useLightStatusBar();
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Drills" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.quiet}>Drills and mini games are coming soon.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 120, paddingTop: 8 },
  quiet: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
});
