import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/** How tall the tucked sheet's handle is (grabber + SCORING pill), above the home bar. */
export const TUCKED_HEIGHT = 64;

/**
 * A sheet that lives tucked into the bottom of the page and slides up over it (owner 2026-11-24: "like Kalshi's swipe
 * up"). Drag the handle up to open, down (or flick) to tuck it away; tap the handle to toggle. Tucked, it's 94% wide and
 * shows `tuckedMeta` (e.g. "+2 • Thru 7"); open, it is the FULL page (owner 2026-12-06: the Scoring page is a page; this
 * is only how it's pulled up and tucked away): top of the screen, full width, square corners, clear of the status bar.
 */
export function TuckSheet({ open, onOpenChange, label, tuckedMeta, topRight, children, peek = 0, onOpenTap, darkBackground, cardHeaderBackground }: {
  open: boolean; onOpenChange: (open: boolean) => void; label: string; tuckedMeta?: string | null; topRight?: ReactNode; children: ReactNode;
  /** Extra points the tucked sheet shows above its handle (Play: the hole and par, owner 2026-11-30). */
  peek?: number;
  /** A tap on the handle while open: return true to handle it here instead of tucking (Scoring: Card → back to scoring). */
  onOpenTap?: () => boolean;
  darkBackground?: string;
  cardHeaderBackground?: string;
}) {
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const openTop = Math.round(height * 0.15); // open = 85% of the screen (owner 2026-12-09)
  const closedTop = height - TUCKED_HEIGHT - peek - insets.bottom;
  const travel = Math.max(1, closedTop - openTop);
  const y = useRef(new Animated.Value(open ? 0 : travel)).current;
  const at = useRef(open ? 0 : travel);
  const openRef = useRef(open);
  openRef.current = open;

  const snap = (toOpen: boolean, velocity = 0) => {
    const to = toOpen ? 0 : travel;
    at.current = to;
    Animated.spring(y, { toValue: to, velocity, useNativeDriver: false, damping: 22, stiffness: 220, mass: 0.9 }).start();
    if (toOpen !== openRef.current) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onOpenChange(toOpen); }
  };
  // The parent can open / tuck it too (e.g. Scorecard on the last hole keeps it open; after saving it tucks away).
  useEffect(() => {
    const to = open ? 0 : travel;
    if (at.current !== to) { at.current = to; Animated.spring(y, { toValue: to, useNativeDriver: false, damping: 22, stiffness: 220 }).start(); }
  }, [open, travel, y]);

  const mayDrag = useRef(true);
  const tapRef = useRef(onOpenTap);
  tapRef.current = onOpenTap;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
    onPanResponderGrant: (_, g) => {
      const fromTop = g.y0 - openTop;
      const grabber = Math.abs(g.x0 - width / 2) <= 22 && fromTop <= 44;
      mayDrag.current = !openRef.current || fromTop <= height * 0.85 * 0.02 || grabber;
      y.stopAnimation((value) => { at.current = value; });
    },
    onPanResponderMove: (_, g) => { if (mayDrag.current) y.setValue(Math.min(travel, Math.max(0, at.current + g.dy))); },
    onPanResponderRelease: (_, g) => {
      // A tap toggles; a flick goes the way it was flicked; otherwise it settles on the nearer end.
      if (Math.abs(g.dy) < 6 && Math.abs(g.dx) < 6) { if (openRef.current && tapRef.current?.()) return; snap(!openRef.current); return; }
      if (!mayDrag.current) return;
      const now = Math.min(travel, Math.max(0, at.current + g.dy));
      at.current = now;
      if (g.vy < -0.5) snap(true, g.vy);
      else if (g.vy > 0.5) snap(false, g.vy);
      else snap(now < travel / 2, g.vy);
    },
    onPanResponderTerminate: () => snap(openRef.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [travel, openTop, width, height]);

  const progress = y.interpolate({ inputRange: [0, travel], outputRange: [1, 0], extrapolate: "clamp" });
  const sideInset = 0; // edge to edge, tucked and open (owner 2026-12-09)
  // Open, the page reaches the top of the screen: square corners, and its content starts below the status bar / island.
  const corner = 22; // stays rounded open (85%, owner 2026-12-09)
  const statusGap = 0;
  return (
    <>
      <Animated.View pointerEvents={open ? "auto" : "none"} style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable accessibilityLabel={`Tuck ${label} away`} style={StyleSheet.absoluteFill} onPress={() => snap(false)} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { top: openTop, height: height - openTop, left: sideInset, right: sideInset, borderTopLeftRadius: corner, borderTopRightRadius: corner, transform: [{ translateY: y }] }]}>
        {darkBackground ? <View style={[StyleSheet.absoluteFill, { backgroundColor: darkBackground }]} /> : <LinearGradient colors={[colors.sheetTop, colors.sheetBottom]} style={StyleSheet.absoluteFill} />}
        <Animated.View style={{ height: statusGap, backgroundColor: cardHeaderBackground }} />
        <View {...pan.panHandlers} style={[styles.handle, cardHeaderBackground && { backgroundColor: cardHeaderBackground }]} accessibilityRole="button" accessibilityLabel={open ? `Tuck ${label} away` : `Open ${label}`} accessibilityState={{ expanded: open }}>
          <View style={[styles.grabber, darkBackground && { backgroundColor: colors.cream }]} />
          <View style={styles.handleRow}>
            <Text style={[styles.meta, darkBackground && { color: colors.cream }]} numberOfLines={1}>{!open && tuckedMeta ? tuckedMeta : ""}</Text>
            <LiftedBox outline="none" corner={10} style={styles.pill} contentStyle={styles.pillContent}><Text style={styles.pillText}>{label.toUpperCase()}</Text></LiftedBox>
            <View style={styles.right}>{open ? topRight : null}</View>
          </View>
        </View>
        <View style={[styles.body, { paddingBottom: cardHeaderBackground ? 0 : insets.bottom }]} pointerEvents={open ? "auto" : "none"}>{children}</View>
        <View pointerEvents="none" style={styles.rim} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: colors.sheetBackdrop },
  /** Gold rim across the top that runs a little past the rounded corners (owner 2026-12-09). */
  rim: { position: "absolute", top: 0, left: 0, right: 0, height: 30, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1.5, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: colors.gold },
  sheet: { position: "absolute", borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  handle: { height: TUCKED_HEIGHT, paddingTop: 14, paddingHorizontal: 16 },
  grabber: { position: "absolute", top: 4, alignSelf: "center", width: 40, height: 4, borderRadius: 4, backgroundColor: colors.sheetGrabber },
  handleRow: { flexDirection: "row", alignItems: "center" },
  meta: { flex: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.4, color: colors.sheetMuted },
  pill: { width: 119, height: 40 },
  pillContent: { alignItems: "center", justifyContent: "center" },
  pillText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.7, color: colors.avatarGold },
  right: { flex: 1, alignItems: "flex-end" },
  body: { flex: 1 },
});
