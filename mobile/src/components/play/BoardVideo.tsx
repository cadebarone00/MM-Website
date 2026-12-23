import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { requireOptionalNativeModule } from "expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Slider from "@react-native-community/slider";
import { SymbolView, type SFSymbol } from "expo-symbols";
import type { VideoPlayer, VideoSource } from "expo-video";
import { apiGet } from "~/lib/api.ts";
import { countdown, DEFAULT_SOUND, lockLeft, seenKey, SOUND_KEY, soundFromSaved, videoButtons, type VideoButton, type VideoPhase, type VideoSound } from "~/lib/boardVideo.ts";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";

/** Old app builds don't have the native video player; they simply never show a board video. */
export const BOARD_VIDEO_AVAILABLE = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;

type ExpoVideo = typeof import("expo-video");
// Picked once per app run (the native module is either there or not), so the hook below is always called the same way.
const video: ExpoVideo | null = BOARD_VIDEO_AVAILABLE ? (require("expo-video") as ExpoVideo) : null;
const usePlayer: (source: VideoSource) => VideoPlayer | null = video
  ? (source) => video.useVideoPlayer(source, (p) => { p.loop = false; p.timeUpdateEventInterval = 0.5; })
  : () => null;

/** What the board needs: the video for its screen (null when stopped) and the buttons that sit above it. */
export type BoardVideoParts = { phase: VideoPhase; screen: ReactNode | null; controls: ReactNode };

/**
 * The board video player (project_specs.md "Maroon Masters board video", owner 2026-12-08). `autoPlay` starts the first
 * play by itself (Pause / Stop locked for `lockSeconds`; `onAutoPlayed` runs once so the caller can remember it).
 * `active` false (tab not showing) pauses it; coming back carries on. No source / old build = null (normal board).
 */
export function useBoardVideo({ source, autoPlay = false, lockSeconds, active = true, onAutoPlayed }: {
  source: { uri: string } | number | null; autoPlay?: boolean; lockSeconds: number; active?: boolean; onAutoPlayed?: () => void;
}): BoardVideoParts | null {
  const player = usePlayer(source);
  const [phase, setPhase] = useState<VideoPhase>("idle");
  const [firstPlay, setFirstPlay] = useState(false);
  const [played, setPlayed] = useState(0);
  const [sound, setSound] = useState<VideoSound>(DEFAULT_SOUND);
  const autoStarted = useRef(false);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(SOUND_KEY).then((raw) => { if (live) setSound(soundFromSaved(raw)); }).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!player) return;
    player.muted = sound.muted;
    player.volume = sound.volume;
  }, [player, sound]);

  const reset = useCallback(() => {
    if (player) { player.pause(); player.currentTime = 0; }
    setPhase("idle");
    setFirstPlay(false);
    setPlayed(0);
  }, [player]);

  // A new video (new player) always starts from the top, stopped.
  useEffect(() => {
    setPhase("idle"); setFirstPlay(false); setPlayed(0);
    if (!player) return;
    const time = player.addListener("timeUpdate", ({ currentTime }) => setPlayed(currentTime));
    const end = player.addListener("playToEnd", reset);
    return () => { time.remove(); end.remove(); };
  }, [player, reset]);

  const start = useCallback(() => {
    if (!player) return;
    player.currentTime = 0;
    player.play();
    setPlayed(0);
    setPhase("playing");
  }, [player]);

  useEffect(() => {
    if (!player || !autoPlay || autoStarted.current || !source) return;
    autoStarted.current = true;
    setFirstPlay(true);
    start();
    onAutoPlayed?.();
  }, [player, autoPlay, source, start, onAutoPlayed]);
  // Let a later auto-play happen again (the Leaderboard Sim's "replay first play").
  useEffect(() => { if (!autoPlay) autoStarted.current = false; }, [autoPlay]);

  // Leaving the tab pauses the sound; coming back carries on.
  useEffect(() => {
    if (!player || phase !== "playing") return;
    if (active) player.play(); else player.pause();
  }, [player, active, phase]);

  if (!player || !source || !video) return null;
  const locked = lockLeft(firstPlay, played, lockSeconds);
  const press = (button: VideoButton) => {
    if (button === "play") { setFirstPlay(false); start(); }
    else if (button === "resume") { player.play(); setPhase("playing"); }
    else if (locked > 0) return;
    else if (button === "pause") { player.pause(); setPhase("paused"); }
    else reset();
  };
  // Video slider: jump to a spot (not while the first play is locked).
  const seek = (fraction: number) => {
    const duration = player.duration;
    if (locked > 0 || !(duration > 0)) return;
    const at = Math.min(duration, Math.max(0, fraction * duration));
    player.currentTime = at;
    setPlayed(at);
  };
  const changeSound = (next: VideoSound, save: boolean) => {
    setSound(next);
    if (save) AsyncStorage.setItem(SOUND_KEY, JSON.stringify(next)).catch(() => {});
  };
  const { VideoView } = video;
  const screen = phase === "idle" ? null
    : <VideoView player={player} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} surfaceType="textureView" pointerEvents="none" style={StyleSheet.absoluteFill} />;
  const controls = <BoardVideoControls phase={phase} locked={locked} sound={sound} played={played} duration={player.duration} onPress={press} onSound={changeSound} onSeek={seek} />;
  return { phase, screen, controls };
}

/** The server's answer (/api/app/board-video): a short-lived link for trip members, null for everyone else. */
export type MemberBoardVideo = { id: string; title: string; url: string; lockSeconds: number; seenKey: string } | null;
// Asked once per app run (links last 6 h; asked again after 5).
let cached: { at: number; video: MemberBoardVideo } | null = null;
const FRESH_MS = 5 * 60 * 60 * 1000;

/**
 * The real Play tab's board video: asks the server whether this account gets one, auto-plays it the first time on this
 * phone for this account (then remembers), and pauses while the tab isn't showing. Server down / not a member = null.
 */
export function useMemberBoardVideo(active: boolean): BoardVideoParts | null {
  const [reply, setReply] = useState<MemberBoardVideo>(cached?.video ?? null);
  const [autoPlay, setAutoPlay] = useState(false);
  useEffect(() => {
    if (!active || !BOARD_VIDEO_AVAILABLE) return;
    if (cached && Date.now() - cached.at < FRESH_MS) { setReply(cached.video); return; }
    let live = true;
    void apiGet<{ video?: MemberBoardVideo }>("/api/app/board-video").then((result) => {
      if (!result.ok) return; // keep what we had; try again next time the tab opens
      cached = { at: Date.now(), video: result.data.video ?? null };
      if (live) setReply(cached.video);
    });
    return () => { live = false; };
  }, [active]);
  const key = reply?.seenKey ?? null;
  useEffect(() => {
    if (!key) { setAutoPlay(false); return; }
    let live = true;
    AsyncStorage.getItem(seenKey(key)).then((seen) => { if (live) setAutoPlay(seen === null); }).catch(() => {});
    return () => { live = false; };
  }, [key]);
  const url = reply?.url ?? null;
  const source = useMemo(() => (url ? { uri: url } : null), [url]);
  const onAutoPlayed = useCallback(() => { if (key) AsyncStorage.setItem(seenKey(key), "1").catch(() => {}); }, [key]);
  return useBoardVideo({ source, autoPlay, lockSeconds: reply?.lockSeconds ?? 120, active, onAutoPlayed });
}

const ICONS: Record<VideoButton, SFSymbol> = { play: "play.fill", resume: "play.fill", pause: "pause.fill", stop: "stop.fill" };
const LABELS: Record<VideoButton, string> = { play: "Play video", resume: "Resume video", pause: "Pause video", stop: "Stop video" };

/**
 * Sits above the board, right-aligned: ▶ Play Video when stopped; while a video is on, sound
 * (mute + volume), the video slider, ⏸ / ▶ and ■, and a hide / show button that tucks all of it away except itself.
 */
export function BoardVideoControls({ phase, locked, sound, played, duration, onPress, onSound, onSeek }: {
  phase: VideoPhase; locked: number; sound: VideoSound; played: number; duration: number;
  onPress: (button: VideoButton) => void; onSound: (sound: VideoSound, save: boolean) => void; onSeek: (fraction: number) => void;
}) {
  const [open, setOpen] = useState(true);
  // While dragging the video slider, the thumb follows the finger instead of the playing video.
  const [drag, setDrag] = useState<number | null>(null);
  if (phase === "idle") {
    return (
      <Pressable hitSlop={9} accessibilityRole="button" accessibilityLabel="Play video" onPress={() => onPress("play")} style={({ pressed }) => [styles.pill, styles.playPill, pressed && styles.pressed]}>
        <SymbolView name="play.fill" size={12} tintColor={colors.cream} />
        <Text style={styles.playText}>PLAY VIDEO</Text>
      </Pressable>
    );
  }
  const toggle = (
    <Pressable hitSlop={9} accessibilityRole="button" accessibilityLabel={open ? "Hide video settings" : "Show video settings"} accessibilityState={{ expanded: open }}
      onPress={() => setOpen((v) => !v)} style={({ pressed }) => [styles.pill, styles.iconPill, pressed && styles.pressed]}>
      <SymbolView name={open ? "chevron.right" : "chevron.left"} size={13} tintColor={colors.cream} />
    </Pressable>
  );
  if (!open) return toggle;
  const quiet = sound.muted || sound.volume === 0;
  const speaker: SFSymbol = quiet ? "speaker.slash.fill" : sound.volume < 0.34 ? "speaker.wave.1.fill" : sound.volume < 0.67 ? "speaker.wave.2.fill" : "speaker.wave.3.fill";
  const known = duration > 0;
  const progress = drag ?? (known ? Math.min(1, played / duration) : 0);
  return (
    <View style={styles.row}>
      <View style={[styles.pill, styles.soundPill]}>
        <Pressable accessibilityRole="button" accessibilityLabel={quiet ? "Turn sound on" : "Turn sound off"} hitSlop={9}
          onPress={() => onSound(quiet ? { muted: false, volume: sound.volume || 0.5 } : { ...sound, muted: true }, true)}>
          <SymbolView name={speaker} size={15} tintColor={colors.cream} />
        </Pressable>
        <Slider style={styles.volume} minimumValue={0} maximumValue={1} value={sound.muted ? 0 : sound.volume} accessibilityLabel="Volume"
          minimumTrackTintColor={colors.goldBright} maximumTrackTintColor={withAlpha(colors.white, 0.25)} thumbTintColor={colors.cream}
          onValueChange={(volume) => onSound({ muted: false, volume }, false)} onSlidingComplete={(volume) => onSound({ muted: volume === 0, volume }, true)} />
      </View>
      {/* Video slider + time; while the first play is locked it can't be moved and the time is the unlock countdown in gold. */}
      <View style={[styles.pill, styles.progressPill]}>
        <Slider style={styles.progress} minimumValue={0} maximumValue={1} value={progress} disabled={locked > 0 || !known} accessibilityLabel="Video position"
          minimumTrackTintColor={colors.goldBright} maximumTrackTintColor={withAlpha(colors.white, 0.25)} thumbTintColor={locked > 0 ? withAlpha(colors.cream, 0.4) : colors.cream}
          onSlidingStart={setDrag} onValueChange={(v) => { if (drag !== null) setDrag(v); }} onSlidingComplete={(v) => { setDrag(null); onSeek(v); }} />
        <Text style={[styles.time, locked > 0 && styles.lock]} accessibilityLabel={locked > 0 ? `Pause and stop unlock in ${locked} seconds` : undefined}>
          {locked > 0 ? countdown(locked) : countdown(drag !== null && known ? drag * duration : played)}
        </Text>
      </View>
      {videoButtons(phase).map((button) => {
        const off = locked > 0 && button !== "resume";
        return (
          <Pressable hitSlop={9} key={button} accessibilityRole="button" accessibilityLabel={LABELS[button]} accessibilityState={{ disabled: off }} disabled={off}
            onPress={() => onPress(button)} style={({ pressed }) => [styles.pill, styles.iconPill, off && styles.off, pressed && styles.pressed]}>
            <SymbolView name={ICONS[button]} size={13} tintColor={colors.cream} />
          </Pressable>
        );
      })}
      {toggle}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5 },
  pill: { height: 26, borderRadius: 13, backgroundColor: "rgba(17,20,19,0.86)", borderWidth: 1, borderColor: withAlpha(colors.white, 0.14), alignItems: "center", justifyContent: "center" },
  playPill: { flexDirection: "row", gap: 5, paddingHorizontal: 11 },
  playText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, color: colors.cream },
  soundPill: { flexDirection: "row", paddingLeft: 8, paddingRight: 2 },
  volume: { width: 56, height: 26 },
  progressPill: { flex: 1, flexDirection: "row", paddingRight: 8 },
  progress: { flex: 1, height: 26 },
  time: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.5, color: colors.cream, minWidth: 26, textAlign: "right" },
  iconPill: { width: 26 },
  lock: { color: colors.goldBright },
  off: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
