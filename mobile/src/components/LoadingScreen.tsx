import { useEffect, useRef } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { colors } from "~/lib/theme.ts";

export function LoadingScreen() {
  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(shimmer, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(shimmer, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [shimmer]);
  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <Animated.View pointerEvents="none" style={[styles.glow, { opacity: shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }), transform: [{ translateY: shimmer.interpolate({ inputRange: [0, 1], outputRange: [24, -18] }) }] }]}>
        <LinearGradient colors={["rgba(201,168,110,0)", "rgba(201,168,110,0.10)", "rgba(201,168,110,0.34)"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <BalataLogo light />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.darkBackground, overflow: "hidden" },
  glow: { position: "absolute", left: 0, right: 0, bottom: -24, height: "64%" },
});
