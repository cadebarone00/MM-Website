import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { postedAgo } from "@/lib/feed/feedPosts";
import type { ActivityItem } from "@/lib/profile/myActivity";
import { PageHeader } from "~/components/PageHeader.tsx";
import { RoundSheet } from "~/components/profile/ProfileTabs.tsx";
import { apiJson } from "~/lib/api.ts";
import { markActivitySeen } from "~/lib/useActivityBadge.ts";
import type { ProfileHistoryRound } from "~/lib/profileTypes.ts";
import { ROUND_LETTER } from "~/lib/profileUi.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

const LETTER: Record<Exclude<ActivityItem["kind"], "round" | "friend" | "invite">, string> = { trip: "T", league: "L", tourney: "C" };

/** Play → menu → Activity box (owner 2026-12-02): what you've done, newest first. Minimal words; tap a row to open it. */
export default function YourActivity() {
  useLightStatusBar();
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [round, setRound] = useState<ProfileHistoryRound | null>(null);

  const load = useCallback(async () => {
    const reply = await apiJson<{ items?: ActivityItem[] }>("/api/app/activity");
    setFailed(!reply.ok);
    if (reply.ok) {
      const list = Array.isArray(reply.body.items) ? reply.body.items : [];
      setItems(list);
      void markActivitySeen(list); // clears the ☰ menu's Activity count
    }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const open = (item: ActivityItem) => {
    if (item.kind === "round") setRound(item.round);
    else if (item.kind === "invite") router.push({ pathname: "/join-invite", params: { kind: item.eventKind, id: item.inviteId } }); // the Join page
    else if (item.kind === "trip") router.push({ pathname: "/trips/[id]", params: { id: item.tripId } });
    else if (item.kind === "league") router.push({ pathname: "/leagues/[id]", params: { id: item.leagueId } });
    else if (item.kind === "tourney") router.navigate("/tourneys");
    else if (item.username) router.push({ pathname: "/profile/[username]", params: { username: item.username } });
  };
  const now = Date.now();

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Your Activity" back tone="dark" /></View>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.goldBright} />}>
        {items === null && !failed ? <Text style={styles.quiet}>Loading…</Text>
          : failed && !items?.length ? <Text style={styles.quiet}>Couldn&apos;t load.</Text>
          : !items?.length ? <Text style={styles.quiet}>Nothing yet.</Text>
          : items.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.label}: ${item.title}`} onPress={() => open(item)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <View style={styles.badge}>
                {item.kind === "friend" ? <SymbolView name="person.fill" size={14} tintColor={colors.avatarGold} />
                  : item.kind === "invite" ? <SymbolView name="envelope.fill" size={14} tintColor={colors.avatarGold} />
                  : <Text style={styles.badgeText}>{item.kind === "round" ? ROUND_LETTER[item.round.source]?.letter ?? "R" : LETTER[item.kind]}</Text>}
              </View>
              <View style={styles.flex}>
                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.label}>{item.label}</Text>
              </View>
              <Text style={styles.when}>{postedAgo(item.at, now)}</Text>
            </Pressable>
          ))}
      </ScrollView>
      {round && <RoundSheet round={round} name="Your Round" pair={undefined} canChange={false} onChanged={() => {}} onClose={() => setRound(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 120, paddingTop: 8 },
  quiet: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.cream, 0.15) },
  pressed: { opacity: 0.7 },
  badge: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.6), alignItems: "center", justifyContent: "center" },
  badgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.avatarGold },
  flex: { flex: 1 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  label: { marginTop: 2, fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.65) },
  when: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.cream, 0.62) },
});
