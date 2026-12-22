import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";

import { LaunchBackdrop } from "~/components/LaunchBackdrop.tsx";
import { colors } from "~/lib/theme.ts";
const SNOWBANK = require("../../../assets/landing-christmas-snowbank.png");
const WORDMARK = require("../../../assets/landing-christmas-wordmark.png");
const FLAKES = [
  [5, 3, 0], [15, 4, 0.22], [24, 2, 0.55], [34, 3, 0.81], [43, 2, 0.37],
  [53, 4, 0.12], [62, 3, 0.65], [72, 2, 0.28], [81, 4, 0.73], [92, 3, 0.45],
  [8, 2, 0.42], [19, 2, 0.69], [28, 3, 0.16], [39, 2, 0.61], [48, 3, 0.91],
  [58, 2, 0.33], [67, 3, 0.86], [77, 2, 0.52], [87, 3, 0.24], [97, 2, 0.77],
] as const;

export function ChristmasLanding({ loading = false, wordmark = true }: { loading?: boolean; wordmark?: boolean }) {
  const { height } = useWindowDimensions();
  const [sceneHeight, setSceneHeight] = useState(height);
  const progress = useRef(new Animated.Value(0)).current;
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReducedMotion(enabled); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReducedMotion);
    return () => { active = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: true }));
    animation.start();
    return () => { animation.stop(); progress.setValue(0); };
  }, [progress, reducedMotion]);
  return <View style={styles.page} onLayout={(event) => setSceneHeight(event.nativeEvent.layout.height)}>
    <LaunchBackdrop />
    {!reducedMotion && FLAKES.map(([left, size, offset]) => <Animated.View key={left} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.flake, {
      left: `${left}%`,
      transform: [{ translateY: Animated.modulo(Animated.add(progress, offset), 1).interpolate({ inputRange: [0, 1], outputRange: [-20, sceneHeight] }) }],
    }]}><View style={{ width: size * (loading ? 4 : 3), height: size * (loading ? 4 : 3), alignItems: "center", justifyContent: "center" }}>
      {[0, 60, 120].map((angle) => <View key={angle} style={[styles.snowArm, { width: size * (loading ? 4 : 3), transform: [{ rotate: `${angle}deg` }] }]} />)}
    </View></Animated.View>)}
    <Image source={SNOWBANK} contentFit="cover" pointerEvents="none" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
    {wordmark && <Image source={WORDMARK} contentFit="cover" pointerEvents="none" accessibilityLabel="Balata with a Santa hat" accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />}
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, overflow: "hidden", backgroundColor: colors.darkBackground },
  flake: { position: "absolute", top: 0 },
  snowArm: { position: "absolute", height: 1.5, borderRadius: 1, backgroundColor: colors.white },
});
