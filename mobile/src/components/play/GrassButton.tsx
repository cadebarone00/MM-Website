import { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";
import { NOON_SHADOW, type Shadow } from "~/lib/sun.ts";

/**
 * A button hovering over the fairway (owner 2026-12-08: Play + Import "on the grass", "3D with our depth like match box",
 * then "make it really look like a 3D hovering button"). Put it in a row that is tipped back (rotateX) so it lies over the
 * grass like TV's on-field graphics.
 * - A solid slab: lit top face with a bright rim, and a shaded side wall under it (lighter where it meets the face, darker
 *   at the bottom) with a crisp line where the face ends.
 * - It floats, standing still: a soft, blurred shadow sits on the grass with a gap below the slab. Pressing pushes it down
 *   toward its shadow.
 * "gold" = gold face, dark letters (Play); "green" = the lighter green face, white letters (Import).
 */
export function GrassButton({ label, tone, onPress, disabled = false, accessibilityLabel, slot, gap, shadow = NOON_SHADOW, badge }: {
  label: string; tone: "gold" | "green"; onPress: () => void; disabled?: boolean; accessibilityLabel?: string; badge?: string | null;
  /** Where the sun throws its shadow (sun.ts); defaults to a gentle midday shadow. */
  shadow?: Shadow;
  /** Which side of the tipped row it's on (-1 left, 0 alone in the middle, 1 right) and the gap between buttons, for the side-wall fix below. */
  slot: -1 | 0 | 1; gap: number;
}) {
  const look = LOOKS[tone];
  const [width, setWidth] = useState(0);
  // The side wall lies in the tipped plane, so perspective draws it a bit wider (and pushed outward from the row's middle)
  // than the face's front edge — it read as a box flaring out at the bottom. A real side wall stands straight up, exactly
  // as wide as the face's front edge, so shrink it back by that amount, around the row's middle (owner 2026-12-08).
  const fromMiddle = slot * (width + gap) / 2;
  const sideFix = { transform: [{ translateX: -fromMiddle * (1 - SIDE_SQUEEZE) }, { scaleX: SIDE_SQUEEZE }] };
  // Floats still (owner 2026-12-08: no bobbing). Only a press moves it: down toward its shadow, which darkens a touch.
  const press = useRef(new Animated.Value(0)).current;
  const pushTo = (value: number) => Animated.timing(press, { toValue: value, duration: 110, useNativeDriver: true }).start();
  const lift = press.interpolate({ inputRange: [0, 1], outputRange: [0, HOVER - 2] });
  const shadowScale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  // The sun decides the shadow (owner 2026-12-08): it slides away from the sun, stretches when the sun is low, fades at night.
  const sunDark = Math.min(1, shadow.opacity / 0.4);
  const shadowOpacity = press.interpolate({ inputRange: [0, 1], outputRange: [0.85 * sunDark, sunDark] });
  const sunShift = { translateX: shadow.dx * shadow.length * 9, translateY: 2 - shadow.away * shadow.length * 5 };
  const sunStretch = { scaleX: 1 + Math.abs(shadow.dx) * shadow.length * 0.06, scaleY: 1 + Math.abs(shadow.away) * shadow.length * 0.08 };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${accessibilityLabel ?? label}${badge ? `, ${badge} pending round invitations` : ""}`} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      onPressIn={() => pushTo(1)} onPressOut={() => pushTo(0)} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={[styles.hit, disabled && styles.dim]}>
      {/* The shadow on the grass: soft and blurred, with a gap under the slab so it reads as hovering. */}
      <Animated.View pointerEvents="none" style={[styles.shadow, { shadowRadius: 4 + shadow.blur * 6, opacity: shadowOpacity, transform: [{ translateX: sunShift.translateX }, { translateY: sunShift.translateY }, { scaleX: sunStretch.scaleX }, { scaleY: sunStretch.scaleY }, { scale: shadowScale }] }]} />
      <Animated.View style={[styles.slab, { transform: [{ translateY: lift }] }]}>
        {/* Side wall: shaded from where it meets the face down to its dark bottom. */}
        <LinearGradient colors={look.side} style={[styles.side, sideFix]} />
        <View style={styles.face}>
          <LinearGradient colors={look.face} style={StyleSheet.absoluteFill} />
          <LinearGradient pointerEvents="none" colors={[withAlpha(colors.white, 0.32), withAlpha(colors.white, 0)]} locations={[0, 0.5]} style={StyleSheet.absoluteFill} />
          <Text style={[styles.text, { color: look.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label.toUpperCase()}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const LOOKS = {
  gold: { face: [colors.goldBright, colors.gold] as [string, string], side: ["#c9bc7c", "#8a7d45", "#5e5530"] as [string, string, string], text: colors.ink },
  green: { face: [colors.control, colors.raised] as [string, string], side: ["#1f5a42", "#123a2a", "#0a2419"] as [string, string, string], text: colors.white },
};

const FACE = 60;
/** How thick the slab looks. */
const EDGE = 9;
/** Gap between the slab's bottom and its shadow on the grass. */
const HOVER = 9;
const RADIUS = 12;
const HIT = FACE + EDGE + HOVER + 8;

/** How the row of grass buttons is tipped back (the caller applies it to the row). */
export const GRASS_TILT = { perspective: 420, degrees: 50 } as const;
/** How much bigger perspective draws a point `y` down the (tipped) button than the row's middle line. */
function magnify(y: number) {
  const z = (y - HIT / 2) * Math.sin((GRASS_TILT.degrees * Math.PI) / 180);
  return GRASS_TILT.perspective / (GRASS_TILT.perspective - z);
}
/** Side wall width so its bottom matches the face's front edge (about 0.98). */
const SIDE_SQUEEZE = magnify(FACE) / magnify(FACE + EDGE);
const styles = StyleSheet.create({
  hit: { flex: 1, height: HIT, justifyContent: "flex-start" },
  dim: { opacity: 0.6 },
  badge: { position: "absolute", top: -10, left: -10, minWidth: 24, height: 24, paddingHorizontal: 4, borderRadius: radius.control, backgroundColor: "#d71920", alignItems: "center", justifyContent: "center" },
  badgeText: { color: colors.white, fontFamily: fonts.bold, fontSize: 14, textAlign: "center" },
  slab: { height: FACE + EDGE },
  side: { position: "absolute", left: 0, right: 0, top: RADIUS, height: FACE + EDGE - RADIUS, borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS },
  face: { height: FACE, borderRadius: RADIUS, overflow: "hidden", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: withAlpha(colors.white, 0.45), borderBottomColor: withAlpha(colors.black, 0.35) },
  // Soft blurred shadow, tucked in so its blur never spills past the slab's bottom corners (that made them look flared).
  shadow: { position: "absolute", left: 14, right: 14, top: EDGE + HOVER + 4, height: FACE - 10, borderRadius: RADIUS + 4,
    backgroundColor: withAlpha(colors.black, 0.24), shadowColor: colors.black, shadowOpacity: 0.55, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  // Our font (Spectral) in caps (owner font rule: Spectral everywhere).
  text: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: 3 },
});
