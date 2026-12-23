import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Found = { tripId: string; name: string; year: number; spots: { id: string; name: string }[] };
const openTrip = (tripId: string, name?: string) => router.replace({ pathname: "/trips/[id]", params: { id: tripId, ...(name ? { name } : {}) } });

/**
 * Claim a past trip with its code (owner 2026-12-14): the trip, then "Which one is you?" from the spots nobody has
 * claimed. Claiming puts me in that spot and saves its rounds to my profile.
 */
export default function ClaimTrip() {
  useLightStatusBar();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void apiRaw<{ ok?: boolean; status?: string; error?: string } & Partial<Found>>("/api/golf-trips/claim", { method: "POST", body: { code } }).then((r) => {
      if (!live) return;
      if (r.body?.ok && r.body.status === "already_member" && r.body.tripId) { openTrip(r.body.tripId); return; }
      if (r.body?.ok && r.body.tripId) setFound({ tripId: r.body.tripId, name: r.body.name ?? "", year: r.body.year ?? 0, spots: r.body.spots ?? [] });
      else setError(r.body?.error ?? "Couldn't find that trip. Try again.");
    });
    return () => { live = false; };
  }, [code]);

  async function claim() {
    if (!found || !pick) return;
    setBusy(true);
    const r = await apiRaw<{ ok?: boolean; tripId?: string; error?: string }>("/api/golf-trips/claim", { method: "POST", body: { code, memberId: pick } });
    setBusy(false);
    if (r.body?.ok && r.body.tripId) openTrip(r.body.tripId, found.name);
    else setError(r.body?.error ?? "Couldn't join the trip. Try again.");
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}>
        <BackButton onPress={() => router.back()} label="Back" />
        <Text style={styles.headerTitle} accessibilityRole="header">Claim Trip</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {!found && !error && <ActivityIndicator color={colors.cream} style={{ marginTop: 40 }} />}
        {error && <GoldBox style={styles.card}><Text style={styles.muted}>{error}</Text></GoldBox>}
        {found && <>
          <GoldBox style={styles.card}>
            <Text style={styles.title}>{found.name}</Text>
            <Text style={styles.muted}>{found.year}</Text>
          </GoldBox>
          <Text style={styles.label}>Which One Is You?</Text>
          {found.spots.length === 0
            ? <GoldBox style={styles.card}><Text style={styles.muted}>Every spot has been claimed.</Text></GoldBox>
            : <GoldBox style={styles.card}>
                {found.spots.map((s) => <Pressable key={s.id} accessibilityRole="radio" accessibilityState={{ selected: pick === s.id }} onPress={() => setPick(s.id)}
                  style={[styles.row, pick === s.id && styles.rowOn]}>
                  <Text style={[styles.name, pick === s.id && styles.nameOn]} numberOfLines={1}>{s.name}</Text>
                </Pressable>)}
              </GoldBox>}
          <Pressable accessibilityRole="button" disabled={!pick || busy} onPress={() => void claim()} style={[styles.claim, (!pick || busy) && styles.dim]}>
            {busy ? <ActivityIndicator color={colors.darkBackground} /> : <Text style={styles.claimText}>Claim My Spot</Text>}
          </Pressable>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 16 },
  card: { padding: 12, gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  label: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.wizardMuted, textTransform: "uppercase" },
  row: { minHeight: minTap, justifyContent: "center", paddingHorizontal: 12, borderRadius: radius.control },
  rowOn: { backgroundColor: colors.goldBright },
  name: { fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  nameOn: { color: colors.darkBackground, fontFamily: fonts.bold },
  claim: { height: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  claimText: { fontFamily: fonts.bold, fontSize: 16, color: colors.darkBackground },
  dim: { opacity: 0.5 },
});
