import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import { tournamentPathFromLink, type PastTournament } from "@/lib/platform/pastTournaments";
import { TournamentHistory } from "~/components/tourneys/TournamentHistory.tsx";
import { TabTopBar } from "~/components/TabTopBar.tsx";
import { LivingLight } from "~/components/LivingLight.tsx";
import { GLOW_REACH_TABS } from "~/lib/glowField.ts";
import { CreateTournament } from "~/components/tourneys/CreateTournament.tsx";
import { ActionBox } from "~/components/ActionBox.tsx";
import { PublicTournaments } from "~/components/tourneys/PublicTournaments.tsx";
import { TournamentSheet } from "~/components/tourneys/TournamentSheet.tsx";
import { EventCard, type TripPhase } from "~/components/trips/TripCard.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet, shareUrl } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha, radius } from "~/lib/theme.ts";

type History = { signedIn: false } | { signedIn: true; ok: false } | { signedIn: true; ok: true; tournaments: PastTournament[] };
type Home = { past: History; codeTournaments: MyCodeTournament[] };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: Home };
type Item = { key: string; name: string; meta: string; phase: TripPhase; onPress: () => void };

/**
 * Tourneys: looks exactly like Golf Trips (owner 2026-12-12): Create · Join, then one list of my tourneys, live →
 * upcoming → past, no headings (the flag's color says which). Under the list, small links like Trips' "Import past
 * trip": Open a tournament link and Find public tournaments, each in the standard slide-up. Pull down to refresh.
 */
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
  const [linkOpen, setLinkOpen] = useState(false);
  const [publicOpen, setPublicOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  function openTournamentLink() {
    const path = tournamentPathFromLink(link, shareUrl("/"));
    if (!path) { setLinkError("That doesn't look like a tournament link."); return; }
    const year = Number(path.split("/")[3]);
    setLinkError(""); setLink(""); setLinkOpen(false);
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

  const today = new Date().toLocaleDateString("en-CA");
  const code = load.status === "ok" ? load.data.codeTournaments : [];
  const past = load.status === "ok" && load.data.past.signedIn && load.data.past.ok ? load.data.past.tournaments : [];
  const current = playing?.signedIn && playing.ok ? playing.tournaments : [];
  const codeItem = (t: MyCodeTournament, phase: TripPhase): Item => ({ key: t.id, name: t.name, meta: [courseDisplayName(t.course), t.firstDate].filter(Boolean).join(" · "), phase, onPress: () => setSheet({ visible: true, id: t.id }) });
  const pastItem = (t: PastTournament, phase: TripPhase): Item => ({ key: `${t.href}-${t.year}`, name: `${t.name} ${t.year}`, meta: [t.destination, t.startDate].filter(Boolean).join(" · "), phase, onPress: () => setHistory(t) });
  const live = code.filter((t) => t.status === "live");
  const items: Item[] = [
    ...live.filter((t) => !(t.firstDate && t.firstDate > today)).map((t) => codeItem(t, "live")),
    ...current.map((t) => pastItem(t, "live")),
    ...live.filter((t) => t.firstDate && t.firstDate > today).map((t) => codeItem(t, "upcoming")),
    ...code.filter((t) => t.status === "ended").map((t) => codeItem(t, "past")),
    ...past.map((t) => pastItem(t, "past")),
  ];
  // Couldn't read my older tournaments: say so under the list instead of hiding it.
  const note = load.status !== "ok" ? null
    : !load.data.past.signedIn ? "Sign in to see your past tournaments."
    : !load.data.past.ok || (playing?.signedIn && !playing.ok) ? "Some tournaments couldn't load. Pull down to try again." : null;

  return <View style={styles.page} {...menuSwipe}>
    {/* Living light behind the top (owner 2026-12-21, docs/superpowers/specs/2026-12-21-living-light-design.md). */}
    <LivingLight reach={GLOW_REACH_TABS}>
    <TabTopBar clear menuOpen={menuOpen} onMenuChange={setMenuOpen} />
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
      <View style={styles.actions}>
        <ActionBox icon="plus" label="Create" onPress={() => setCreating(true)} />
        <ActionBox icon="link" label="Join" onPress={() => setSheet({ visible: true, id: null })} />
      </View>
      {load.status === "ok" ? (
        <View style={styles.group}>
          {items.map((item) => <EventCard key={item.key} name={item.name} phase={item.phase} meta={item.meta} onPress={item.onPress} />)}
          {!items.length && <Text style={styles.emptyText}>No tourneys yet.</Text>}
          {note ? <Text style={styles.note}>{note}</Text> : null}
          <View style={styles.links}>
            <Pressable accessibilityRole="button" onPress={() => setPublicOpen(true)} hitSlop={8}><Text style={styles.headingAction}>Find public tournaments</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setLinkOpen(true)} hitSlop={8}><Text style={styles.headingAction}>Open a tournament link</Text></Pressable>
          </View>
        </View>
      ) : (
        <View>
          <Text style={styles.heading}>MY TOURNEYS</Text>
          <StateSlot height={60} tone="dark" state={load.status === "loading" ? { kind: "loading" }
            : { kind: "error", message: load.message, onRetry: () => { setLoad({ status: "loading" }); void fetchHome(); } }} />
        </View>
      )}
    </ScrollView>
    </LivingLight>
    {linkOpen ? (
      <SlideUp onClose={() => { setLinkOpen(false); setLinkError(""); }}>
        <View style={styles.sheetBody}>
          <Text style={styles.sheetTitle} accessibilityRole="header">Open a tournament page</Text>
          <TextInput accessibilityLabel="Tournament page link" value={link} onChangeText={value => { setLink(value); setLinkError(""); }} autoCapitalize="none" autoCorrect={false} placeholder="Paste a tournament link" style={styles.linkInput} onSubmitEditing={openTournamentLink} />
          <Pressable accessibilityRole="button" onPress={openTournamentLink} style={styles.join}><Text style={styles.joinText}>Open tournament page</Text></Pressable>
          {linkError ? <Text accessibilityRole="alert" style={styles.linkError}>{linkError}</Text> : null}
        </View>
      </SlideUp>
    ) : null}
    {publicOpen ? (
      <SlideUp onClose={() => setPublicOpen(false)}>
        <Text style={[styles.sheetTitle, styles.sheetTitlePad]} accessibilityRole="header">Public tournaments</Text>
        <ScrollView contentContainerStyle={styles.publicList}><PublicTournaments /></ScrollView>
      </SlideUp>
    ) : null}
    <TournamentHistory item={history} close={() => setHistory(null)} />
    <CreateTournament visible={creating} close={() => { setCreating(false); void fetchHome(); }} onOpen={id => setSheet({ visible: true, id })} />
    <TournamentSheet visible={sheet.visible} selectedId={sheet.id} joinCode={sheet.code ?? null} onClose={() => { setSheet({ visible: false, id: null }); void fetchHome(); }} />
  </View>;
}

// Same as Golf Trips (app/(tabs)/golf-trips.tsx), plus the link sheet's field and button.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 48, gap: 12 },
  actions: { flexDirection: "row", gap: 12 },
  heading: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: withAlpha(colors.cream, 0.8) },
  headingAction: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  group: { gap: 8, marginTop: 12 },
  links: { flexDirection: "row", justifyContent: "space-between", gap: 16, marginTop: 4 },
  emptyText: { color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  sheetBody: { paddingHorizontal: gutter, gap: 12 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetTitlePad: { paddingHorizontal: gutter, paddingBottom: 8 },
  publicList: { paddingHorizontal: gutter, paddingBottom: 96 },
  join: { borderWidth: 1, borderColor: colors.avatarGold, borderRadius: radius.card, padding: 16, alignItems: "center" },
  joinText: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  linkInput: { backgroundColor: colors.white, color: colors.page, borderRadius: radius.control, padding: 12 },
  linkError: { color: colors.errorOnMaroon, fontFamily: fonts.regular, fontSize: 15 },
});
