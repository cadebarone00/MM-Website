import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { DmPerson } from "@/lib/platform/directMessages";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchNote, SearchRow } from "~/components/Search.tsx";
import { apiJson } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/** Settings → Blocked golfers (spec "Feature: Messages", 2026-12-01): everyone I've blocked, with Unblock. */
export default function BlockedGolfers() {
  useLightStatusBar();
  const [blocked, setBlocked] = useState<DmPerson[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let live = true;
    apiJson<{ blocked?: DmPerson[] }>("/api/app/messages/blocked").then((reply) => {
      if (!live) return;
      if (reply.ok) setBlocked(Array.isArray(reply.body.blocked) ? reply.body.blocked : []); else setProblem(reply.error);
    });
    return () => { live = false; };
  }, []));

  async function unblock(person: DmPerson) {
    setBusy(person.id);
    setProblem(null);
    const reply = await apiJson(`/api/app/messages/${encodeURIComponent(person.id)}/action`, { method: "POST", body: { action: "unblock" } });
    setBusy(null);
    if (reply.ok) setBlocked((list) => (list ?? []).filter((p) => p.id !== person.id)); else setProblem(reply.error || "Couldn't unblock. Try again.");
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <SymbolView name="arrow.left" size={20} tintColor={colors.cream} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">Blocked golfers</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
        {blocked === null ? null : blocked.length === 0 ? <SearchNote>You haven't blocked anyone.</SearchNote>
          : blocked.map((p) => (
            <SearchRow key={p.id} title={p.name} subtitle={p.username ? `@${p.username}` : undefined} person={{ name: p.name, photoUrl: p.photoUrl }}
              end={<Pressable accessibilityRole="button" accessibilityLabel={`Unblock ${p.name}`} disabled={busy === p.id} onPress={() => void unblock(p)} style={styles.unblock}>
                <Text style={styles.unblockText}>Unblock</Text>
              </Pressable>} />
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 8 },
  problem: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
  unblock: { minHeight: 36, minWidth: 84, borderRadius: 10, borderWidth: 1, borderColor: colors.searchFaint, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  unblockText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
});
