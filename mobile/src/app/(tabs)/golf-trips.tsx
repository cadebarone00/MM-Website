import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { AppState, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import { archiveEditions, cardEditionName, groupFolders, tripsPageFolders } from "@/lib/platform/tripFolders";
import type { TripCardOdds } from "@/lib/platform/tripCard";
import { infoFromOdds, type TripCardInfo } from "@/lib/platform/tripCardInfo";
import type { TripFinal } from "@/lib/platform/tripFinal";
import { TripCard } from "~/components/trips/TripCard.tsx";
import { TripArchive } from "~/components/trips/TripArchive.tsx";
import { TripInviteCard } from "~/components/trips/TripInviteCard.tsx";
import type { EventInvite } from "@/lib/platform/eventInvites";
import { JoinCodeCard } from "~/components/play/JoinCodeCard.tsx";
import { ActionBox } from "~/components/ActionBox.tsx";
import { TabTopBar } from "~/components/TabTopBar.tsx";
import { LivingLight } from "~/components/LivingLight.tsx";
import { GLOW_REACH_TABS } from "~/lib/glowField.ts";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiJson } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

type Load = { status: "loading" } | { status: "ok"; trips: GolfTripSummary[]; odds: Record<string, TripCardOdds>; info: Record<string, TripCardInfo>; final: Record<string, TripFinal> } | { status: "signed-out" } | { status: "error" };

/**
 * Golf Trips (website GolfTripsView; project_specs.md "Expo app Step 2", part 2a): Create · Join,
 * then one list of trips: live, upcoming, past (split by today in Chicago time with the shared splitGolfTrips; the flag
 * color says which, no headings). Pull down to refresh.
 */
export default function GolfTrips() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [joining, setJoining] = useState(false);
  const [invites, setInvites] = useState<EventInvite[]>([]);

  const fetchTrips = useCallback(async () => {
    // Trips waiting for me (owner 2026-12-19): imported trips sent to me and friends' trip invites, Join / Decline on top.
    void apiJson<{ invites?: EventInvite[] }>("/api/app/invites").then((r) => {
      if (r.ok && Array.isArray(r.body.invites)) setInvites(r.body.invites.filter((i) => i.kind === "trip"));
    });
    const reply = await apiJson<{ trips?: GolfTripSummary[]; cardOdds?: Record<string, TripCardOdds>; cardInfo?: Record<string, TripCardInfo>; cardFinal?: Record<string, TripFinal> }>("/api/golf-trips");
    if (reply.ok && Array.isArray(reply.body.trips)) setLoad({ status: "ok", trips: reply.body.trips, odds: reply.body.cardOdds ?? {}, info: reply.body.cardInfo ?? {}, final: reply.body.cardFinal ?? {} });
    else setLoad(!reply.ok && (reply.code === "unauthorized" || reply.code === "signed_out") ? { status: "signed-out" } : { status: "error" });
  }, []);
  // Live odds (saved on the server after every score): re-read every 15 s while this tab is on screen and the app is open.
  useFocusEffect(useCallback(() => {
    void fetchTrips();
    const timer = setInterval(() => { if (AppState.currentState === "active") void fetchTrips(); }, 60_000); // docs/architecture/scaling.md
    return () => clearInterval(timer);
  }, [fetchTrips]));
  const refresh = async () => { setRefreshing(true); await fetchTrips(); setRefreshing(false); };

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  // Trip folders (owner 2026-12-23): one card per folder wearing its front edition (live, else upcoming, else the latest
  // Final, which stays until the next edition or until it's deleted). The Archive holds every finished or deleted edition.
  const folders = load.status === "ok" ? tripsPageFolders(groupFolders(load.trips, today)) : [];
  const past = load.status === "ok" ? archiveEditions(load.trips, today) : [];
  const phaseOf = (trip: GolfTripSummary) => trip.endDate < today ? "past" as const : trip.startDate > today ? "upcoming" as const : "live" as const;

  return (
    <View style={styles.page} {...menuSwipe}>
      {/* Living light behind the top (owner 2026-12-21, docs/superpowers/specs/2026-12-21-living-light-design.md). */}
      <LivingLight reach={GLOW_REACH_TABS}>
      <TabTopBar clear menuOpen={menuOpen} onMenuChange={setMenuOpen} />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
        <View style={styles.actions}>
          <ActionBox icon="plus" label="Create" onPress={() => router.push("/trips/new")} />
          <ActionBox icon="link" label="Join" onPress={() => setJoining(true)} />
        </View>

        {load.status === "ok" ? (
          <>
            {/* Owner 2026-11-30: no Live / Upcoming headings, the flag's color says which. Owner 2026-12-19: past trips live in the Trip Archive. */}
            <View style={styles.group}>
              {invites.map((invite) => <TripInviteCard key={invite.inviteId} invite={invite} onAnswered={(tripId) => {
                setInvites((list) => list.filter((i) => i.inviteId !== invite.inviteId));
                void fetchTrips();
                if (tripId) router.push({ pathname: "/trips/[id]", params: { id: tripId, name: invite.name } });
              }} />)}
              {folders.map(({ folderId, folderName, front }) => {
                const trip = front!, phase = phaseOf(trip);
                return <TripCard key={folderId} trip={trip} phase={phase} title={folderName} edition={cardEditionName(trip, today)}
                  info={load.info[trip.id] ?? infoFromOdds(load.odds[trip.id])} final={phase === "past" ? load.final[trip.id] : undefined}
                  onPress={() => router.push({ pathname: "/trips/[id]", params: { id: trip.id, name: trip.name } })} />;
              })}
              {!folders.length && !invites.length && <Text style={styles.emptyText}>{past.length ? "No upcoming trips" : "No trips yet"}</Text>}
              {past.length > 0 && (
                <Pressable accessibilityRole="button" accessibilityLabel={`Trip Archive, ${past.length} trips`} onPress={() => setArchiveOpen(true)} style={({ pressed }) => [styles.archive, pressed && styles.pressed]}>
                  <SymbolView name="archivebox.fill" size={20} tintColor={colors.goldBright} />
                  <Text style={styles.archiveText}>Trip Archive</Text>
                  <Text style={styles.archiveCount}>{past.length}</Text>
                  <SymbolView name="chevron.right" size={14} tintColor={withAlpha(colors.cream, 0.6)} />
                </Pressable>
              )}
              <Pressable accessibilityRole="button" onPress={() => router.push("/trips/import")} hitSlop={8} style={styles.importLink}>
                <Text style={styles.headingAction}>Import past trip</Text>
              </Pressable>
            </View>
          </>
        ) : load.status === "loading" ? null : ( // Owner 2026-12-29: blank under Create · Join while the trips load in.
          <View>
            <Text style={styles.heading}>MY TRIPS</Text>
              <StateSlot height={60} tone="dark" state={load.status === "signed-out" ? { kind: "empty", message: "Log in to see your trips" }
                : { kind: "error", message: "We couldn't load your trips.", onRetry: () => { setLoad({ status: "loading" }); void fetchTrips(); } }} />
          </View>
        )}
      </ScrollView>
      </LivingLight>

      {load.status === "ok" && (
        <TripArchive visible={archiveOpen} trips={past} infoOf={trip => load.info[trip.id] ?? infoFromOdds(load.odds[trip.id])} finalOf={trip => load.final[trip.id]} onClose={() => setArchiveOpen(false)}
          onOpenTrip={trip => { setArchiveOpen(false); router.push({ pathname: "/trips/[id]", params: { id: trip.id, name: trip.name } }); }} />
      )}

      <Modal visible={joining} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setJoining(false)}>
        <View style={styles.sheet}>
          <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Join a Trip</Text></View>
          <JoinCodeCard kind="trip" onJoin={() => setJoining(false)} />
        </View>
      </Modal>
    </View>
  );
}

function Row({ icon, name, meta, value, arrow = false, onPress }: { icon: SymbolViewProps["name"]; name: string; meta?: string; value?: string; arrow?: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole={onPress ? "button" : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.iconBox}><SymbolView name={icon} size={17} tintColor={colors.page} /></View>
      <View style={styles.rowText}>
        <Text style={styles.rowName}>{name}</Text>
        {meta ? <Text style={styles.rowMeta}>{meta}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {arrow && <SymbolView name="chevron.right" size={14} tintColor={colors.inkMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 12 },
  title: { marginBottom: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: 36, letterSpacing: -1, color: colors.cream },
  actions: { flexDirection: "row", gap: 12 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  live: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, paddingVertical: 21, paddingHorizontal: 20, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.53), borderRadius: 20, backgroundColor: colors.darkBackground },
  liveText: { flex: 1, gap: 7 },
  liveTitle: { fontFamily: fonts.semibold, fontSize: 25, color: colors.avatarGold },
  liveDescription: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  heading: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: withAlpha(colors.cream, 0.8) },
  headingAction: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  group: { gap: 8, marginTop: 12 },
  archive: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, marginTop: 8, paddingHorizontal: 16, borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.4), backgroundColor: withAlpha(colors.white, 0.04) },
  archiveText: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  archiveCount: { fontFamily: fonts.semibold, fontSize: 15, color: withAlpha(colors.cream, 0.7) },
  importLink: { alignSelf: "flex-end", marginTop: 4 },
  tripRow: { minHeight: 64, justifyContent: "center", paddingVertical: 10 },
  emptyText: { color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  row: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingLeft: 16, paddingRight: 14 },
  rowPressed: { backgroundColor: "#faf7f2" },
  iconBox: { width: 34, height: 34, borderRadius: 9, borderWidth: 1.5, borderColor: withAlpha(colors.ink, 0.25), alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  rowName: { fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  rowMeta: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted, marginTop: 3 },
  rowValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.raised },
  sheet: { flex: 1, padding: gutter, gap: 16, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
});
