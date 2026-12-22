import { useRef, useState } from "react";
import { Animated, PanResponder, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { colors, fonts, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

const HEIGHT = 48, THUMB = 42, PAD = 3;

/** Slide the knob all the way across to submit (owner 2026-12-20: Match Selection). Let go early and it springs back; so does a submit that didn't save. */
export function SlideToSubmit({ label, disabled = false, onSubmit }: { label: string; disabled?: boolean; onSubmit: () => Promise<boolean> }) {
  const tripColors = useTripColors();
  const x = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  const end = Math.max(1, width - THUMB - PAD * 2);
  const sending = useRef(false);
  const submit = async () => {
    if (sending.current || latest.current.disabled) return back();
    sending.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Animated.timing(x, { toValue: latest.current.end, duration: 100, useNativeDriver: false }).start();
    let saved = false;
    try { saved = await latest.current.onSubmit(); } finally { sending.current = false; if (!saved) back(); }
  };
  const back = () => { Animated.spring(x, { toValue: 0, useNativeDriver: false, damping: 20, stiffness: 220 }).start(); };
  const latest = useRef({ end, disabled, onSubmit, submit, back });
  latest.current = { end, disabled, onSubmit, submit, back };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !latest.current.disabled && !sending.current,
    onMoveShouldSetPanResponder: () => !latest.current.disabled && !sending.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(latest.current.end, g.dx))),
    onPanResponderRelease: (_, g) => { if (g.dx >= latest.current.end * 0.85) void latest.current.submit(); else latest.current.back(); },
    onPanResponderTerminate: () => latest.current.back(),
  })).current;
  return <View {...pan.panHandlers} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="button" accessibilityLabel={label.replace(/^Slide To /, "")} accessibilityState={{ disabled }}
    onAccessibilityTap={() => void submit()} style={[styles.track, disabled && { opacity: 0.5 }]}>
    <Animated.View pointerEvents="none" style={[styles.fill, { width: Animated.add(x, THUMB + PAD * 2) }]} />
    <Animated.Text pointerEvents="none" numberOfLines={1} style={[styles.label, { opacity: x.interpolate({ inputRange: [0, end * 0.6], outputRange: [1, 0], extrapolate: "clamp" }) }]}>{label}</Animated.Text>
    <Animated.View pointerEvents="none" style={[styles.thumb, { transform: [{ translateX: x }] }]}><SymbolView name="chevron.right.2" size={17} weight="bold" tintColor={tripColors.maroon900} /></Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  track: { alignSelf: "stretch", height: HEIGHT, marginBottom: 10, borderRadius: HEIGHT / 2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.goldBright, backgroundColor: withAlpha(colors.black, 0.35), justifyContent: "center", overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: withAlpha(colors.avatarGold, 0.35) },
  label: { textAlign: "center", paddingHorizontal: THUMB + 12, fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  thumb: { position: "absolute", left: PAD, width: THUMB, height: THUMB, borderRadius: THUMB / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.goldBright },
});
