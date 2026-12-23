import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { BackButton } from "~/components/BackButton.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { TripCard } from "~/components/trips/TripCard.tsx";
import { TripRecords } from "~/components/trips/TripRecords.tsx";
import { tripDateRange, type GolfTripSummary } from "@/lib/platform/golfTripCreate";
import { groupFolders } from "@/lib/platform/tripFolders";
import type { TripSeries } from "@/lib/platform/tripSeries";
import type { TripCardInfo } from "@/lib/platform/tripCardInfo";
import { seriesTeamRecord, type TripFinal } from "@/lib/platform/tripFinal";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Trip Archive (project_specs.md "Trips screen: Trip Archive", owner 2026-12-19): past trips, newest first. Same-name trips
 * across years sit in one stacked "series" card that opens to one row per year.
 */
export function TripArchive({ visible, trips, infoOf, finalOf, onOpenTrip, onClose }: {
  visible: boolean; trips: GolfTripSummary[]; infoOf: (trip: GolfTripSummary) => TripCardInfo | undefined;
  finalOf: (trip: GolfTripSummary) => TripFinal | undefined;
  onOpenTrip: (trip: GolfTripSummary) => void; onClose: () => void;
}) {
  // Trip folders (owner 2026-12-23): editions group by their real folder, not by matching names.
  const series = useMemo(() => groupFolders(trips, "9999-12-31").map((f): TripSeries => {
    const years = f.editions.map((t) => Number(t.startDate.slice(0, 4)));
    return { key: f.folderId, name: f.folderName, trips: f.editions, firstYear: Math.min(...years), lastYear: Math.max(...years) };
  }), [trips]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [records, setRecords] = useState(false);
  const open = series.find(s => s.key === openKey && s.trips.length > 1) ?? null;
  const close = () => { setOpenKey(null); onClose(); };
  const openTrip = (trip: GolfTripSummary) => { setOpenKey(null); onOpenTrip(trip); };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => open ? setOpenKey(null) : close()}>
      <FullScreenPage style={styles.page}>
        <View style={styles.top}>
          <BackButton onPress={() => open ? setOpenKey(null) : close()} />
          <View pointerEvents="none" style={styles.titleBox}>
            <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{open ? open.name : "Trip Archive"}</Text>
            {open && <Text style={styles.subtitle}>{yearSpan(open)}</Text>}
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.list}>
          {/* Records belong to the folder (owner 2026-12-20): each trip folder has its own. */}
          {open && (
            <Pressable accessibilityRole="button" onPress={() => setRecords(true)} style={({ pressed }) => [styles.records, pressed && styles.pressed]}>
              <SymbolView name="rosette" size={19} tintColor={colors.page} />
              <Text style={styles.recordsText}>Records</Text>
            </Pressable>
          )}
          {open ? open.trips.map(trip => (
            <View key={trip.id} style={styles.box}>
              <View style={styles.yearHead}>
                <Text style={styles.year}>{trip.startDate.slice(0, 4)}</Text>
                <Text style={styles.yearDates}>{tripDateRange(trip.startDate, trip.endDate)}</Text>
              </View>
              <TripCard trip={trip} phase="past" info={infoOf(trip)} final={finalOf(trip)} onPress={() => openTrip(trip)} />
            </View>
          )) : series.map(s => s.trips.length > 1
            ? <SeriesCard key={s.key} series={s} record={seriesTeamRecord(s.trips.map(finalOf))} onPress={() => setOpenKey(s.key)} />
            : <View key={s.key} style={styles.box}><TripCard trip={s.trips[0]} phase="past" info={infoOf(s.trips[0])} final={finalOf(s.trips[0])} onPress={() => openTrip(s.trips[0])} /></View>)}
          {!open && !series.length && <Text style={styles.empty}>No past trips</Text>}
        </ScrollView>
      </FullScreenPage>
      {open && <TripRecords visible={records} seriesKey={open.key} onClose={() => setRecords(false)} />}
    </Modal>
  );
}

function yearSpan(s: TripSeries): string {
  return s.firstYear === s.lastYear ? String(s.lastYear) : `${s.firstYear} – ${s.lastYear}`;
}

/** The "folder": a deck of cards, two edges peeking out under the top card. */
function SeriesCard({ series, record, onPress }: { series: TripSeries; record: ReturnType<typeof seriesTeamRecord>; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${series.name}, ${series.trips.length} trips${record ? `, ${record.names[0]} ${record.record} ${record.names[1]}` : ""}`} onPress={onPress}
      style={({ pressed }) => [styles.deck, pressed && styles.pressed]}>
      <View style={[styles.edge, styles.edgeBack]} />
      <View style={[styles.edge, styles.edgeMid]} />
      <View style={styles.deckTop}>
        <View style={styles.trophy}><SymbolView name="trophy.fill" size={18} tintColor={colors.goldBright} /></View>
        <View style={styles.deckText}>
          <Text style={styles.deckName} numberOfLines={1}>{series.name}</Text>
          <Text style={styles.deckMeta}>{yearSpan(series)}</Text>
          {record && (
            <View style={styles.record}>
              <Text style={styles.recordTeam} numberOfLines={1}>{record.names[0]}</Text>
              <Text style={styles.recordNum}>{record.record}</Text>
              <Text style={styles.recordTeam} numberOfLines={1}>{record.names[1]}</Text>
            </View>
          )}
        </View>
        <View style={styles.count}>
          <Text style={styles.countNum}>{series.trips.length}</Text>
          <Text style={styles.countLabel}>TRIPS</Text>
        </View>
        <SymbolView name="chevron.right" size={14} tintColor="rgba(251,248,241,0.6)" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  top: { flexDirection: "row", alignItems: "center", minHeight: 44, paddingHorizontal: gutter },
  titleBox: { position: "absolute", left: 64, right: 64, alignItems: "center" },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.7), marginTop: 1 },
  list: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 48, gap: 14 },
  records: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 50, borderRadius: radius.toast, backgroundColor: colors.goldBright },
  recordsText: { fontFamily: fonts.bold, fontSize: 18, color: colors.page },
  empty: { textAlign: "center", marginTop: 24, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  deck: { paddingBottom: 12 },
  edge: { position: "absolute", height: 20, borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.35), backgroundColor: colors.page },
  edgeBack: { left: 24, right: 24, bottom: 0, opacity: 0.55 },
  edgeMid: { left: 12, right: 12, bottom: 6, opacity: 0.8 },
  deckTop: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, paddingVertical: 14, paddingHorizontal: 16, borderRadius: radius.predict, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.6), backgroundColor: colors.page },
  trophy: { width: 38, height: 38, borderRadius: radius.close, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.gold, 0.14) },
  deckText: { flex: 1, minWidth: 0, gap: 2 },
  deckName: { fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  deckMeta: { fontFamily: fonts.regular, fontSize: 14, color: withAlpha(colors.cream, 0.7) },
  record: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  recordTeam: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  recordNum: { fontFamily: fonts.bold, fontSize: 17, fontVariant: ["tabular-nums"], color: colors.goldBright },
  count: { alignItems: "center", minWidth: 40 },
  countNum: { fontFamily: fonts.bold, fontSize: 22, color: colors.goldBright },
  countLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: withAlpha(colors.cream, 0.7) },
  // Each past trip in its own box (owner 2026-12-20), the same look as a series' top card.
  box: { paddingVertical: 6, paddingHorizontal: gutter, borderRadius: radius.predict, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.35), backgroundColor: colors.page },
  yearHead: { flexDirection: "row", alignItems: "baseline", gap: 10, paddingTop: 6, paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.gold, 0.35) },
  year: { fontFamily: fonts.bold, fontSize: 28, color: colors.goldBright },
  yearDates: { fontFamily: fonts.regular, fontSize: 14, color: withAlpha(colors.cream, 0.7) },
});
