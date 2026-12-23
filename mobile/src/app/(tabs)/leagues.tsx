import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { leagueSection, type MyLeague } from "@/lib/platform/leagues";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { ActionBox } from "~/components/ActionBox.tsx";
import { TabTopBar } from "~/components/TabTopBar.tsx";
import { LivingLight } from "~/components/LivingLight.tsx";
import { GLOW_REACH_TABS } from "~/lib/glowField.ts";
import { StateSlot } from "~/components/StateSlot.tsx";
import { EventCard, type TripPhase } from "~/components/trips/TripCard.tsx";
import { apiJson } from "~/lib/api.ts";
import { dayLabel, playersText } from "~/lib/leaguesUi.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

type Load = { status: "loading" } | { status: "ok"; leagues: MyLeague[] } | { status: "error"; message: string };
const PHASE: Record<ReturnType<typeof leagueSection>, TripPhase> = { Live: "live", Upcoming: "upcoming", Past: "past" };
const ORDER: TripPhase[] = ["live", "upcoming", "past"];

/**
 * Leagues (website LeaguesHome; project_specs.md "Expo app Step 5", part 5a): looks exactly like Golf Trips (owner
 * 2026-12-12): Create · Join with a code, then one list of my leagues, live → upcoming → past (split with the shared
 * leagueSection), no headings: the flag's color says which. Pull down to refresh.
 */
export default function Leagues() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const [joining, setJoining] = useState(false);

  const fetchLeagues = useCallback(async () => {
    const r = await apiJson<{ leagues?: MyLeague[] }>("/api/leagues", { messages: { signed_out: "Log in to see your leagues.", not_installed: "Leagues aren't set up in the database yet." } });
    if (r.ok && Array.isArray(r.body.leagues)) setLoad({ status: "ok", leagues: r.body.leagues });
    else setLoad({ status: "error", message: r.ok ? "Couldn't load your leagues. Try again." : r.error });
  }, []);
  useFocusEffect(useCallback(() => { void fetchLeagues(); }, [fetchLeagues]));
  const refresh = async () => { setRefreshing(true); await fetchLeagues(); setRefreshing(false); };
  const today = new Date().toLocaleDateString("en-CA");
  const list = load.status === "ok"
    ? load.leagues.map((l) => [l, PHASE[leagueSection(l, today)]] as const).sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]))
    : [];

  return (
    <View style={styles.page} {...menuSwipe}>
      {/* Living light behind the top (owner 2026-12-21, docs/superpowers/specs/2026-12-21-living-light-design.md). */}
      <LivingLight reach={GLOW_REACH_TABS}>
      <TabTopBar clear menuOpen={menuOpen} onMenuChange={setMenuOpen} />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
        <View style={styles.actions}>
          <ActionBox icon="plus" label="Create" onPress={() => router.push("/leagues/new")} />
          <ActionBox icon="link" label="Join" onPress={() => setJoining(true)} />
        </View>

        {load.status === "ok" ? (
          <View style={styles.group}>
            {list.map(([l, phase]) => (
              <EventCard key={l.id} name={l.name} phase={phase} meta={`${courseDisplayName(l.course)} · ${dayLabel(l.date)}`} count={String(l.playerCount)} countLabel={playersText(l.playerCount)}
                onPress={() => router.push({ pathname: "/leagues/[id]", params: { id: l.id } })} />
            ))}
            {!list.length && <Text style={styles.emptyText}>No leagues yet.</Text>}
          </View>
        ) : (
          <View>
            <Text style={styles.heading}>MY LEAGUES</Text>
            <StateSlot height={60} tone="dark" state={load.status === "loading" ? { kind: "loading" }
              : { kind: "error", message: load.message, onRetry: () => { setLoad({ status: "loading" }); void fetchLeagues(); } }} />
          </View>
        )}
      </ScrollView>
      </LivingLight>

      <Modal visible={joining} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setJoining(false)}>
        <View style={styles.sheet}>
          <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Join a League</Text></View>
          <JoinCodeCard kind="league" onJoin={() => setJoining(false)} />
        </View>
      </Modal>
    </View>
  );
}

// Same as Golf Trips (app/(tabs)/golf-trips.tsx).
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 12 },
  actions: { flexDirection: "row", gap: 12 },
  heading: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: withAlpha(colors.cream, 0.8) },
  group: { gap: 8, marginTop: 12 },
  emptyText: { color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  sheet: { flex: 1, padding: gutter, gap: 16, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
});
