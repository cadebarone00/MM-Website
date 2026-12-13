import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "~/components/PageHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { apiJson } from "~/lib/api.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Scheduled = { id: string; scheduledAt: string; course: string | null; joinedNames?: string[]; invitedCount?: number };
type Invitation = { id: string; hostName: string; status: string; roundStatus: string; scheduledAt: string | null; course: string | null; joinedNames?: string[] };
type Round = Scheduled & { host: boolean; hostName?: string };

export default function PlayScreen() {
  useLightStatusBar();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [invites, setInvites] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useFocusEffect(useCallback(() => {
    let mounted = true;
    setLoading(true);
    void Promise.all([
      apiJson<{ id?: string | null }>("/api/rounds/shared"), readPhoneRound(),
      apiJson<{ upcoming?: Scheduled[]; invitations?: Invitation[] }>("/api/app/play-lobby"),
      apiJson<{ invites?: unknown[] }>("/api/rounds/invites"),
    ]).then(([live, phone, saved, liveInvites]) => {
      if (!mounted) return;
      setActiveId(live.ok && live.body.id ? live.body.id : phone ? "phone" : null);
      if (saved.ok) {
        const invitations = saved.body.invitations ?? [];
        setRounds([
          ...(saved.body.upcoming ?? []).map(item => ({ ...item, host: true })),
          ...invitations.filter(item => item.status === "joined" && item.roundStatus === "open" && item.scheduledAt).map(item => ({ id: item.id, scheduledAt: item.scheduledAt!, course: item.course, joinedNames: item.joinedNames, host: false, hostName: item.hostName })),
        ].filter(item => Number.isFinite(Date.parse(item.scheduledAt))).sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt)));
        setInvites(invitations.filter(item => item.status === "invited").length + (liveInvites.ok ? (liveInvites.body.invites?.length ?? 0) : 0));
      }
      setError(!saved.ok || !live.ok || !liveInvites.ok);
      setLoading(false);
    }).catch(() => { if (mounted) { setError(true); setLoading(false); } });
    return () => { mounted = false; };
  }, [refresh]));

  const openRound = (round: Round) => round.host
    ? router.push({ pathname: "/rounds/new", params: { lobbyId: round.id } })
    : router.push("/invites");
  const next = rounds.find(round => Date.parse(round.scheduledAt) >= Date.now());
  const date = (value: string) => new Date(value).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  return <SafeAreaView style={styles.page} edges={["top"]}>
    <View style={styles.header}><PageHeader title="Play" back tone="dark" /></View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>YOUR GAME, YOUR GROUP</Text>
      <Text style={styles.title}>Ready to play?</Text>
      <Text style={styles.subtitle}>Set up a round or pick up where you left off.</Text>
      <Pressable accessibilityRole="button" style={({ pressed }) => [styles.create, pressed && styles.pressed]} onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push("/rounds/new"); }}>
        <Text style={styles.createText}>Create Round</Text><Text style={styles.createArrow}>＋</Text>
      </Pressable>
      {loading ? <ActivityIndicator color={colors.goldBright} style={styles.loading} /> : <>
        {error && <Pressable accessibilityRole="button" onPress={() => setRefresh(value => value + 1)} style={styles.notice}><Text style={styles.muted}>Some rounds couldn’t be loaded. Tap to try again.</Text></Pressable>}
        {activeId ? <Pressable accessibilityRole="button" style={styles.featured} onPress={() => router.push({ pathname: "/rounds/[id]", params: { id: activeId } })}>
          <Text style={styles.kicker}>IN PROGRESS</Text><Text style={styles.cardTitle}>Continue your round</Text><Text style={styles.cardLink}>Open scorecard  ›</Text>
        </Pressable> : next ? <Pressable accessibilityRole="button" style={styles.featured} onPress={() => openRound(next)}>
          <Text style={styles.kicker}>YOUR NEXT ROUND</Text><Text style={styles.cardTitle}>{next.course ?? "Upcoming round"}</Text><Text style={styles.cardDetail}>{date(next.scheduledAt)}</Text><Text style={styles.cardLink}>View round  ›</Text>
        </Pressable> : null}
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>My Rounds</Text><Pressable accessibilityRole="button" onPress={() => router.push("/invites")}><Text style={styles.cardLink}>Invites{invites ? ` (${invites})` : ""}  ›</Text></Pressable></View>
        {rounds.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>Your rounds belong here</Text><Text style={styles.muted}>Create a round or accept an invitation to get started.</Text></View> : rounds.map(round => <Pressable accessibilityRole="button" key={round.id} onPress={() => openRound(round)} style={styles.round}>
          <View style={styles.roundBody}><Text style={styles.roundTitle}>{round.course ?? "Round"}</Text><Text style={styles.muted}>{date(round.scheduledAt)}{Date.parse(round.scheduledAt) < Date.now() ? " · Past" : ""}</Text><Text style={styles.players}>{[round.host ? "You (host)" : `${round.hostName ?? "Player"} (host)`, ...(round.joinedNames ?? [])].join(", ")}{round.host && round.invitedCount ? ` · ${round.invitedCount} invited` : ""}</Text></View><Text style={styles.chevron}>›</Text>
        </Pressable>)}
      </>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground }, header: { paddingHorizontal: gutter }, content: { paddingHorizontal: gutter, paddingTop: 22, paddingBottom: 48, gap: 12 },
  eyebrow: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 32 }, subtitle: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15, marginTop: -8 },
  create: { marginTop: 12, minHeight: 56, borderRadius: 14, paddingHorizontal: 20, backgroundColor: colors.goldBright, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, createText: { color: colors.maroon950, fontFamily: fonts.bold, fontSize: 17 }, createArrow: { color: colors.maroon950, fontSize: 26 }, pressed: { opacity: 0.8 },
  loading: { marginTop: 28 }, notice: { paddingVertical: 10 }, featured: { marginTop: 12, padding: 20, borderRadius: 18, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine, gap: 6 }, kicker: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.4 }, cardTitle: { color: colors.cream, fontFamily: fonts.bold, fontSize: 22 }, cardDetail: { color: colors.cream, fontFamily: fonts.regular, fontSize: 14 }, cardLink: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 14 },
  sectionHeader: { marginTop: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, sectionTitle: { color: colors.cream, fontFamily: fonts.bold, fontSize: 21 }, empty: { paddingVertical: 20, gap: 5 }, emptyTitle: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 14 }, round: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 14, backgroundColor: colors.wizardFill, borderWidth: 1, borderColor: colors.wizardLine }, roundBody: { flex: 1, gap: 4 }, roundTitle: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 17 }, players: { color: colors.cream, fontFamily: fonts.regular, fontSize: 13 }, chevron: { color: colors.goldBright, fontSize: 26, paddingLeft: 10 },
});
