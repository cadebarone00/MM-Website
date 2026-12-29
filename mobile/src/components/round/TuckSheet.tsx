import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Animated, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SheetDragContext, type SheetDrag } from "~/components/dragToClose.ts";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { colors, fonts } from "~/lib/theme.ts";

/** How tall the tucked sheet's handle is (grabber + SCORING pill), above the home bar. */
export const TUCKED_HEIGHT = 64;

/**
 * A sheet that lives tucked into the bottom of the page and slides up over it (owner 2026-11-24: "like Kalshi's swipe
 * up"). Drag the handle up to open, down (or flick) to tuck it away; tap the handle to toggle. Tucked, it's 94% wide and
 * shows SCORECARD with `tuckedScore` (score top left, "Thru 7" top right); open, it is the FULL page (owner 2026-12-06: the Scoring page is a page; this
 * is only how it's pulled up and tucked away): top of the screen, full width, square corners, clear of the status bar.
 */
export function TuckSheet({ open, onOpenChange, label, tuckedScore, topRight, topLeft, children, peek = 0, onOpenTap, darkBackground, cardHeaderBackground }: {
  open: boolean; onOpenChange: (open: boolean) => void; label: string; topRight?: ReactNode; children: ReactNode;
  /** Open only: sits just left of the label, mirroring `topRight` (Scoring: the GPS spot, owner 2026-12-29). */
  topLeft?: ReactNode;
  /** Tucked only: my score top left and "Thru #" top right (owner 2026-12-13); what's inside stays hidden till it's pulled up. */
  tuckedScore?: { score: string; thru: string } | null;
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
    // Owner 2026-12-21: the whole handle drags, open or tucked (it used to take only the top sliver or the grabber).
    onPanResponderGrant: () => {
      mayDrag.current = true;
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

  // Owner 2026-12-21: open, a clear downward drag anywhere on the card slides it down (like every other sheet,
  // dragToClose.ts), unless a list inside is scrolled down or something is being held. Lists inside follow along too.
  const scrolled = useRef(new Map<number, boolean>());
  const held = useRef(false);
  const [dragging, setDragging] = useState(false);
  const bodyPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => openRef.current && !held.current && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5 && ![...scrolled.current.values()].some(Boolean),
    onPanResponderGrant: () => { y.stopAnimation((value) => { at.current = value; }); setDragging(true); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { y.setValue(Math.min(travel, Math.max(0, at.current + g.dy))); },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      const now = Math.min(travel, Math.max(0, at.current + g.dy));
      at.current = now;
      if (g.vy > 0.5) snap(false, g.vy);
      else snap(now < travel / 2, g.vy);
    },
    onPanResponderTerminate: () => { setDragging(false); snap(openRef.current); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [travel]);
  const sheetDrag = useMemo<SheetDrag>(() => ({
    report: (id, isScrolled) => { scrolled.current.set(id, isScrolled); },
    dragging,
    hold: (on) => { held.current = on; },
    close: () => snap(false),
    follow: (dy) => { if (!openRef.current) return; if (dy > 0) y.setValue(Math.min(travel, dy)); else snap(true); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [dragging, travel]);

  const progress = y.interpolate({ inputRange: [0, travel], outputRange: [1, 0], extrapolate: "clamp" });
  const sideInset = 0; // edge to edge, tucked and open (owner 2026-12-09)
  // Open, the page reaches the top of the screen: square corners, and its content starts below the status bar / island.
  const corner = 22; // stays rounded open (85%, owner 2026-12-09)
  const statusGap = 0;
  // Tucked (owner 2026-12-13): Liquid Glass bar (iOS 26; solid elsewhere), thinner gold outline, soft light glow from the top.
  const glass = useGlass();
  const tucked = y.interpolate({ inputRange: [0, travel * 0.7, travel], outputRange: [0, 0, 1], extrapolate: "clamp" });
  const solid = glass ? y.interpolate({ inputRange: [0, travel * 0.7, travel], outputRange: [1, 1, 0.4], extrapolate: "clamp" }) : 1;
  // Owner 2026-12-13: tucked, what's on the card is hidden; it fades in as the sheet is pulled up (Play's peek keeps showing).
  const bodyOpacity = peek > 0 ? 1 : y.interpolate({ inputRange: [0, travel * 0.55, travel * 0.95], outputRange: [1, 1, 0], extrapolate: "clamp" });
  const glassTint = darkBackground && /^#[0-9a-f]{6}$/i.test(darkBackground) ? `${darkBackground}99` : undefined;
  return (
    <>
      <Animated.View pointerEvents={open ? "auto" : "none"} style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable accessibilityLabel={`Tuck ${label} away`} style={StyleSheet.absoluteFill} onPress={() => snap(false)} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { top: openTop, height: height - openTop, left: sideInset, right: sideInset, borderTopLeftRadius: corner, borderTopRightRadius: corner, transform: [{ translateY: y }] }]}>
        <GlassBacking radius={22} tint={glassTint} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: solid }]}>
          {darkBackground ? <View style={[StyleSheet.absoluteFill, { backgroundColor: darkBackground }]} /> : <LinearGradient colors={[colors.sheetTop, colors.sheetBottom]} style={StyleSheet.absoluteFill} />}
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.glow, { opacity: tucked }]}>
          <LinearGradient colors={["rgba(240,220,170,0.30)", "rgba(240,220,170,0.08)", "rgba(240,220,170,0)"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={{ height: statusGap, backgroundColor: cardHeaderBackground }} />
        <View {...pan.panHandlers} style={[styles.handle, cardHeaderBackground && { backgroundColor: cardHeaderBackground }]} accessibilityRole="button" accessibilityLabel={open ? `Tuck ${label} away` : `Open ${label}`} accessibilityState={{ expanded: open }}>
          <View style={[styles.grabber, darkBackground && { backgroundColor: colors.cream }]} />
          <View style={styles.handleRow}>
            {/* Owner 2026-12-13: Thru top left, score top right (tucked); SCORECARD is plain words, no box; open, LIVE sits right beside it. */}
            <View style={[styles.left, open && styles.leftOpen]}>{open ? topLeft : tuckedScore ? <Text style={[styles.thru, darkBackground && { color: colors.cream }]} numberOfLines={1}>{tuckedScore.thru}</Text> : null}</View>
            <Text style={styles.label}>{label.toUpperCase()}</Text>
            <View style={[styles.right, open && styles.rightOpen]}>{open ? topRight : tuckedScore ? <Text style={[styles.score, darkBackground && { color: colors.cream }]} numberOfLines={1} accessibilityLabel={`Score ${tuckedScore.score}`}>{tuckedScore.score}</Text> : null}</View>
          </View>
        </View>
        <Animated.View style={[styles.body, { paddingBottom: cardHeaderBackground ? 0 : insets.bottom, opacity: bodyOpacity }]} pointerEvents={open ? "auto" : "none"} {...bodyPan.panHandlers}><SheetDragContext.Provider value={sheetDrag}>{children}</SheetDragContext.Provider></Animated.View>
        <View pointerEvents="none" style={styles.rim} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: colors.sheetBackdrop },
  /** Thin gold rim across the top that ends right where each corner finishes curving, so it runs into the side of the
   *  screen (owner 2026-12-16), the same tucked or pulled up. Its height = the corner radius. */
  rim: { position: "absolute", top: 0, left: 0, right: 0, height: 22, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 0.75, borderLeftWidth: 0.75, borderRightWidth: 0.75, borderColor: colors.gold },
  sheet: { position: "absolute", borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: "hidden", shadowColor: colors.black, shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  handle: { height: TUCKED_HEIGHT, paddingTop: 14, paddingHorizontal: 16 },
  grabber: { position: "absolute", top: 4, alignSelf: "center", width: 40, height: 4, borderRadius: 4, backgroundColor: colors.sheetGrabber },
  handleRow: { flexDirection: "row", alignItems: "center" },
  left: { flex: 1, alignItems: "flex-start" },
  score: { fontFamily: fonts.bold, fontSize: 20, color: colors.sheetMuted },
  thru: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.7, textTransform: "uppercase", color: colors.sheetMuted },
  label: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.7, color: colors.avatarGold },
  // Owner 2026-12-29: open, LIVE and GPS sit out in their corners (the handle's 16pt gutter), not beside the label.
  rightOpen: { alignItems: "flex-end" },
  leftOpen: { alignItems: "flex-start" },
  /** Tucked: a soft light glow coming down from the top edge. */
  glow: { position: "absolute", top: 0, left: 0, right: 0, height: TUCKED_HEIGHT, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: "hidden" },
  right: { flex: 1, alignItems: "flex-end" },
  body: { flex: 1 },
});
