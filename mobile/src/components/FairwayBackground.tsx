import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, AppState, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { chooseFairwayMode, clampTint } from "~/lib/fairwayBackground.ts";
import { colors } from "~/lib/theme.ts";

const VIDEO = require("../../assets/video/fairway-loop.mp4");
const FRIENDS_VIDEO = require("../../assets/video/fairway-friends.mp4");
const FRIENDS_POSTER = require("../../assets/video/fairway-friends.jpg");
const POSTER = require("../../assets/video/fairway-loop.jpg");

/** Old app builds don't have the native video player yet; they get the still poster instead of crashing. */
const VIDEO_AVAILABLE = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;

/**
 * The slow, blurred, green-tinted drone fairway that plays behind a page (spec: 2026-12-08-fairway-background-design.md).
 * Fills its parent; children sit on top. `tint` 0–1 sets how dark the green layer is (default 0.45).
 */
export function FairwayBackground({ tint, children, style, friendsCut = false }: { tint?: number; children?: ReactNode; style?: StyleProp<ViewStyle>; friendsCut?: boolean }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; sub.remove(); };
  }, []);
  const mode = chooseFairwayMode({ videoAvailable: VIDEO_AVAILABLE, reduceMotion });

  return (
    <View style={[styles.fill, style]}>
      {/* Poster is always underneath, so nothing flashes before the first video frame. */}
      <Image source={friendsCut ? FRIENDS_POSTER : POSTER} contentFit="cover" pointerEvents="none" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
      {mode === "video" && <FairwayVideo source={friendsCut ? FRIENDS_VIDEO : VIDEO} />}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.maroon900, opacity: clampTint(tint) }]} />
      {children}
    </View>
  );
}

/** Only mounted when the native player exists, so `expo-video` is never loaded on builds without it. */
function FairwayVideo({ source }: { source: number }) {
  const { useVideoPlayer, VideoView } = require("expo-video") as typeof import("expo-video");
  const player = useVideoPlayer(source, (p) => { p.loop = true; p.muted = true; p.play(); });

  // Play only while this screen is in front and the app is open.
  useFocusEffect(useCallback(() => {
    if (AppState.currentState === "active") player.play();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") player.play(); else player.pause(); });
    return () => { sub.remove(); player.pause(); };
  }, [player]));

  return <VideoView player={player} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} surfaceType="textureView" pointerEvents="none" style={StyleSheet.absoluteFill} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.maroon900 },
});
