import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
﻿import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import { tournamentPathFromLink, type PastTournament } from "@/lib/platform/pastTournaments";
import { TournamentHistory } from "~/components/tourneys/TournamentHistory.tsx";
import { AppHeader } from "~/components/AppHeader.tsx";
import { CreateTournament } from "~/components/tourneys/CreateTournament.tsx";
import { ActionBox } from "~/components/ActionBox.tsx";
import { PublicTournaments } from "~/components/tourneys/PublicTournaments.tsx";
import { TournamentSheet } from "~/components/tourneys/TournamentSheet.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet, shareUrl } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type History = { signedIn: false } | { signedIn: true; ok: false } | { signedIn: true; ok: true; tournaments: PastTournament[] };
type Home = { past: History; codeTournaments: MyCodeTournament[] };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: Home };

export default function Tourneys() {
  useLightStatusBar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), !menuOpen);
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [sheet, setSheet] = useState<{ visible: boolean; id: string | null; code?: string | null }>({ visible: false, id: null });
  // An accepted friend invite (Invites page) opens that tourney: /tourneys?open=<id> (spec "Invite friends …").
  const { open: openId, code: scannedCode } = useLocalSearchParams<{ open?: string; code?: string }>();
  useEffect(() => {
    if (!openId) return;
    setSheet({ visible: true, id: openId });
    router.setParams({ open: undefined });
  }, [openId]);
  // A scanned tourney QR (spec "QR Invites" 2026-12-08): /tourneys?code=<code> opens Join at that tourney.
  useEffect(() => {
    if (!scannedCode) return;
    setSheet({ visible: true, id: null, code: scannedCode });
    router.setParams({ code: undefined });
  }, [scannedCode]);
  const [history, setHistory] = useState<PastTournament | null>(null);
  const [playing, setPlaying] = useState<History | null>(null);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  function openTournamentLink() {
    const path = tournamentPathFromLink(link, shareUrl("/"));
    if (!path) { setLinkError("That doesn't look like a tournament link."); return; }
    const year = Number(path.split("/")[3]);
    setLinkError(""); setLink("");
    setHistory({ name: "Tournament", year, destination: null, startDate: null, endDate: null, href: path });
  }
  const fetchHome = useCallback(async () => {
    const result = await apiGet<Home>("/api/app/tourneys?view=join");
    setLoad(result.ok ? { status: "ok", data: result.data } : { status: "error", message: result.error });
    const mine = await apiGet<History>("/api/app/tourneys?view=mine");
    setPlaying(mine.ok ? mine.data : { signedIn: true, ok: false });
  }, []);
  useFocusEffect(useCallback(() => { void fetchHome(); }, [fetchHome]));
  const refresh = async () => { setRefreshing(true); await fetchHome(); setRefreshing(false); };
  const current = load.status === "ok" ? load.data.codeTournaments.filter(t => t.status === "live") : [];
  const ended = load.status === "ok" ? load.data.codeTournaments.filter(t => t.status === "ended") : [];
  return <SafeAreaView style={styles.page} edges={["top"]} {...menuSwipe}>
    <AppHeader menuOpen={menuOpen} onMenuChange={setMenuOpen} />
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
      <View style={styles.actions}>
        <ActionBox icon="plus" label="Create" onPress={() => setCreating(true)} />
        <ActionBox icon="link" label="Join" onPress={() => setSheet({ visible: true, id: null })} />
      </View>
      <Text style={styles.linkLabel}>Open a tournament page</Text>
      <TextInput accessibilityLabel="Tournament page link" value={link} onChangeText={value => { setLink(value); setLinkError(""); }} autoCapitalize="none" autoCorrect={false} placeholder="Paste a tournament link" style={styles.linkInput} onSubmitEditing={openTournamentLink} />
      <Pressable accessibilityRole="button" onPress={openTournamentLink} style={styles.join}><Text style={styles.joinText}>Open tournament page</Text></Pressable>
      {linkError ? <Text accessibilityRole="alert" style={styles.linkError}>{linkError}</Text> : null}
      <PublicTournaments />
      {load.status !== "ok" ? <View style={styles.card}><StateSlot height={80} state={load.status === "loading" ? { kind: "loading" } : { kind: "error", message: load.message, onRetry: () => { setLoad({ status: "loading" }); void fetchHome(); } }} /></View> : <>
        <Text style={styles.heading}>CURRENT</Text>
        <View>{current.map(t => <Row onPress={() => setSheet({ visible: true, id: t.id })} key={t.id} name={t.name} detail={[t.course, t.firstDate].filter(Boolean).join(" · ")} />)}{playing?.signedIn && playing.ok && playing.tournaments.map(t => <Row key={`${t.href}-${t.year}`} name={`${t.name} ${t.year}`} detail={[t.destination, t.startDate].filter(Boolean).join(" · ")} onPress={() => setHistory(t)} />)}{playing?.signedIn && !playing.ok && <Text style={styles.empty}>Could not load your current tournaments. Pull down to retry.</Text>}{!current.length && playing?.signedIn && playing.ok && !playing.tournaments.length && <Text style={styles.empty}>No current tournaments.</Text>}</View>
        <Text style={styles.heading}>PAST TOURNAMENTS</Text>
        <View>
          {ended.map(t => <Row onPress={() => setSheet({ visible: true, id: t.id })} key={t.id} name={t.name} detail={[t.course, t.firstDate].filter(Boolean).join(" · ")} />)}
          {!load.data.past.signedIn ? <Text style={styles.empty}>Sign in to see your past tournaments.</Text> : !load.data.past.ok ? <Text style={styles.empty}>We couldn't load your past tournaments. Pull down to try again.</Text> : <>
            {load.data.past.tournaments.map(t => <Row key={`${t.href}-${t.year}`} name={`${t.name} ${t.year}`} detail={[t.destination, t.startDate].filter(Boolean).join(" · ")} onPress={() => setHistory(t)} />)}
            {!ended.length && !load.data.past.tournaments.length && <Text style={styles.empty}>No past tournaments yet.</Text>}
          </>}
        </View>
      </>}
    </ScrollView>
    <TournamentHistory item={history} close={() => setHistory(null)} />
    <CreateTournament visible={creating} close={() => { setCreating(false); void fetchHome(); }} onOpen={id => setSheet({ visible: true, id })} />
    <TournamentSheet visible={sheet.visible} selectedId={sheet.id} joinCode={sheet.code ?? null} onClose={() => { setSheet({ visible: false, id: null }); void fetchHome(); }} />
  </SafeAreaView>;
}
function Row({ name, detail, onPress }: { name: string; detail: string; onPress?: () => void }) {
  return <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} style={styles.row}><Text style={styles.name}>{name}</Text>{detail ? <Text style={styles.detail}>{detail}</Text> : null}</Pressable>;
}
const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 12 },
  join: { borderWidth: 1, borderColor: colors.avatarGold, borderRadius: 16, padding: 16, alignItems: "center" },
  joinText: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  linkLabel: { fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  linkInput: { backgroundColor: colors.white, color: colors.maroon900, borderRadius: 12, padding: 12 },
  linkError: { color: colors.errorOnMaroon, fontFamily: fonts.regular, fontSize: 15 },
  page: { flex: 1, backgroundColor: colors.darkBackground },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 12 },
  title: { marginBottom: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: 36, letterSpacing: -1, color: colors.cream },
  heading: { marginTop: 18, paddingHorizontal: 4, fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1, color: colors.cream },
  card: { borderRadius: 20, backgroundColor: colors.white, overflow: "hidden" },
  row: { minHeight: 64, justifyContent: "center", paddingVertical: 10 },
  name: { fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  detail: { marginTop: 3, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  empty: { paddingVertical: 10, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
});
