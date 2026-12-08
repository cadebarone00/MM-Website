import { useEffect, useCallback, useState, type ReactNode } from "react";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { roundStats } from "@/lib/profile/roundStats";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { readPhoneRound } from "~/lib/roundStore.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { playBoxLines, type PlayBoxRound } from "~/lib/playBoxLook.ts";
import { GrassLeaderboard } from "~/components/play/GrassLeaderboard.tsx";
import { useMemberBoardVideo, type BoardVideoParts } from "~/components/play/BoardVideo.tsx";
import { GRASS_TILT, GrassButton } from "~/components/play/GrassButton.tsx";
import { placeFromClock, shadowFromSun, sunPosition, type Place } from "~/lib/sun.ts";
import { useLiveWeather } from "~/lib/useLiveWeather.ts";
import { skyLook } from "~/lib/sky.ts";
import { DEFAULT_SCENE, dimShadow, type WeatherScene } from "~/lib/weatherScene.ts";
import { LivingSky, skyTopColor } from "~/components/play/LivingSky.tsx";
import { useReduceMotion, useScreenFocused } from "~/lib/motion.ts";
import { useClock } from "~/lib/useClock.ts";
import type { BoardData, PageId } from "~/lib/boardPages.ts";
import { colors, fonts, lift } from "~/lib/theme.ts";

// Fairway + green photo (owner 2026-12-08: more grass for On the grass). Old tee box photo kept at assets/images/tee-box.jpg.
/** Space between the Play and Import buttons. */
const BUTTON_GAP = 12;
/** The Play box height (the photo / living sky fills it). */
const BOX_H = 320;
// The photo fills the whole box and melts into the box green only in the last few points, so real grass shows under the
// painted Play + Import buttons (owner 2026-12-08).
const FADE = [0, 0.08, 0.3, 0.62, 0.88, 1].map(a => `${lift.shineBottom}${Math.round(a * 255).toString(16).padStart(2, "0")}`) as [string, string, ...string[]];
const FADE_AT = [0.86, 0.9, 0.93, 0.96, 0.985, 1] as [number, number, ...number[]];

type Active = { id: string; name: string; place: string };
type Look = { status: "loading" } | { status: "active"; round: Active } | { status: "none" } | { status: "error" };

/** What the Play box shows: loading / error / no round / a round at some point (playBoxLook.ts). */
export type PlayBox = { status: "loading" } | { status: "error"; onRetry: () => void } | { status: "none" } | { status: "round"; round: PlayBoxRound };
export type PlayStats = { average: number | null; handicap: number | null | undefined; rounds: number | null };

export function ActiveBoard({ header, topInset = 0, onSkyTop }: { header: ReactNode; topInset?: number; onSkyTop?: (color: string) => void }) {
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

  // The real weather where the phone is (US only; elsewhere / location off = the default sky).
  const weather = useLiveWeather();
  // The Maroon Masters board video: members only, auto-plays the first time, pauses off-tab.
  const video = useMemberBoardVideo(useScreenFocused());
  const rounds = profile?.rounds.status === "ok" ? profile.rounds.value : null;
  let average: number | null = null;
  try { average = rounds ? roundStats(rounds)?.average18 ?? null : null; } catch { average = null; }
  // Phase 1: only Play rounds are known here, with no live score yet (Phase 2 wires the live-round reply).
  const box: PlayBox = look.status === "active"
    ? { status: "round", round: { kind: "play", event: look.round.name, roundLabel: null, point: "playing", toPar: null, thru: null, hole: null, match: null, place: null } }
    : look.status === "error" ? { status: "error", onRetry: () => { setLook({ status: "loading" }); void load(() => true); } } : look;
  const play = () => {
    if (look.status === "active") router.push({ pathname: "/rounds/[id]", params: { id: look.round.id } });
    else if (look.status === "none") router.push({ pathname: "/courses/search", params: { for: "play" } });
  };
  return (
    <PlayBoardView onSkyTop={onSkyTop} topInset={topInset} scene={weather.scene} place={weather.place} header={header} stats={{ average, handicap: profile?.modernStats?.handicapIndex, rounds: rounds === null ? null : rounds.length }} box={box}
      onPlay={play} onImport={() => router.push("/rounds/import")} video={video} />
  );
}

/**
 * The Play tab's top: the stats box and the tee box Play banner. Draws only: the real tab and the Play tab simulator
 * (/dev/play-tab) both use it.
 */
export function PlayBoardView({ header, stats, box, onPlay, onImport, board, pin, now = null, scene = DEFAULT_SCENE, place = null, topInset = 0, onSkyTop, video = null, sponsors }: {
  header: ReactNode; stats: PlayStats; box: PlayBox; onPlay: () => void; onImport: () => void;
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
  /** What's on the board's side sponsor panels (Leaderboard Sim for now). */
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
  // Not in a round, the board's Your stats page shows the same numbers as the stats box (unless told otherwise).
  const idleStats = { avg: stats.average === null ? "N/A" : stats.average.toFixed(1), hcp: stats.handicap == null ? "N/A" : formatHandicapIndex(stats.handicap), rounds: stats.rounds === null ? "N/A" : String(stats.rounds) };
  const data: BoardData = { idle: { lastRound: null, upNext: null, stats: idleStats }, ...board, round: box.status === "round" ? box.round : null };
  const notice = box.status === "loading"
    ? <><ActivityIndicator size="small" color={colors.cream} /><Text style={styles.message}>Looking For Your Round…</Text></>
    : box.status === "error"
      ? <Text style={styles.message} numberOfLines={2}>Couldn&apos;t load your active round.{" "}<Text style={styles.link} accessibilityRole="button" onPress={box.onRetry}>Try again</Text></Text>
      : null;
  const disabled = box.status === "loading" || box.status === "error";
  const label = lines?.button ?? "Play";
  return (
    <View style={styles.board}>
      {/* One box from the very top of the phone (owner 2026-12-08): the live scene fills it and runs up behind the clock, so it
          looks like it's coming out of the top of the phone; the logo, Balata Live and the stats float on top of the sky. */}
      <GoldBox flushTop topGlow={false} outline="none" aboveColor={topColor}>
        {/* The living sky + light for the time of day (owner 2026-12-08), with the photo split into sky / mountains / ground. */}
        <LivingSky look={sky} height={BOX_H} scene={scene} paused={!focused} still={reduceMotion} when={clock} place={skyPlace} sun={sun} />
        <View style={{ paddingTop: topInset }}>
          {header}
          <View style={styles.summary}>
            {/* Achievements comes later (owner 2026-11-29); Rounds holds its spot until then. */}
            {/* Handicap moved up here from the Play circle (owner 2026-11-30). */}
            {[["AVG Score", stats.average === null ? "N/A" : stats.average.toFixed(1)], ["Handicap", stats.handicap == null ? "N/A" : formatHandicapIndex(stats.handicap)], ["Rounds", stats.rounds === null ? "N/A" : String(stats.rounds)]].map(([name, value]) => (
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
          <GrassLeaderboard data={data} pin={pin} notice={notice} screen={video?.screen} sponsors={sponsors} far={0.96} shadow={shadow} night={sky.night} />
          {/* Board video buttons (owner 2026-12-08): at the board's feet, over its legs, right-aligned. The board never moves. */}
          {video && <View pointerEvents="box-none" style={styles.videoBar}>{video.controls}</View>}
        </View>
        <View pointerEvents="box-none" style={styles.bannerBottom}>
          <View style={styles.buttons}>
            {/* Play + Import painted side by side on the fairway (owner 2026-12-08). */}
            <GrassButton shadow={shadow} slot={-1} gap={BUTTON_GAP} label={label} tone="gold" onPress={onPlay} disabled={disabled} accessibilityLabel={lines ? `${label}: ${lines.title.toLowerCase()}` : "Play a round"} />
            <GrassButton shadow={shadow} slot={1} gap={BUTTON_GAP} label="Import" tone="green" onPress={onImport} accessibilityLabel="Import a round" />
          </View>
        </View>
        </View>
      </GoldBox>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { marginBottom: 8, gap: 8 },
  summary: { flexDirection: "row", paddingTop: 4, paddingBottom: 16 }, // 12pt closer to the Balata header (owner 2026-11-30)
  banner: { height: BOX_H }, // taller for the course video board (owner 2026-12-08)
  photo: { position: "absolute", top: 0, left: 0, right: 0, height: BOX_H },
  // zIndex keeps the tilted painted buttons in front of the photo (their far half was hiding behind it on iPhone).
  // Buttons lower in the box (owner 2026-12-08: "down more"). The row is tipped back, so its visible bottom sits ~12pt
  // above the row's own bottom: 2 padding → buttons' bottom edge ~14pt above the box's bottom line, shadows a bit lower.
  bannerBottom: { flex: 1, justifyContent: "flex-end", paddingHorizontal: 18, paddingBottom: 2, gap: 8, zIndex: 60 }, // buttons 16pt above the box bottom (owner 2026-12-08)
  // Play + Import share ONE tipped-back patch of grass, so the two painted buttons lie parallel (owner 2026-12-08).
  buttons: { flexDirection: "row", gap: BUTTON_GAP, transform: [{ perspective: GRASS_TILT.perspective }, { rotateX: `${GRASS_TILT.degrees}deg` }] },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  // Over the live sky now, so each carries a soft shadow to stay readable.
  statValue: { fontFamily: fonts.bold, fontSize: 25, color: colors.cream, textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  statLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.boardGold, textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
  // The video board stands on the fairway, its shadow just above the buttons (they start 248pt down).
  // A little farther down the hole (owner 2026-12-08: 80% was too far, "almost back to where it was"): drawn at 96% size
  // (GrassLeaderboard `far`; then "a little closer, just slightly"). It shrinks around its middle, so its feet land about 238pt down; the buttons start at 248.
  // zIndex: on iPhone, tilted (3D) things can tip "behind" the photo and get hidden; this keeps the board in front of it.
  // The board's bottom stays at 242; the extra 6pt below it (paddingBottom) is room for the board video buttons at its feet.
  grass: { position: "absolute", top: 42, left: 8, right: 8, height: 206, paddingBottom: 6, alignItems: "center", justifyContent: "flex-end", zIndex: 50 },
  // Over the board's legs, just under the screen (~220-246pt down; the Play / Import buttons start at 248). As wide as the
  // board (334pt drawn at 96%), so the buttons line up with its right edge.
  videoBar: { position: "absolute", bottom: 2, width: 320, height: 26, flexDirection: "row", justifyContent: "flex-end", alignItems: "center" },
  // Loading / error message on the board screen.
  message: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  link: { color: colors.boardLink, textDecorationLine: "underline" },
});

