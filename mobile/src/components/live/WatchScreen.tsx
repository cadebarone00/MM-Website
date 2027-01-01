import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { setStatusBarHidden } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { liveThemeFor, watchViewName } from "@/lib/platform/liveTheme";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import { tapInStats } from "@/lib/platform/tapInStats";
import { tripGolfView } from "@/lib/platform/tripHome";
import { roundCompParts } from "@/lib/platform/tripTeeSheet";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundSheetTee } from "@/lib/platform/roundBoxInfo";
import type { SpectatorTrip, WatchView } from "@/lib/platform/watchView";
import { AppModal } from "~/components/AppModal.tsx";
import { BackButton } from "~/components/BackButton.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { Text } from "~/components/Text.tsx";
import { showToast } from "~/components/Toast.tsx";
import { TournamentDetail } from "~/components/tourneys/TournamentDetail.tsx";
import { TripGolf } from "~/components/trips/TripGolf.tsx";
import { TripPlayerLive, type RoundFormats } from "~/components/trips/TripPlayerCard.tsx";
import { apiRaw, shareUrl } from "~/lib/api.ts";
import { useCheckWhileOpen } from "~/lib/liveSignal.ts";
import { useReduceMotion } from "~/lib/motion.ts";
import { SHARE_ICON, shareLink } from "~/lib/shareLink.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, maroonMastersColors, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { TripModContext } from "~/lib/tripModContext.ts";
import { FollowPill } from "./FollowPill.tsx";

/** How often the watch screen looks for new scores while it's open (the website's TV mode uses the same). */
export const WATCH_POLL_MS = 15_000;

type Load = { kind: "loading" } | { kind: "ready"; view: WatchView } | { kind: "missing" } | { kind: "signed-out" } | { kind: "error"; message: string };

/** Today on this phone ("YYYY-MM-DD"). */
const localToday = () => new Date().toLocaleDateString("en-CA");

/**
 * Balata Live's watch screen (project_specs.md "Balata Live stays in the app", owner mockup review 2026-12-22 v2): an event
 * someone isn't on, read only, refreshing on its own. Top: back, the event's name and round, LIVE, Follow (trips) and
 * Share. Then a 16:9 TV player (the website's TV board) with a full-screen button. Then a trip's real Golf tab (Board and
 * Stats only) or a tournament's spectator view. A league opens the website's page for now. Data: `/api/watch/<code>`
 * (private details already removed on the server). `sample`: Building blocks' made-up event, nothing is loaded.
 */
export function WatchScreen({ code, fallbackName, sample }: { code: string; fallbackName?: string; sample?: WatchView }) {
  useLightStatusBar();
  const [load, setLoad] = useState<Load>(sample ? { kind: "ready", view: sample } : { kind: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  /** A refresh failed while the last scores are on screen (owner 2027-01-01: no signal keeps the last board, like a paused TV). */
  const [stale, setStale] = useState(false);
  const loaded = useRef(!!sample);
  const fetchView = useCallback(async () => {
    if (sample) return;
    setRefreshing(true);
    const reply = await apiRaw<{ ok: boolean; code?: string } & Partial<WatchView>>(`/api/watch/${encodeURIComponent(code)}`);
    setRefreshing(false);
    const body = reply.body;
    if (reply.status === 200 && body?.ok && (body.kind === "trip" || body.kind === "tournament" || body.kind === "league")) {
      loaded.current = true;
      setStale(false);
      setLoad({ kind: "ready", view: body as unknown as WatchView });
      return;
    }
    // A refresh that fails keeps the last scores on screen (it tries again every 15 seconds and catches up by itself);
    // only say why when there's nothing to show yet.
    if (loaded.current) { if (reply.status === 0) setStale(true); return; }
    if (reply.status === 401) setLoad({ kind: "signed-out" });
    else if (reply.status === 404) setLoad({ kind: "missing" });
    else setLoad({ kind: "error", message: reply.status === 0 ? "No signal right now. This loads by itself once you're back online." : "Couldn't load this event." });
  }, [code, sample]);
  // Every 15 seconds while this screen is open and the app is in front; paused in the background (docs/architecture/scaling.md).
  useCheckWhileOpen(fetchView, WATCH_POLL_MS, !sample);

  const view = sample ?? (load.kind === "ready" ? load.view : null);
  const name = view ? watchViewName(view) : fallbackName || "Balata Live";
  // The Maroon's own events keep the maroon look, like inside the trip (the website's Balata Live rule).
  const maroon = liveThemeFor(name) === "maroon";
  const today = localToday();
  const tv = useMemo(() => { try { return view ? tvFromWatch(view, today) : null; } catch { return null; } }, [view, today]);
  const live = tv?.phase === "live";
  const edition = view?.kind === "trip" ? view.trip.editionName?.trim() || null : null;
  const retry = () => { setLoad({ kind: "loading" }); void fetchView(); };

  return <TripModContext.Provider value={maroon}>
    <SafeAreaView style={[styles.page, maroon && { backgroundColor: maroonMastersColors.page }]} edges={["top"]}>
      <View style={styles.bar}>
        <BackButton onPress={() => router.back()} />
        {/* Owner 2026-12-31: the name sits under the TV, centered. 2027-01-01: LIVE moved onto the TV (top left, like a
            live video), so the bar is Back, Follow and Share. */}
        <View style={styles.titleBox} />
        {view?.kind === "trip" && !sample && <FollowPill code={code} />}
        <ShareButton onPress={() => void shareLink({ url: shareUrl(`/balata-live/${code}`), text: `Follow ${name} on Balata Live` }).then((ok) => { if (!ok) showToast("Couldn't share. Try again."); })} />
      </View>
      {load.kind === "loading" && <StateSlot state={{ kind: "loading" }} height={240} tone="dark" />}
      {load.kind === "missing" && <StateSlot state={{ kind: "empty", message: "This event isn't available. It may be private, or its organizer stopped sharing it." }} height={240} tone="dark" />}
      {load.kind === "signed-out" && <StateSlot state={{ kind: "error", message: "You're signed out. Log in again to watch.", onRetry: retry }} height={240} tone="dark" />}
      {load.kind === "error" && <StateSlot state={{ kind: "error", message: load.message, onRetry: retry }} height={240} tone="dark" />}
      {view && view.kind !== "league" && <TvPlayer code={code} sample={!!sample} live={live} />}
      {/* Under the TV, centered: the event's name, then this year's edition (trips). */}
      <View style={styles.nameBlock}>
        <View style={styles.nameLine}>
          {/* A league has no TV, so its LIVE sits next to the name. */}
          {live && view?.kind === "league" && <View style={styles.liveBadge}><Text style={styles.liveBadgeText}>LIVE</Text></View>}
          <Text accessibilityRole="header" style={[styles.title, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{name}</Text>
        </View>
        {!!edition && <Text style={styles.edition} numberOfLines={1}>{edition}</Text>}
        {stale && <Text style={styles.stale} accessibilityLiveRegion="polite">No signal. Showing the last update.</Text>}
      </View>
      {view?.kind === "trip" && <WatchTrip trip={view.trip} live={live} code={sample ? null : code} />}
      {view?.kind === "tournament" && <ScrollView contentContainerStyle={styles.tourney}>
        <TournamentDetail tournament={view.tournament} spectator busy={refreshing} refresh={() => void fetchView()}
          onOpenProfile={(username) => router.push({ pathname: "/profile/[username]", params: { username } })} />
      </ScrollView>}
      {view?.kind === "league" && <WatchLeague code={code} name={name} />}
    </SafeAreaView>
  </TripModContext.Provider>;
}

/** A trip: the real Golf tab (TripGolf), read only, with only Board and Stats. Shared lib/ code works out every number. */
function WatchTrip({ trip, live, code }: { trip: SpectatorTrip; live: boolean; /** null = made-up scores: no shots to load. */ code: string | null }) {
  const values = trip.setup.values as Record<string, unknown>;
  const golf = useMemo(() => tripGolfView(trip.savedTrip, values, trip.scoring, ""), [trip, values]);
  const stats = useMemo(() => tapInStats(trip), [trip]);
  // A player's sheet: the round's course and its Indi / Team formats. No account ids leave the server, so no live round or comments.
  const playerLive = useMemo(() => ({
    tripId: trip.savedTrip.trip.id, profileIdOf: () => null,
    courseOf: (round: number) => trip.draft[`round${round}Course`] || null,
    formatsOf: (round: number): RoundFormats | null => {
      const slot = tripSchedule(values, trip.setup.basis).slots.find((item) => item.number === round);
      return slot ? roundCompParts(values, slot.key) : null;
    },
    // The round's date / tee / yardage / rating / slope line (owner 2026-12-23).
    teeOf: (round: number) => {
      const slot = tripSchedule(values, trip.setup.basis).slots.find((item) => item.number === round);
      return slot ? roundSheetTee(values, slot.key, slot.date) : null;
    },
    // GPS shots by the player's stand-in id ("p3"): never an account id.
    shotsOf: (name: string, round: number) => {
      const player = trip.savedTrip.members.find((m) => m.displayName === name)?.profileId;
      return code && player ? { kind: "watch" as const, code, player, round } : null;
    },
  }), [trip, values, code]);
  return <View style={styles.golf}><TripPlayerLive.Provider value={playerLive}>
    <TripGolf match={trip.match ?? golf.match} schedule={trip.draft} structure={golf.structure} viewerName={null} roundLive={live}
      playerStats={values.playerStats !== false} predict={{ on: false, off: [] }} games={null} spectator watching tripStats={stats}
      setup={values} basis={trip.setup.basis} />
  </TripPlayerLive.Provider></View>;
}

/** The website's TV board for this event, only our own Balata Live pages. `turned`: full screen (the page turns its own board). */
const tvUrl = (code: string, turned = false) => shareUrl(`/balata-live/${code}/tv?embed=1${turned ? "&turn=1" : ""}`);
const ourPage = (url: string) => url.startsWith(shareUrl("/balata-live/"));

/**
 * The 16:9 TV player (owner 2026-12-22: "almost like YouTube"; 2026-12-31: edge to edge, square corners): the TV board
 * playing in it (it can't be touched, so the page below still scrolls), a TV label and a full-screen button.
 */
function TvPlayer({ code, sample, live = false }: { code: string; sample: boolean; live?: boolean }) {
  const { width } = useWindowDimensions();
  const boxWidth = width;
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Owner 2027-01-01 (like a paused TV): once the board has shown, losing signal never swaps it for an error; the page
  // keeps the last board and catches up when the signal is back. Before it has shown, it tries again every 15 seconds.
  const shown = useRef(false);
  const fail = useCallback(() => { if (!shown.current) setFailed(true); }, []);
  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(() => { setFailed(false); setAttempt((n) => n + 1); }, WATCH_POLL_MS);
    return () => clearTimeout(timer);
  }, [failed]);
  return <View style={[styles.tv, { width: boxWidth, height: (boxWidth * 9) / 16 + 2 }]}>
    {sample ? <View style={styles.tvEmpty}><Text style={styles.tvEmptyText}>The live TV board plays here on a real event.</Text></View>
      : failed ? <View style={styles.tvEmpty}>
        <Text style={styles.tvEmptyText}>Waiting for signal. The TV board loads by itself.</Text>
        <Pressable accessibilityRole="button" onPress={() => { setFailed(false); setAttempt((n) => n + 1); }} style={styles.tvRetry}><Text style={styles.tvRetryText}>Try again</Text></Pressable>
      </View>
      : <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <TvWeb key={attempt} code={code} onFail={fail} onLoaded={() => { shown.current = true; }} />
      </View>}
    {/* Top left: LIVE (red) while the event is live, else the TV label. */}
    {live && !sample ? <View pointerEvents="none" style={[styles.tvLabel, styles.liveBadge]} accessibilityLabel="Live"><Text style={styles.liveBadgeText}>LIVE</Text></View>
      : <View pointerEvents="none" style={styles.tvLabel}><Text style={styles.tvLabelText}>TV</Text></View>}
    {!sample && !failed && <Pressable accessibilityRole="button" accessibilityLabel="Watch the TV board full screen" onPress={() => setFull(true)}
      style={({ pressed }) => [styles.fullButton, pressed && { opacity: 0.7 }]}>
      <View style={styles.fullCircle}><SymbolView name="arrow.up.left.and.arrow.down.right" size={15} weight="semibold" tintColor={colors.cream} /></View>
    </Pressable>}
    {full && <FullScreenTv code={code} onClose={() => setFull(false)} />}
  </View>;
}

function TvWeb({ code, onFail, onLoaded, turned = false }: { code: string; onFail: () => void; /** The board drew at least once. */ onLoaded?: () => void; turned?: boolean }) {
  return <WebView<object> source={{ uri: tvUrl(code, turned) }} onLoad={onLoaded} style={styles.web} scrollEnabled={false} bounces={false} overScrollMode="never"
    contentInsetAdjustmentBehavior="never" allowsLinkPreview={false} mediaPlaybackRequiresUserAction allowsInlineMediaPlayback={false}
    showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}
    onShouldStartLoadWithRequest={({ url }) => ourPage(url)} onError={onFail} onHttpError={({ nativeEvent }) => { if (nativeEvent.statusCode >= 400) onFail(); }} />;
}

/**
 * Full screen: the TV board fills the phone, drawn sideways (the app stays portrait; turning the phone itself needs a
 * new native build, after launch). The clock and battery hide while it shows. Reduce Motion: it appears without a fade.
 *
 * Owner 2026-12-31: the app no longer turns the web view (a turned web view came out blurry and frozen on iPhone, and
 * its X couldn't be pressed). The web view stays upright and fills the screen; the TV page turns its own board
 * (`?turn=1`), so it draws sharp. The X is a plain button on top, in the corner that is the board's top right.
 */
function FullScreenTv({ code, onClose }: { code: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    setStatusBarHidden(true, reduceMotion ? "none" : "fade");
    return () => setStatusBarHidden(false, reduceMotion ? "none" : "fade");
  }, [reduceMotion]);
  return <AppModal visible presentationStyle="fullScreen" animationType={reduceMotion ? "none" : "fade"} statusBarTranslucent supportedOrientations={["portrait"]} onRequestClose={onClose}>
    <View style={styles.fullPage}>
      {/* The board's top faces the phone's right edge, so it reads with the phone turned to the left. Kept clear of the notch and the home bar. */}
      <View pointerEvents="none" style={[styles.fullBoard, { top: insets.top, bottom: insets.bottom }]}>
        <TvWeb code={code} turned onFail={() => undefined} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Exit full screen" onPress={onClose} hitSlop={12}
        style={({ pressed }) => [styles.exitButton, { bottom: 8 + insets.bottom }, pressed && { opacity: 0.7 }]}>
        <View style={styles.exitCircle}><SymbolView name="xmark" size={17} weight="semibold" tintColor={colors.cream} /></View>
      </Pressable>
    </View>
  </AppModal>;
}

/** A league: the app has no read-only league view yet, so its Balata Live web page opens here (said plainly). */
function WatchLeague({ code, name }: { code: string; name: string }) {
  const [open, setOpen] = useState(true);
  return <View style={styles.league}>
    <Text style={styles.leagueText}>Leagues open as a web page for now. The in-app view is coming.</Text>
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={({ pressed }) => [styles.leagueButton, pressed && { opacity: 0.75 }]}>
      <Text style={styles.leagueButtonText}>Open {name}</Text>
    </Pressable>
    <AppModal visible={open} presentationStyle="pageSheet" animationType="slide" onRequestClose={() => setOpen(false)}>
      <WebView<object> source={{ uri: shareUrl(`/balata-live/${code}`) }} style={styles.web} allowsLinkPreview={false}
        onShouldStartLoadWithRequest={({ url }) => ourPage(url)} />
    </AppModal>
  </View>;
}

/** Share: Apple's share sheet with the event's Balata Live link (people without the app need the web link). */
function ShareButton({ onPress }: { onPress: () => void }) {
  const glass = useGlass();
  return <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={onPress} style={styles.shareTouch}>
    {({ pressed }) => <View style={[styles.shareCircle, !glass && styles.glassFallback, pressed && { opacity: 0.7 }]}>
      <GlassBacking radius={20} />
      <SymbolView name={SHARE_ICON} size={18} tintColor={colors.white} />
    </View>}
  </Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: gutter, minHeight: 64 },
  titleBox: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" },
  nameBlock: { alignItems: "center", gap: 2, paddingHorizontal: gutter, paddingBottom: 10 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.white, textAlign: "center" },
  edition: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream, textAlign: "center" },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "100%" },
  stale: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.cream, 0.7), textAlign: "center" },
  // The app's red LIVE box (ProfileHero's badge), sitting in the line instead of on a photo.
  liveBadge: { height: 20, paddingHorizontal: 7, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.liveRed },
  liveBadgeText: { fontFamily: fonts.bold, fontSize: 11, includeFontPadding: false, textAlignVertical: "center", color: colors.cream },
  shareTouch: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  shareCircle: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  glassFallback: { backgroundColor: withAlpha(colors.cream, 0.12), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.2) },
  // A thin gold line above and below the TV (owner 2026-12-31), outside the 16:9 picture so nothing is covered.
  tv: { alignSelf: "center", marginBottom: 10, overflow: "hidden", backgroundColor: colors.black, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.goldBright },
  web: { flex: 1, backgroundColor: colors.black },
  tvEmpty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16, gap: 4 },
  tvEmptyText: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream, textAlign: "center" },
  tvRetry: { minHeight: minTap, paddingHorizontal: 16, justifyContent: "center" },
  tvRetryText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  tvLabel: { position: "absolute", top: 8, left: 8, paddingHorizontal: 7, height: 20, borderRadius: 6, justifyContent: "center", backgroundColor: withAlpha(colors.black, 0.55) },
  tvLabelText: { fontFamily: fonts.bold, fontSize: 11, color: colors.cream, includeFontPadding: false },
  fullButton: { position: "absolute", right: 2, bottom: 2, width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  fullCircle: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.black, 0.55) },
  fullPage: { flex: 1, backgroundColor: colors.black },
  fullBoard: { position: "absolute", left: 0, right: 0 },
  exitButton: { position: "absolute", right: 8, width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  exitCircle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.black, 0.7), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.5) },
  golf: { flex: 1 },
  tourney: { paddingHorizontal: gutter, paddingBottom: 48 },
  league: { paddingHorizontal: gutter, paddingTop: 16, gap: 12 },
  leagueText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.cream },
  leagueButton: { minHeight: minTap, alignSelf: "flex-start", paddingHorizontal: 16, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright },
  leagueButtonText: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
});
