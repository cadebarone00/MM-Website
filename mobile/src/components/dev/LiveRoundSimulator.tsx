import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { buildLiveRound, liveCard, sortCards, type LiveRoundKind } from "@/lib/platform/liveRounds";
import { KINDS, MODES, sample, type Mode } from "~/lib/liveRoundSamples.ts";
import { stripEventExtra } from "@/lib/platform/liveRoundWatch";
import { LiveRoundView } from "~/components/friends/LiveRoundView.tsx";
import { PlayingCard } from "~/components/friends/PlayingCard.tsx";
import { LiveRoundSheetView } from "~/components/friends/LiveRoundSheet.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { useRoundSettingsSheet } from "~/components/friends/RoundSettings.tsx";
import type { RoundSettings, RoundSettingsChange } from "@/lib/platform/liveRoundSettings";
import type { WatchState } from "~/lib/useWatchRound.ts";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { EditStatsPage } from "~/app/rounds/edit-stats.tsx";
import { SAMPLE_SCORING_COURSE, sampleStrokes } from "~/lib/scoringSamples.ts";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Building blocks → Friends' live rounds (spec 2026-12-06): the real Playing card and live round page on made-up rounds,
 * switched through each kind (Play / Trip / Tourney / League), each state (teeing off, mid-round, final, no yardages,
 * event hidden from a non-member) and the Playing tab (empty / two friends). The live round sheet (owner 2026-12-07)
 * opens for real in every state, and a pretend notification shows the tap flow: their profile, then the sheet slides
 * up. Nothing here talks to the server.
 */
type SheetState = "live" | "loading" | "notLive" | "cantView" | "refresh";
const SHEET_STATES: [SheetState, string][] = [["live", "Live"], ["refresh", "Can't refresh"], ["loading", "Loading"], ["notLive", "After the day"], ["cantView", "Can't view"]];


export function LiveRoundSimulator() {
  const [kind, setKind] = useState<LiveRoundKind>("play");
  const [mode, setMode] = useState<Mode>("mid");
  const [friends, setFriends] = useState<0 | 2>(2);
  const [sheetState, setSheetState] = useState<SheetState>("live");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileSheet, setProfileSheet] = useState(false);
  // My own round (owner 2026-12-08): the gear with Private round + Comments & reactions, saved here only.
  const [whose, setWhose] = useState<"friend" | "mine">("friend");
  const [mySettings, setMySettings] = useState<RoundSettings>({ private: false, engagementOn: true, strugglingOn: true });
  const [deleted, setDeleted] = useState(false);
  const pretendChange = (c: RoundSettingsChange) => {
    setMySettings((v) => ({ private: c.private ?? v.private, engagementOn: c.engagement ?? v.engagementOn, strugglingOn: c.struggling ?? v.strugglingOn }));
    if (c.deleteAll) setDeleted(true);
  };
  // Edit my stats after submit (owner 2026-12-10): a pretend submitted round with no stats; Save Stats saves here only.
  const [statsRound, setStatsRound] = useState<ProfileHistoryRound>(sampleSubmitted);
  const [editingStats, setEditingStats] = useState(false);
  const gear = useRoundSettingsSheet(whose === "mine" ? { value: mySettings, saving: false, problem: null, change: pretendChange, editStats: () => { setSheetOpen(false); setTimeout(() => setEditingStats(true), 350); } } : null);
  const round = buildLiveRound(sample(kind, mode));
  const shown = mode === "hidden" ? stripEventExtra(round, false) : round;
  // After the day (owner 2026-12-08): the round as its saved round — Final, still there with its comments.
  const watch: WatchState = sheetState === "loading" ? { status: "loading" } : sheetState === "notLive" ? { status: "live", round: { ...shown, status: "final", day: undefined }, problem: null }
    : sheetState === "cantView" ? { status: "error", message: "You can't view this round." }
    : { status: "live", round: shown, problem: sheetState === "refresh" ? "Can't refresh right now. Showing the last scores." : null };
  // The notification flow: land on their profile, then the live round slides up a moment later.
  const tapNotification = () => { setProfileOpen(true); setTimeout(() => setProfileSheet(true), 350); };
  const cards = sortCards([liveCard(buildLiveRound(sample("play", "mid"))), liveCard(buildLiveRound(sample("trip", "teeing", "Cam Latto", "p2")))]);
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Playing tab</Text>
      <Chips items={[[0, "No one playing"], [2, "Two friends"]]} value={friends} onChange={setFriends} />
      <View style={styles.page}>
        {friends === 0 ? <Text style={styles.note}>None of your friends are playing right now.</Text> : cards.map((c) => <PlayingCard key={c.player.profileId} card={c} onPress={() => undefined} />)}
      </View>
      <Text style={styles.title}>Live round page</Text>
      <Chips items={KINDS} value={kind} onChange={setKind} />
      <Chips items={MODES} value={mode} onChange={setMode} />
      <View style={styles.page}>
        <PlayingCard card={liveCard(shown)} onPress={() => setSheetOpen(true)} />
        <LiveRoundView round={shown} />
      </View>

      <Text style={styles.title}>Live round sheet</Text>
      <Text style={styles.hint}>Uses the kind and state picked above. Tap the card above or Slide up.</Text>
      <Chips items={SHEET_STATES} value={sheetState} onChange={setSheetState} />
      <Chips items={[["friend", "Friend's round"], ["mine", "My round (gear)"]]} value={whose} onChange={setWhose} />
      <Pressable accessibilityRole="button" onPress={() => setEditingStats(true)} style={styles.button}><Text style={styles.buttonText}>My round: Edit Stats</Text></Pressable>
      <Text style={styles.hint}>{`Pretend submitted round · holes with putts: ${statsRound.holes.filter((h) => h.putts !== null).length} of 18`}</Text>
      {whose === "mine" && <Text style={styles.hint}>{`Private: ${mySettings.private ? "on" : "off"} · Comments & reactions: ${mySettings.engagementOn ? "on" : "off"}${deleted ? " · all deleted" : ""}`}</Text>}
      <Pressable accessibilityRole="button" onPress={() => setSheetOpen(true)} style={styles.button}><Text style={styles.buttonText}>Slide up</Text></Pressable>

      <Text style={styles.title}>From a notification</Text>
      <Text style={styles.hint}>Tap it: their profile opens, then the live round slides up.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Cade Barone just teed off. Follow along" onPress={tapNotification} style={styles.notification}>
        <View style={styles.appIcon}><Text style={styles.appIconText}>B</Text></View>
        <View style={styles.notificationText}>
          <Text style={styles.notificationTitle}>Cade Barone just teed off</Text>
          <Text style={styles.notificationBody}>Follow along</Text>
        </View>
        <Text style={styles.notificationTime}>now</Text>
      </Pressable>

      <Modal visible={editingStats} animationType="slide" onRequestClose={() => setEditingStats(false)}>
        {editingStats && <EditStatsPage round={statsRound} onDone={() => setEditingStats(false)} save={async (stats) => {
          setStatsRound((r) => ({ ...r, holes: r.holes.map((h, i) => ({ ...h, putts: stats[i].putts, fairway: stats[i].fairway, green: stats[i].green, ...(stats[i].penalties ? { penalties: stats[i].penalties! } : {}) })) }));
          return null;
        }} />}
      </Modal>
      {sheetOpen && <LiveRoundSheetView state={watch} event={null} settingsButton={gear.settingsButton} innerSheet={gear.innerSheet} onClose={() => setSheetOpen(false)} />}
      <Modal visible={profileOpen} animationType="slide" onRequestClose={() => setProfileOpen(false)}>
        <SafeAreaView style={styles.profile}>
          <Pressable accessibilityRole="button" onPress={() => { setProfileSheet(false); setProfileOpen(false); }} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
          <View style={styles.profileHead}>
            <Pressable accessibilityRole="button" accessibilityLabel="Cade Barone is live. Follow their round" onPress={() => setProfileSheet(true)}>
              <View pointerEvents="none" style={styles.liveRing} />
              <Avatar name="Cade Barone" photoUrl={null} size={84} />
              <View pointerEvents="none" style={styles.liveBadge}><Text style={styles.liveBadgeText}>LIVE</Text></View>
            </Pressable>
            <Text style={styles.profileName}>Cade Barone</Text>
            <Text style={styles.profileUser}>@cadebarone</Text>
          </View>
          <Text style={styles.hintLight}>Pretend profile. Close the sheet and tap the photo to open it again.</Text>
          {profileSheet && <LiveRoundSheetView state={watch} event={null} onClose={() => setProfileSheet(false)} />}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function sampleSubmitted(): ProfileHistoryRound {
  const strokes = sampleStrokes("18", "all");
  const holes = SAMPLE_SCORING_COURSE.par.map((par, i) => ({ number: i + 1, par, strokes: strokes[i] ?? par, putts: null, fairway: null, green: null }));
  return { id: "personal:sim-stats", source: "personal", datePlayed: "2026-12-10", course: { ref: null, name: SAMPLE_SCORING_COURSE.name, place: SAMPLE_SCORING_COURSE.place },
    tee: null, holesPlayed: 18, format: "stroke", holes, total: holes.reduce((t, h) => t + h.strokes, 0), countsForHandicap: false, notCountedReason: null,
    differential: null, enteredBy: "player", status: "submitted" };
}

function Chips<T extends string | number>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.chips}>
      {items.map(([v, text]) => <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
        style={[styles.chip, v === value && styles.chipOn]}><Text style={[styles.chipText, v === value && styles.chipTextOn]}>{text}</Text></Pressable>)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  page: { padding: 16, borderRadius: radius.card, backgroundColor: colors.page },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.ink, opacity: 0.7 },
  button: { alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.page },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  notification: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.card, backgroundColor: colors.white, borderWidth: 1, borderColor: withAlpha(colors.black, 0.08) },
  appIcon: { width: 32, height: 32, borderRadius: radius.chip, alignItems: "center", justifyContent: "center", backgroundColor: colors.page },
  appIconText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  notificationText: { flex: 1 },
  notificationTitle: { fontFamily: fonts.semibold, fontSize: 15, color: "#151515" },
  notificationBody: { fontFamily: fonts.regular, fontSize: 14, color: "#4c4c4c" },
  notificationTime: { fontFamily: fonts.regular, fontSize: 12, color: "#4c4c4c", alignSelf: "flex-start" },
  profile: { flex: 1, backgroundColor: colors.page, paddingHorizontal: 16 },
  back: { paddingVertical: 10 },
  backText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  profileHead: { alignItems: "center", gap: 6, marginTop: 12 },
  profileName: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  profileUser: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  // Same live look as the real profile (ProfileHero, owner 2026-12-07).
  liveRing: { position: "absolute", top: -5, left: -5, right: -5, bottom: -5, borderRadius: 47, borderWidth: 3, borderColor: colors.liveRed },
  // 8px further right (owner 2026-12-07); fixed height + centered both ways so LIVE sits dead center in the box.
  liveBadge: { position: "absolute", right: -20, bottom: -4, height: 24, paddingHorizontal: 9, borderRadius: 7, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.liveRed, borderWidth: 2, borderColor: colors.page },
  // Centered for real (owner 2026-12-07): no lineHeight (a short one pushed the word to the top), so Spectral Bold's
  // natural 19.8pt line (1059 up / 463 down per 1000 at 13pt) fills the box's 20pt inside; its capitals (660 tall) then
  // sit 0.4pt above the middle, so a half-point nudge puts LIVE dead center. No letter spacing (it adds space after the
  // last letter and pulls the word left); no font padding (Android).
  liveBadgeText: { fontFamily: fonts.bold, fontSize: 13, textAlign: "center", includeFontPadding: false, textAlignVertical: "center", color: colors.cream,
    transform: [{ translateY: 0.5 }] },
  hintLight: { marginTop: 24, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.searchMuted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.page },
  chipOn: { backgroundColor: colors.page },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.page },
  chipTextOn: { color: colors.cream },
});
