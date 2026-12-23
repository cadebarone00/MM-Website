import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { BallMarker } from "~/components/BallMarker.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/** A few Balata coins lying around the bag: x / y inside the 150 × 110 stage, size, tilt. */
const COINS = [
  { x: 4, y: 91, s: 22, r: -6 },
  { x: 26, y: 96, s: 18, r: 4 },
  { x: 108, y: 95, s: 20, r: 6 },
  { x: 128, y: 90, s: 16, r: -4 },
];

/**
 * No coins on a bet yet (owner 2026-12-17): an empty, slumped money bag with a fly
 * looping around it, and one snarky line in white.
 */
/** Fly paths around the bag's top (x / y offsets per step) and how long one lap takes. */
const FLIES = [
  { ms: 2600, x: [0, 34, 46, 30, 0, -32, -46, -28, 0], y: [-58, -50, -30, -12, -20, -10, -32, -52, -58] },
  // The other way round, wider and slower.
  { ms: 3400, x: [0, -40, -54, -36, 0, 38, 54, 34, 0], y: [-44, -56, -36, -16, -6, -18, -40, -58, -44] },
  // A quick little figure eight up high.
  { ms: 1900, x: [0, 18, 26, 14, 0, -14, -26, -18, 0], y: [-62, -72, -62, -52, -62, -72, -62, -52, -62] },
];

export function EmptyMoneyBag() {
  return (
    <View style={styles.wrap}>
      <View style={styles.stage}>
        <Svg width={110} height={110} viewBox="0 0 110 110">
          {/* Slumped, empty sack */}
          <Path d="M30 36 Q55 28 80 36 L68 50 Q92 62 88 88 Q86 100 55 100 Q24 100 22 88 Q18 66 42 50 Z" fill="#c9a86a" opacity={0.85} />
          <Ellipse cx={55} cy={36} rx={25} ry={6} fill="#5a4220" />
          <Path d="M30 36 Q55 44 80 36" stroke="#8a6a35" strokeWidth={4} strokeLinecap="round" fill="none" />
          <Path d="M34 80 Q55 72 76 84" stroke="#8a6a35" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.6} />
          <Path d="M48 62 Q52 66 50 70" stroke="#8a6a35" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.5} />
        </Svg>
        {COINS.map((c, i) => <View key={i} style={[styles.coin, { left: c.x, top: c.y }]}>
          <View style={[styles.shadow, { width: c.s + 4, height: c.s * 0.42, borderRadius: c.s, top: c.s * 0.34, left: -2 }]} />
          <View style={{ transform: [{ rotate: `${c.r}deg` }, { scaleY: 0.4 }] }}>
            <BallMarker size={c.s} color={colors.gold} />
          </View>
        </View>)}
        {FLIES.map((f, i) => <Fly key={i} {...f} />)}
      </View>
      <Text style={styles.line}>Scared money don't make money.</Text>
    </View>
  );
}

const STEPS = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];

/** One fly looping along its own path, flapping its wings. */
function Fly({ ms, x, y }: { ms: number; x: number[]; y: number[] }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, ms]);
  const tx = t.interpolate({ inputRange: STEPS, outputRange: x });
  const ty = t.interpolate({ inputRange: STEPS, outputRange: y });
  const flap = t.interpolate({ inputRange: [0, 0.03, 0.06, 0.09, 0.12, 1], outputRange: [1, 0.4, 1, 0.4, 1, 1] });
  return (
    <Animated.View style={[styles.fly, { transform: [{ translateX: tx }, { translateY: ty }] }]}>
      <Svg width={16} height={14} viewBox="0 0 16 14">
        <Ellipse cx={8} cy={9} rx={3.2} ry={2.6} fill="#111" />
        <Circle cx={10.6} cy={8.2} r={1.4} fill="#111" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: flap }]}>
        <Svg width={16} height={14} viewBox="0 0 16 14">
          <Ellipse cx={6} cy={4.5} rx={3} ry={2} fill="rgba(255,255,255,0.75)" />
          <Ellipse cx={9.5} cy={4} rx={2.6} ry={1.8} fill="rgba(255,255,255,0.6)" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 18 },
  stage: { width: 150, height: 110, alignItems: "center", justifyContent: "center" },
  coin: { position: "absolute" },
  shadow: { position: "absolute", backgroundColor: "rgba(0,0,0,0.35)" },
  fly: { position: "absolute", left: 67, top: 55, width: 16, height: 14 },
  line: { fontFamily: fonts.semibold, fontSize: 17, color: "#ffffff", textAlign: "center" },
});
