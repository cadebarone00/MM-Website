import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { headToHead } from "@/lib/profile/headToHead";
import { roundStats, type RoundStats } from "@/lib/profile/roundStats";
import { PageHeader } from "~/components/PageHeader.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

type Them = { status: "ok"; name: string; stats: RoundStats | null } | { status: "private" | "not_found" | "error" };
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Head to Head (owner 2026-12-02): someone's profile → Compare. Every stat we can compare, me on the left and them on
 * the right; the better number is green, the worse red (lib/profile/headToHead.ts).
 */
export default function HeadToHead() {
  useLightStatusBar();
  const { username } = useLocalSearchParams<{ username: string }>();
  const [mine, setMine] = useState<RoundStats | null | undefined>(undefined);
  const [them, setThem] = useState<Them | null>(null);

  useEffect(() => {
    apiGet<MyProfileReply>("/api/app/profile").then((r) => {
      const rounds = r.ok && r.data?.page?.status === "ok" && r.data.page.profile.rounds.status === "ok" ? r.data.page.profile.rounds.value : [];
      try { setMine(rounds.length ? roundStats(rounds) : null); } catch { setMine(null); }
    });
    apiJson<{ result?: { status: string; person?: { name: string }; stats?: RoundStats | null } }>(`/api/profile/compare?u=${encodeURIComponent(username)}`).then((r) => {
      const result = r.ok ? r.body.result : undefined;
      if (result?.status === "ok" && result.person) setThem({ status: "ok", name: result.person.name, stats: result.stats ?? null });
      else setThem({ status: result?.status === "private" ? "private" : result?.status === "not_found" ? "not_found" : "error" });
    });
  }, [username]);

  const rows = useMemo(() => (them?.status === "ok" && mine !== undefined ? headToHead(mine, them.stats) : []), [mine, them]);
  const theirName = them?.status === "ok" ? firstName(them.name) : username;

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Head to Head" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.content}>
        {!them || mine === undefined ? <ActivityIndicator color={colors.goldBright} style={styles.loading} />
          : them.status !== "ok" ? <Text style={styles.note}>{them.status === "private" ? "Their profile is private." : them.status === "not_found" ? "Player not found." : "Couldn't load. Try again."}</Text>
          : !rows.length ? <Text style={styles.note}>No stats to compare yet.</Text>
          : (
            <GoldBox outline="none" style={styles.card}>
              <View style={styles.row}>
                <Text style={[styles.who, styles.left]}>You</Text>
                <View style={styles.flex} />
                <Text style={[styles.who, styles.right]} numberOfLines={1}>{theirName}</Text>
              </View>
              {rows.map((row) => (
                <View key={row.key} style={[styles.row, styles.line]} accessibilityLabel={`${row.label}: you ${row.mine}, ${theirName} ${row.theirs}`}>
                  <Text style={[styles.value, styles.left, row.better === "mine" && styles.better, row.better === "theirs" && styles.worse]}>{row.mine}</Text>
                  <Text style={styles.label}>{row.label}</Text>
                  <Text style={[styles.value, styles.right, row.better === "theirs" && styles.better, row.better === "mine" && styles.worse]}>{row.theirs}</Text>
                </View>
              ))}
            </GoldBox>
          )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 120, paddingTop: 8 },
  loading: { marginTop: 40 },
  note: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
  card: { padding: 16 },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center" },
  line: { paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.cream, 0.15) },
  who: { width: 90, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, color: colors.avatarGold, paddingBottom: 8 },
  left: { textAlign: "left" },
  right: { textAlign: "right" },
  label: { flex: 1, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  value: { width: 90, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  better: { color: colors.tripPlayInk },
  worse: { color: colors.tripSit },
});
