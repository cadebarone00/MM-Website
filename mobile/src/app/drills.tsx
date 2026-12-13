import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { DRILL_SECTIONS, DRILLS } from "~/lib/drills.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Play home → Drills box (owner 2026-12-12; was in the ☰ menu): the library of mini games / drills, split into Long Game, Irons, Short Game
 * and Putting (owner 2026-12-12). One drill = one row in its section (lib/drills.ts); tapping it opens its start page
 * (drills/[id]).
 */
export default function Drills() {
  useLightStatusBar();
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Drills" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.content}>
        {DRILL_SECTIONS.map((title) => {
          const drills = DRILLS.filter((d) => d.section === title);
          return (
            <View key={title} style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">{title}</Text>
              {drills.length ? drills.map((d) => (
                <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={d.name} style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  onPress={() => { Haptics.selectionAsync().catch(() => {}); router.push({ pathname: "/drills/[id]", params: { id: d.id } }); }}>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{d.name}</Text>
                    <Text style={styles.quietRow} numberOfLines={1}>{d.summary}</Text>
                  </View>
                  <SymbolView name="chevron.right" size={15} tintColor={colors.searchMuted} />
                </Pressable>
              )) : <Text style={styles.quiet}>Coming soon.</Text>}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 120, paddingTop: 8 },
  section: { marginTop: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: "rgba(251,248,241,0.18)" },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  quiet: { marginTop: 6, fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
  row: { minHeight: 56, marginTop: 6, flexDirection: "row", alignItems: "center", gap: 12 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  quietRow: { marginTop: 2, fontFamily: fonts.regular, fontSize: 13, color: colors.searchMuted },
});
