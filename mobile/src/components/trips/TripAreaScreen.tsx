import { useEffect, useRef, type ReactNode } from "react";
import { Animated, BackHandler, PanResponder, StyleSheet, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, motion } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripAreaHeader } from "./TripAreaHeader.tsx";

/** Full-screen trip area: swipe right to return without enabling swipe-to-exit on the trip itself. */
export function TripAreaScreen({ title, onClose, children, right }: { title: string; onClose: () => void; children: ReactNode; right?: ReactNode }) {
  const tripColors = useTripColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const widthRef = useRef(width);
  widthRef.current = width;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
    onPanResponderRelease: (_, g) => {
      const close = g.dx > widthRef.current * 0.25 || (g.dx > 50 && g.vx > 0.5);
      Animated.timing(x, { toValue: close ? widthRef.current : 0, duration: motion.quick, useNativeDriver: true }).start(({ finished }) => { if (finished && close) closeRef.current(); });
    },
    onPanResponderTerminate: () => Animated.timing(x, { toValue: 0, duration: motion.quick, useNativeDriver: true }).start(),
  })).current;
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { closeRef.current(); return true; });
    return () => subscription.remove();
  }, []);
  return <Animated.View accessibilityViewIsModal {...pan.panHandlers} style={[styles.page, { backgroundColor: tripColors.maroon900, paddingTop: insets.top, transform: [{ translateX: x }] }]}>
    <TripAreaHeader title={title} onBack={onClose} right={right} />
    {children}
  </Animated.View>;
}
const styles = StyleSheet.create({ page: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, zIndex: 10, elevation: 10, backgroundColor: colors.maroon900 } });
