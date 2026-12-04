import { useCallback, useState, type ReactNode } from "react";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { roundStats } from "@/lib/profile/roundStats";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts } from "~/lib/theme.ts";

type Active = { id: string; name: string; place: string };
type Look = { status: "loading" } | { status: "active"; round: Active } | { status: "none" } | { status: "error" };

export function ActiveBoard({ header }: { header: ReactNode }) {
  const [look, setLook] = useState<Look>({ status: "loading" });
  const [profile, setProfile] = useState<ProfileModel | null>(null);
  const load = useCallback(async (live: () => boolean) => {
    const [mine, phone] = await Promise.all([apiJson<{ id?: string | null }>("/api/rounds/shared"), readPhoneRound()]);
    if (!live()) return;
    const phoneRound: Look | null = phone ? { status: "active", round: { id: "phone", name: phone.setup.course.name, place: phone.setup.course.place } } : null;
    if (!mine.ok) { setLook(phoneRound ?? { status: "error" }); return; }
    if (!mine.body.id) { setLook(phoneRound ?? { status: "none" }); return; }
    const id = mine.body.id;
    const detail = await apiJson<{ round?: { status: string; setup: { course: { name: string; place?: string } } } }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    if (!live()) return;
    if (!detail.ok || !detail.body.round) { setLook({ status: "error" }); return; }
    const round = detail.body.round;
    setLook(round.status === "live" ? { status: "active", round: { id, name: round.setup.course.name, place: round.setup.course.place ?? "" } } : { status: "none" });
  }, []);
  useFocusEffect(useCallback(() => {
    let live = true;
    setLook({ status: "loading" });
    void load(() => live);
    void apiGet<MyProfileReply>("/api/app/profile").then(reply => {
      if (live) setProfile(reply.ok && reply.data.page?.status === "ok" ? reply.data.page.profile : null);
    });
    return () => { live = false; };
  }, [load]));

  const rounds = profile?.rounds.status === "ok" ? profile.rounds.value : null;
  let average: number | null = null;
  try { average = rounds ? roundStats(rounds)?.average18 ?? null : null; } catch { average = null; }
  const handicap = profile?.modernStats?.handicapIndex;
  const disabled = look.status === "loading" || look.status === "error";
  const play = () => {
    if (look.status === "active") router.push({ pathname: "/rounds/[id]", params: { id: look.round.id } });
    else if (look.status === "none") router.push({ pathname: "/courses/search", params: { for: "play" } });
  };
  return (
    <View style={styles.board}>
      <GoldBox flushTop topGlow={false} outline="none">{header}<View style={styles.summary}>
        {/* Achievements comes later (owner 2026-11-29); Rounds holds its spot until then. */}
        {/* Handicap moved up here from the Play circle (owner 2026-11-30). */}
        {[["AVG Score", average === null ? "N/A" : average.toFixed(1)], ["Handicap", handicap == null ? "N/A" : formatHandicapIndex(handicap)], ["Rounds", rounds === null ? "N/A" : String(rounds.length)]].map(([label, value]) => (
          <View key={label} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>
        ))}
      </View></GoldBox>
      <GoldBox outline="none"><View style={styles.playContent}>
        <View style={styles.statsRow}><Pressable accessibilityRole="button" accessibilityLabel="View profile stats" onPress={() => router.push({ pathname: "/profile", params: { tab: "stats" } })} style={({ pressed }) => [styles.statsButton, pressed && styles.dim]}><SymbolView name="chart.bar" size={14} tintColor={colors.homeCream} /><Text style={styles.statsButtonText}>Stats</Text></Pressable></View>
      <View style={styles.playRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={look.status === "active" ? `Continue your round at ${look.round.name}` : "Play a round"} accessibilityState={{ disabled }} disabled={disabled} onPress={play} style={({ pressed }) => [styles.circle, (pressed || disabled) && styles.dim]}>
          <View style={styles.innerCircle}>
            <Text style={styles.playLabel}>{look.status === "active" ? "CONTINUE" : "PLAY"}</Text>
          </View>
        </Pressable>

      </View>
      {look.status === "loading" && <View style={styles.messageRow}><ActivityIndicator color={colors.boardGold} /><Text style={styles.message}>Looking For Your Round…</Text></View>}
      {look.status === "active" && <Text style={styles.message}>Keep playing {look.round.name}</Text>}
      {look.status === "error" && <Text style={styles.message}>Couldn&apos;t load your active round. <Text style={styles.link} accessibilityRole="button" onPress={() => { setLook({ status: "loading" }); void load(() => true); }}>Try again</Text></Text>}
      </View></GoldBox>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { marginBottom: 8, gap: 8 },
  summary: { flexDirection: "row", paddingTop: 4, paddingBottom: 16 }, // 12pt closer to the Balata header (owner 2026-11-30)
  // Same space above and below so the big circle sits in the middle of its box; Stats floats in the top-right corner.
  playContent: { paddingHorizontal: 18, paddingVertical: 20, gap: 14 },
  statsRow: { position: "absolute", top: 10, right: 18, zIndex: 1 },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statValue: { fontFamily: fonts.bold, fontSize: 25, color: colors.cream },
  statLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardGold },
  playRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18 },
  circle: { width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: colors.boardGold, padding: 7 },
  innerCircle: { flex: 1, borderRadius: 90, borderWidth: 1, borderColor: colors.boardGold, alignItems: "center", justifyContent: "center", gap: 5 },
  playLabel: { fontFamily: fonts.capsSemibold, fontSize: 13, letterSpacing: 2, color: colors.cream },
  statsButton: { flexDirection: "row", borderRadius: 20, borderWidth: 1, borderColor: colors.boardGold, alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4 },
  statsButtonText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.homeCream },
  dim: { opacity: 0.6 },
  messageRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  message: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, textAlign: "center" },
  link: { color: colors.boardLink, textDecorationLine: "underline" },
});

