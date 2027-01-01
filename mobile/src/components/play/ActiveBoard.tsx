import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useEffect, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveSignal } from "~/lib/liveSignal.ts";
import { useTripLive } from "~/lib/tripLive.ts";
import { checkEveryMs, LIVE_SAFETY_MS, liveEventSignal } from "@/lib/platform/liveSignals";
import { seededRandom, tickerLoop, type TickerFeed } from "@/lib/platform/boardTicker";
import { showBoardEventBanner, type BoardEventChoice } from "@/lib/platform/boardEvent";
import { comingUp, type DailyRow } from "@/lib/platform/dailyBoard";
import { boardEventScores } from "@/lib/platform/boardEventScores";
import type { WatchView } from "@/lib/platform/watchView";
import { activeBoardAd, secondsToNextAdChange, type BoardAds } from "@/lib/platform/boardAds";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { roundStats } from "@/lib/profile/roundStats";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { homeProfile } from "~/lib/homeProfile.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { playBoxLines, type PlayBoxRound } from "~/lib/playBoxLook.ts";
import { GrassLeaderboard } from "~/components/play/GrassLeaderboard.tsx";
import { AdBoardBanner, balataBoardSponsors, EventBoardBanner } from "~/components/play/BalataBoardBanner.tsx";
import type { BoardVideoParts } from "~/components/play/BoardVideo.tsx";
import { GRASS_TILT, GrassButton } from "~/components/play/GrassButton.tsx";
import { placeFromClock, shadowFromSun, sunPosition, type Place } from "~/lib/sun.ts";
import { useLiveWeather } from "~/lib/useLiveWeather.ts";
import { skyLook } from "~/lib/sky.ts";
import { DEFAULT_SCENE, dimShadow, type WeatherScene } from "~/lib/weatherScene.ts";
import { LivingSky, skyTopColor } from "~/components/play/LivingSky.tsx";
import { useReduceMotion, useScreenFocused } from "~/lib/motion.ts";
import { useClock } from "~/lib/useClock.ts";
import { holidayFor, type BoardData, type PageId } from "~/lib/boardPages.ts";
import { appTheme, colors, fonts, lift, withAlpha, radius } from "~/lib/theme.ts";
import { badgeText, useTabBadges } from "~/lib/tabBadges.tsx";
import { boardSkinFor, type BoardSkin } from "~/lib/boardSkin.ts";

/** The Play scene's skin for this app build (project_specs.md "Play leaderboard skins"). */
const DEFAULT_SKIN = boardSkinFor(String(appTheme));

// Fairway + green photo (owner 2026-12-08: more grass for On the grass). Old tee box photo kept at assets/images/tee-box.jpg.
/** The Play box height (the photo / living sky fills it). */
const BOX_H = 320;
// The photo fills the whole box and melts into the box green only in the last few points, so real grass shows under the
// painted Play + Import buttons (owner 2026-12-08).
const FADE = [0, 0.08, 0.3, 0.62, 0.88, 1].map(a => `${lift.shineBottom}${Math.round(a * 255).toString(16).padStart(2, "0")}`) as [string, string, ...string[]];
const FADE_AT = [0.86, 0.9, 0.93, 0.96, 0.985, 1] as [number, number, ...number[]];

type Active = { id: string; name: string; place: string };
type Upcoming = { id: string; scheduledAt: string; course: string | null; host: boolean; hostName?: string; joinedNames?: string[]; invitedCount?: number };
type Look = { status: "loading" } | { status: "active"; round: Active } | { status: "upcoming"; round: Upcoming } | { status: "none" } | { status: "error"; why?: string };

/** What the Play box shows: loading / error / no round / a round at some point (playBoxLook.ts). */

/** Seconds from `now` (unix seconds) to the phone's next local midnight: when the event banner's "today" can change. */
function secondsToMidnight(now: number): number {
  const date = new Date(now * 1000);
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return (next.getTime() - date.getTime()) / 1000;
}

export type PlayBox = { status: "loading" } | { status: "error"; onRetry: () => void; why?: string } | { status: "none" } | { status: "round"; round: PlayBoxRound };
export type PlayStats = { average: number | null; handicap: number | null | undefined; rounds: number | null; /** Still on the way: shows a dash, not N/A. */ loading?: boolean };

export function ActiveBoard({ header, topInset = 0, onSkyTop }: { header: ReactNode; topInset?: number; onSkyTop?: (color: string) => void }) {
  const { play: inviteCount } = useTabBadges();
  const [look, setLook] = useState<Look>({ status: "loading" });
  const { session } = useAuth();
  // Loaded behind the loading screen (lib/homeProfile.ts), so the numbers are there from the first frame.
  const [profile, setProfile] = useState<ProfileModel | null>(() => homeProfile(session?.user.id));
  const [asked, setAsked] = useState(false);
  const load = useCallback(async (live: () => boolean) => {
    const [mine, phone, saved] = await Promise.all([apiJson<{ id?: string | null }>("/api/rounds/shared"), readPhoneRound(), apiJson<{ upcoming?: { id: string; scheduledAt: string; course: string | null; joinedNames?: string[]; invitedCount?: number }[]; invitations?: { id: string; hostName: string; scheduledAt: string | null; course: string | null; status: string; roundStatus: string; joinedNames?: string[] }[] }>("/api/app/play-lobby")]);
    if (!live()) return;
    const scheduled: Upcoming[] = saved.ok ? [
      ...(saved.body.upcoming ?? []).map(item => ({ ...item, host: true })),
      ...(saved.body.invitations ?? []).filter(item => item.status === "joined" && item.roundStatus === "open" && item.scheduledAt).map(item => ({ id: item.id, scheduledAt: item.scheduledAt!, course: item.course, host: false, hostName: item.hostName, joinedNames: item.joinedNames })),
    ].filter(item => Number.isFinite(Date.parse(item.scheduledAt))).sort((a, b) => {
      const now = Date.now(), aTime = Date.parse(a.scheduledAt), bTime = Date.parse(b.scheduledAt);
      if ((aTime >= now) !== (bTime >= now)) return aTime >= now ? -1 : 1;
      return aTime >= now ? aTime - bTime : bTime - aTime;
    }) : [];
    const nextRound = scheduled.find(item => Date.parse(item.scheduledAt) >= Date.now());
    const next = nextRound ? { status: "upcoming" as const, round: nextRound } : { status: "none" as const };
    const phoneRound: Look | null = phone ? { status: "active", round: { id: "phone", name: courseDisplayName(phone.setup.course.name), place: phone.setup.course.place } } : null;
    // Dev builds say which read failed and why (owner 2026-12-13 debugging "Couldn't load your rounds").
    const why = (step: string, reply: { ok: false; error: string; code?: string | null }) => `${step}: ${reply.code ?? "no code"} · ${reply.error || "no message"}`;
    if (!mine.ok) { setLook(phoneRound ?? { status: "error", why: why("my live round", mine) }); return; }
    if (!mine.body.id) { setLook(phoneRound ?? (saved.ok ? next : { status: "error", why: why("upcoming rounds", saved) })); return; }
    const id = mine.body.id;
    const detail = await apiJson<{ round?: { status: string; setup: { course: { name: string; place?: string } } } }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    if (!live()) return;
    if (!detail.ok || !detail.body.round) { setLook({ status: "error", why: detail.ok ? `round ${id}: no round in reply` : why(`round ${id}`, detail) }); return; }
    const round = detail.body.round;
    setLook(round.status === "live" ? { status: "active", round: { id, name: courseDisplayName(round.setup.course.name), place: round.setup.course.place ?? "" } } : next);
  }, []);
  useFocusEffect(useCallback(() => {
    let live = true;
    setLook({ status: "loading" });
    void load(() => live);
    void apiGet<MyProfileReply>("/api/app/profile").then(reply => {
      if (!live) return;
      setAsked(true);
      // A failed refresh keeps the numbers already showing.
      if (reply.ok) setProfile(reply.data.page?.status === "ok" ? reply.data.page.profile : null);
    });
    return () => { live = false; };
  }, [load]));

  // The real weather where the phone is (US only; elsewhere / location off = the default sky).
  const weather = useLiveWeather();
  const tickerFeed = useTickerFeed();
  const daily = useDailyBoard();
  const topEvent = useBoardEvent();
  const eventView = useBoardEventView(topEvent);
  const legacyBoard = useLegacyBoard(topEvent);
  const tripMatches = useBoardTripMatches(topEvent);
  const ads = useBoardAds();
  const [adClock, setAdClock] = useState(() => Date.now() / 1000);
  // Wake up only when something on the side panels can change (owner 2026-12-22): the next sponsor slot, or midnight for
  // the event banner's day. No sponsors and no event = no clock at all (it used to re-draw the whole board every second).
  const adsRef = useRef(ads);
  adsRef.current = ads;
  const adKey = [...ads.left, ...ads.right].map((ad) => ad.seconds).join(",") + `|${ads.left.length}`;
  const hasEvent = !!topEvent;
  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      const now = Date.now() / 1000;
      setAdClock(now);
      const waits = [secondsToNextAdChange(adsRef.current.left, now), secondsToNextAdChange(adsRef.current.right, now), hasEvent ? secondsToMidnight(now) : null]
        .filter((wait): wait is number => wait !== null);
      if (waits.length) timer = setTimeout(tick, Math.max(0.25, Math.min(...waits)) * 1000 + 50);
    };
    tick();
    return () => { if (timer) clearTimeout(timer); };
  }, [adKey, hasEvent]));
  const teamColors = eventView?.kind === "trip" && Array.isArray(eventView.trip.setup.values.teamColors) ? eventView.trip.setup.values.teamColors : legacyBoard?.colors ?? [];
  const validColor = (value: unknown, fallback: string) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const baseSponsors = topEvent && showBoardEventBanner(topEvent, localDay(new Date(adClock * 1000))) ? {
    left: <EventBoardBanner side="left" name={topEvent.name} color={validColor(teamColors[0], colors.raised)} />,
    right: <EventBoardBanner side="right" name={topEvent.name} color={validColor(teamColors[1], colors.white)} />,
  } : balataBoardSponsors();
  const leftAd = activeBoardAd(ads.left, adClock), rightAd = activeBoardAd(ads.right, adClock);
  const sponsors = { left: leftAd ? <AdBoardBanner ad={leftAd} side="left" /> : baseSponsors.left, right: rightAd ? <AdBoardBanner ad={rightAd} side="right" /> : baseSponsors.right };
  const rounds = profile?.rounds.status === "ok" ? profile.rounds.value : null;
  let average: number | null = null;
  try { average = rounds ? roundStats(rounds)?.average18 ?? null : null; } catch { average = null; }
  // Phase 1: only Play rounds are known here, with no live score yet (Phase 2 wires the live-round reply).
  const box: PlayBox = look.status === "active"
    ? { status: "round", round: { kind: "play", event: look.round.name, roundLabel: null, point: "playing", toPar: null, thru: null, hole: null, match: null, place: null } }
    : look.status === "upcoming" ? { status: "round", round: { kind: "play", event: courseDisplayName(look.round.course) || "Upcoming round", roundLabel: null, point: "before", teeTime: new Date(look.round.scheduledAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), match: null, canStart: look.round.host } }
    : look.status === "error" ? { status: "error", why: look.why, onRetry: () => { setLook({ status: "loading" }); void load(() => true); } } : look;
  // The button says Continue while a round is open (owner 2026-12-30): ask which one. Start a New Round only opens the Tee
  // Sheet; the open round stays until Round In Progress (rounds/new.tsx) asks before deleting or leaving it.
  const play = () => {
    if (look.status !== "active") { router.push("/play"); return; }
    const { id, name } = look.round;
    Alert.alert("Round In Progress", name || undefined, [
      { text: "Continue Round", onPress: () => router.push({ pathname: "/rounds/[id]", params: { id } }) },
      { text: "Start a New Round", onPress: () => router.push("/play") },
      { text: "Cancel", style: "cancel" },
    ]);
  };
  return (
    <><PlayBoardView onSkyTop={onSkyTop} topInset={topInset} scene={weather.scene} place={weather.place} header={header} stats={{ average, handicap: profile?.modernStats?.handicapIndex, rounds: rounds === null ? null : rounds.length, loading: !profile && !asked }} box={box}
      onPlay={play} playHub inviteBadge={badgeText(inviteCount)} sponsors={sponsors} tickerFeed={tickerFeed} daily={daily} topEvent={topEvent} eventView={eventView} tripMatches={topEvent?.kind === "legacy" ? legacyBoard?.scores ?? [] : tripMatches} />
    </>
  );
}

/**
 * The Play tab's top: the stats box and the tee box Play banner. Draws only: the real tab and the Play tab simulator
 * (/dev/play-tab) both use it.
 */
export function PlayBoardView({ header, stats, box, onPlay, playHub = false, inviteBadge = null, board, pin, now = null, scene = DEFAULT_SCENE, place = null, topInset = 0, onSkyTop, video = null, sponsors, tickerFeed = null, daily = null, topEvent = null, eventView = null, tripMatches = [], skin = DEFAULT_SKIN, santaKick = 0 }: {
  header: ReactNode;
  /** The scene's skin (project_specs.md "Play leaderboard skins"): the Christmas app build gets the Christmas scene. */
  skin?: BoardSkin;
  /** Simulator: bump to send Santa across right now. */
  santaKick?: number; inviteBadge?: string | null; stats: PlayStats; box: PlayBox; onPlay: () => void; playHub?: boolean;
  /** My previous round + friends' recent rounds for the ticker (boardTicker.ts); null = use `board.ticker` as is. */
  tickerFeed?: TickerFeed | null;
  /** Daily Leaderboard rows (owner 2026-12-13); shown only when no Trip / League / Tourney is live. */
  daily?: DailyRow[] | null;
  topEvent?: BoardEventChoice | null;
  eventView?: WatchView | null;
  tripMatches?: string[];
  /** How far down the header starts (the clock / Dynamic Island); the sky runs up behind it to the very top. */
  topInset?: number;
  /** Told the sky's top color whenever it changes, so the page can fill the pull-down gap with the same sky. */
  onSkyTop?: (color: string) => void;
  /** Everything else on the video board (live now, leaderboard, ticker, idle pages…); simulator only until Phase 2. */
  board?: Omit<BoardData, "round">;
  /** Hold one board page (simulator). */
  pin?: PageId | null;
  /** A fixed time for the sun (simulator Time of day); default = the real clock. */
  now?: Date | null;
  /** The weather to show (weatherScene.ts): the real weather on the Play tab, pretend weather in the simulator. */
  scene?: WeatherScene;
  /** Where the phone roughly is (from location), so the sun is exact; null = guess from the time zone. */
  place?: Place | null;
  /** A board video (Maroon Masters board video): its screen + the buttons above the board. null = normal board. */
  video?: BoardVideoParts | null;
  /** What's on the board's side sponsor panels (first-party defaults on Play; selectable in the simulator). */
  sponsors?: { left?: ReactNode; right?: ReactNode };
}) {
  // Live sky motion stops when the tab isn't showing, and never runs with Reduce Motion on.
  const focused = useScreenFocused();
  const reduceMotion = useReduceMotion();
  // The sun for the user's time of day throws every shadow in the box (project_specs.md "Living sky + sun shadows").
  const clock = useClock(now);
  const skyPlace = place ?? placeFromClock(clock);
  const sun = sunPosition(clock, skyPlace);
  // Clouds over the sun fade and soften every shadow.
  const shadow = dimShadow(shadowFromSun(sun), scene.shadowDim);
  const sky = skyLook(sun);
  const topColor = skyTopColor(sky, scene);
  useEffect(() => { onSkyTop?.(topColor); }, [topColor, onSkyTop]);
  const lines = box.status === "round" ? playBoxLines(box.round) : null;
  // Not in a round, the board's Your stats page shows the same numbers as the stats box (unless told otherwise);
  // over the holidays a Merry Christmas from Balata screen takes its place instead of repeating them.
  const none = stats.loading ? "–" : "N/A";
  const idleStats = { avg: stats.average === null ? none : stats.average.toFixed(1), hcp: stats.handicap == null ? none : formatHandicapIndex(stats.handicap), rounds: stats.rounds === null ? none : String(stats.rounds) };
  // Ticker (project_specs.md "Board ticker"): in a Trip / Tourney / League round it's that event; otherwise my previous
  // round + friends' recent rounds, reshuffled every pass (a new random seed each pass, starting random each open).
  const [tickerPass, setTickerPass] = useState(() => Math.floor(Math.random() * 1_000_000));
  // Fresh rounds from a refresh wait for the end of the pass, so the line crawling now is never cut off.
  const [shownFeed, setShownFeed] = useState(tickerFeed);
  const latestFeed = useRef(tickerFeed);
  latestFeed.current = tickerFeed;
  useEffect(() => { if (!shownFeed || !tickerFeed) setShownFeed(tickerFeed); }, [shownFeed, tickerFeed]);
  const nextTickerPass = useCallback(() => { setShownFeed(latestFeed.current); setTickerPass(p => p + 1); }, []);
  const eventRound = box.status === "round" && box.round.kind !== "play";
  const today = localDay(clock);
  const personalTicker = useMemo(() => !eventRound && shownFeed ? tickerLoop(shownFeed, today, seededRandom(tickerPass)) : [], [eventRound, shownFeed, today, tickerPass]);
  const ticker = topEvent?.phase === "live" ? [...tripMatches, ...(eventView ? boardEventScores(eventView, today) : [])] : eventRound || !shownFeed ? board?.ticker ?? [] : personalTicker;
  // Owner 2026-12-13: with no Trip / League / Tourney live, the Daily Leaderboard + Coming Up (League 2 / Tourney 4 / Trip 7 days out).
  const eventLive = topEvent?.phase === "live";
  const data: BoardData = { idle: { lastRound: null, upNext: eventLive ? null : comingUp(topEvent, today), stats: idleStats }, daily: eventLive ? null : daily, holiday: holidayFor(clock), ...board, topEvent, ticker, round: box.status === "round" ? box.round : null };
  const notice = box.status === "loading"
    ? <><ActivityIndicator size="small" color={colors.cream} /><Text style={styles.message}>Looking For Your Round…</Text></>
    : box.status === "error"
      ? <><Text style={styles.message} numberOfLines={2}>Couldn&apos;t load your rounds.{" "}<Text style={styles.link} accessibilityRole="button" onPress={box.onRetry}>Try again</Text></Text>
        {__DEV__ && !!box.why && <Text style={styles.message} numberOfLines={3}>{box.why}</Text>}</>
      : null;
  const disabled = box.status === "loading";
  // Owner 2026-12-29: while I am in a round the gold button says Continue (Play home too); otherwise Play.
  const label = playHub ? (lines?.button === "Continue" ? "Continue" : "Play") : lines?.button ?? "Play";
  return (
    <View style={styles.board}>
      {/* One box from the very top of the phone (owner 2026-12-08): the live scene fills it and runs up behind the clock, so it
          looks like it's coming out of the top of the phone; the logo, Balata Live and the stats float on top of the sky. */}
      <GoldBox flushTop topGlow={false} outline="none" aboveColor={topColor}>
        {/* The living sky + light for the time of day (owner 2026-12-08), with the photo split into sky / mountains / ground. */}
        <LivingSky look={sky} height={BOX_H} scene={scene} paused={!focused} still={reduceMotion} when={clock} place={skyPlace} sun={sun} skin={skin} santaKick={santaKick} />
        <View style={{ paddingTop: topInset }}>
          {header}
          <View style={styles.summary}>
            {/* Achievements comes later (owner 2026-11-29); Rounds holds its spot until then. */}
            {/* Handicap moved up here from the Play circle (owner 2026-11-30). */}
            {[["AVG Score", idleStats.avg], ["Handicap", idleStats.hcp], ["Rounds", idleStats.rounds]].map(([name, value]) => (
              <View key={name} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{name}</Text></View>
            ))}
          </View>
        </View>
        {/* The course part of the scene: one fixed height in every state. */}
        <View style={styles.banner}>
        <LinearGradient pointerEvents="none" colors={FADE} locations={FADE_AT} style={styles.photo} />
        {/* Course video board (owner 2026-12-08): a tournament-style scoreboard standing on the fairway. It always stands, so
            the box never changes: your round while you're in one, otherwise friends live / last round / up next / stats.
            Loading and errors show on its screen. (The old gold-outlined panel is saved as components/HangingPanel.tsx.) */}
        <View pointerEvents="box-none" style={styles.grass}>
          <GrassLeaderboard data={data} onTickerPass={nextTickerPass} pin={pin} notice={notice} screen={video?.screen} sponsors={sponsors} far={0.96} shadow={shadow} night={sky.night} />
          {/* Board video controls sit above the board, leaving its legs visible. */}
          {video && <View pointerEvents="box-none" style={styles.videoBar}>{video.controls}</View>}
        </View>
        <View pointerEvents="box-none" style={styles.bannerBottom}>
          <View style={styles.buttons}>
            {/* One wide Play button painted on the fairway under the board (owner 2026-12-23: Import removed; it lives on Profile → Rounds). */}
            <GrassButton badge={inviteBadge} shadow={shadow} slot={0} gap={0} label={label} tone="gold" onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPlay(); }} disabled={disabled} accessibilityLabel={playHub ? (label === "Continue" ? "Continue your round" : "Open Play") : lines ? `${label}: ${lines.title.toLowerCase()}` : "Play a round"} />
          </View>
        </View>
        </View>
      </GoldBox>
    </View>
  );
}

/** The phone's local day, "YYYY-MM-DD". */
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The ticker's rounds from the server: on open, then every 10 min while the Play tab is showing. Old server = null. */
function useTickerFeed(): TickerFeed | null {
  const [feed, setFeed] = useState<TickerFeed | null>(null);
  useFocusEffect(useCallback(() => {
    let live = true;
    const load = () => void apiGet<TickerFeed>(`/api/app/play/ticker?today=${localDay(new Date())}`).then(reply => {
      if (live && reply.ok && reply.data && Array.isArray(reply.data.friends)) setFeed(reply.data);
    }).catch(() => {});
    load();
    const timer = setInterval(load, TICKER_REFRESH_MS);
    return () => { live = false; clearInterval(timer); };
  }, []));
  return feed;
}
const TICKER_REFRESH_MS = 10 * 60 * 1000;

/** Today's Daily Leaderboard (owner 2026-12-13), refreshed with the ticker. A failed read keeps what's showing. */
function useDailyBoard(): DailyRow[] | null {
  const [rows, setRows] = useState<DailyRow[] | null>(null);
  useFocusEffect(useCallback(() => {
    let live = true;
    const load = () => void apiGet<DailyRow[]>(`/api/app/play/daily?today=${localDay(new Date())}`).then(reply => {
      if (live && reply.ok && Array.isArray(reply.data)) setRows(reply.data);
    }).catch(() => {});
    load();
    const timer = setInterval(load, TICKER_REFRESH_MS);
    return () => { live = false; clearInterval(timer); };
  }, []));
  return rows;
}

function useBoardEvent(): BoardEventChoice | null {
  const [event, setEvent] = useState<BoardEventChoice | null>(null);
  useFocusEffect(useCallback(() => {
    let live = true;
    setEvent(null);
    const load = () => void apiGet<BoardEventChoice | null>(`/api/app/play/event?today=${localDay(new Date())}`).then(reply => {
      if (live) setEvent(reply.ok ? reply.data : null);
    });
    load();
    const timer = setInterval(load, TICKER_REFRESH_MS);
    return () => { live = false; clearInterval(timer); };
  }, []));
  return event;
}

function useBoardEventView(event: BoardEventChoice | null): WatchView | null {
  const key = event && event.kind !== "legacy" ? `${event.kind}/${event.id}` : null;
  const [result, setResult] = useState<{ key: string; view: WatchView } | null>(null);
  // Scores arrive on the event's signal (docs/architecture/scaling.md); every minute as a backup (15 s without one).
  const again = useRef<(() => void) | null>(null);
  const kind = event && event.kind !== "legacy" ? event.kind : null, eventId = event?.id ?? null;
  const every = checkEveryMs(useLiveSignal(useMemo(() => kind && eventId ? liveEventSignal({ kind, id: eventId }) : null, [kind, eventId]), () => again.current?.()), 30_000);
  useFocusEffect(useCallback(() => {
    if (!key) return;
    let live = true;
    const load = () => void apiGet<WatchView>(`/api/app/live-events/${key}`).then(reply => {
      if (live) setResult(reply.ok ? { key, view: reply.data } : null);
    });
    again.current = load;
    load();
    const timer = setInterval(load, every);
    return () => { live = false; again.current = null; clearInterval(timer); };
  }, [key, every]));
  return result?.key === key ? result.view : null;
}

function useLegacyBoard(event: BoardEventChoice | null): { scores: string[]; colors: string[] } | null {
  const id = event?.kind === "legacy" ? event.id : null;
  const [result, setResult] = useState<{ id: string; scores: string[]; colors: string[] } | null>(null);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    let live = true;
    const load = () => void apiGet<{ scores: string[]; colors: string[] }>(`/api/app/play/legacy-board/${encodeURIComponent(id)}`).then(reply => {
      if (live) setResult(reply.ok && Array.isArray(reply.data.scores) && Array.isArray(reply.data.colors) ? { id, ...reply.data } : null);
    });
    load();
    const timer = setInterval(load, LIVE_SAFETY_MS); // a past Maroon board: changes rarely (docs/architecture/scaling.md)
    return () => { live = false; clearInterval(timer); };
  }, [id]));
  return result?.id === id ? result : null;
}

function useBoardAds(): BoardAds {
  const [ads, setAds] = useState<BoardAds>({ left: [], right: [] });
  useFocusEffect(useCallback(() => {
    let live = true;
    const load = () => void apiGet<BoardAds>(`/api/app/play/board-ads?today=${localDay(new Date())}`).then(reply => {
      if (live) setAds(reply.ok && Array.isArray(reply.data?.left) && Array.isArray(reply.data?.right) ? reply.data : { left: [], right: [] });
    });
    load();
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => { live = false; clearInterval(timer); };
  }, []));
  return ads;
}

function useBoardTripMatches(event: BoardEventChoice | null): string[] {
  const id = event?.kind === "trip" && event.phase === "live" ? event.id : null;
  const [result, setResult] = useState<{ id: string; lines: string[] } | null>(null);
  // Scores arrive on the trip's "round" signal (docs/architecture/scaling.md); every minute as a backup (15 s without one).
  const again = useRef<(() => void) | null>(null);
  const every = checkEveryMs(useTripLive(id, "round", () => again.current?.()), 30_000);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    let live = true;
    const load = () => void apiGet<string[]>(`/api/app/play/trip-matches/${encodeURIComponent(id)}?today=${localDay(new Date())}`).then(reply => {
      if (live) setResult(reply.ok && Array.isArray(reply.data) ? { id, lines: reply.data } : null);
    });
    again.current = load;
    load();
    const timer = setInterval(load, every);
    return () => { live = false; again.current = null; clearInterval(timer); };
  }, [id, every]));
  return result?.id === id ? result.lines : [];
}

const styles = StyleSheet.create({
  upcomingList: { marginHorizontal: 16, marginTop: 12, padding: 14, borderRadius: radius.control, backgroundColor: colors.wizardFill, gap: 8 },
  upcomingHeading: { color: colors.cream, fontFamily: fonts.bold, fontSize: 17 },
  upcomingItem: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  upcomingCourse: { flex: 1, color: colors.cream, fontFamily: fonts.semibold, fontSize: 14 },
  upcomingDate: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 13 },
  board: { marginBottom: 8, gap: 8 },
  summary: { flexDirection: "row", paddingTop: 4, paddingBottom: 16 }, // 12pt closer to the Balata header (owner 2026-11-30)
  banner: { height: BOX_H }, // taller for the course video board (owner 2026-12-08)
  photo: { position: "absolute", top: 0, left: 0, right: 0, height: BOX_H },
  // zIndex keeps the tilted painted buttons in front of the photo (their far half was hiding behind it on iPhone).
  // Buttons lower in the box (owner 2026-12-08: "down more"). The row is tipped back, so its visible bottom sits ~12pt
  // above the row's own bottom: 2 padding → buttons' bottom edge ~14pt above the box's bottom line, shadows a bit lower.
  bannerBottom: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 18, paddingBottom: 2, gap: 8, zIndex: 60 }, // buttons 16pt above the box bottom (owner 2026-12-08)
  // The Play button lies on a tipped-back patch of grass (owner 2026-12-08).
  buttons: { flexDirection: "row", transform: [{ perspective: GRASS_TILT.perspective }, { rotateX: `${GRASS_TILT.degrees}deg` }] },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  // Over the live sky now, so each carries a soft shadow to stay readable.
  statValue: { fontFamily: fonts.bold, fontSize: 25, color: colors.cream, textShadowColor: withAlpha(colors.black, 0.55), textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  statLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardGold, textShadowColor: withAlpha(colors.black, 0.6), textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
  // The video board stands on the fairway, its shadow just above the buttons (they start 248pt down).
  // A little farther down the hole (owner 2026-12-08: 80% was too far, "almost back to where it was"): drawn at 96% size
  // (GrassLeaderboard `far`; then "a little closer, just slightly"). It shrinks around its middle, so its feet land about 238pt down; the buttons start at 248.
  // zIndex: on iPhone, tilted (3D) things can tip "behind" the photo and get hidden; this keeps the board in front of it.
  // The board's bottom stays at 242.
  grass: { position: "absolute", top: 42, left: 8, right: 8, height: 206, paddingBottom: 6, alignItems: "center", justifyContent: "flex-end", zIndex: 50 },
  // Above the board, aligned with its right edge; the legs remain unobstructed.
  videoBar: { position: "absolute", top: -26, width: 320, height: 26, flexDirection: "row", justifyContent: "flex-end", alignItems: "center" },
  // Loading / error message on the board screen.
  message: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  link: { color: colors.boardLink, textDecorationLine: "underline" },
});

