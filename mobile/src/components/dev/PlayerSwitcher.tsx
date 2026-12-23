import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Animated, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";

/**
 * Dev only (Two-player Play simulator, owner 2026-12-07): a floating "who am I" button, like Expo's dev gear. Tap it to
 * open the choices and pick a player; drag it anywhere (it snaps to the nearer side); drag it past an edge to tuck it into
 * a thin tab, tap the tab to bring it back. Where it sits is remembered on this phone.
 */
const SIZE = 56;
const TAB = 16;
const MENU_W = 140;
const KEY = "balata-sim-player-switcher";
type Spot = { x: number; y: number; tucked: false | "left" | "right" };
type Box = { width: number; minY: number; maxY: number };

/** Where the button's corner goes for a spot (a tucked one sits mostly off screen, its tab showing). */
const cornerX = (spot: Spot, width: number) => (spot.tucked === "left" ? -SIZE + TAB : spot.tucked === "right" ? width - TAB : spot.x);

export function PlayerSwitcher<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; color: string }[]; onChange: (value: T) => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot>(() => ({ x: width - SIZE - 12, y: height * 0.55, tucked: false }));
  const [pos] = useState(() => new Animated.ValueXY({ x: width - SIZE - 12, y: height * 0.55 }));
  // Read only inside touch handlers (never while drawing): the screen box, the spot, and where the drag started.
  const box = useRef<Box>({ width, minY: 0, maxY: height });
  const spotNow = useRef(spot);
  const dragFrom = useRef({ x: 0, y: 0 });
  useEffect(() => { box.current = { width, minY: insets.top + 8, maxY: height - insets.bottom - SIZE - 8 }; }, [width, height, insets.top, insets.bottom]);
  useEffect(() => { spotNow.current = spot; }, [spot]);

  const [place] = useState(() => (next: Spot, animate: boolean) => {
    const to = { x: cornerX(next, box.current.width), y: next.y };
    setSpot(next);
    if (animate) Animated.spring(pos, { toValue: to, useNativeDriver: false, friction: 7 }).start(); else pos.setValue(to);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  });
  // Where it was left last time.
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      const saved = raw ? JSON.parse(raw) as Spot : null;
      if (saved && typeof saved.x === "number" && typeof saved.y === "number") place({ ...saved, y: Math.min(box.current.maxY, Math.max(box.current.minY, saved.y)) }, false);
    }).catch(() => {});
  }, [place]);

  // The handlers read the refs only when the button is touched, never while drawing.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
    onPanResponderGrant: () => {
      pos.stopAnimation();
      dragFrom.current = { x: cornerX(spotNow.current, box.current.width), y: spotNow.current.y };
    },
    onPanResponderMove: (_, g) => { pos.setValue({ x: dragFrom.current.x + g.dx, y: dragFrom.current.y + g.dy }); },
    onPanResponderRelease: (_, g) => {
      const s = spotNow.current, { width: w, minY, maxY } = box.current;
      // A tap: open / close the choices, or bring a tucked button back out.
      if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) {
        Haptics.selectionAsync().catch(() => {});
        if (s.tucked) place({ x: s.tucked === "left" ? 12 : w - SIZE - 12, y: s.y, tucked: false }, true);
        else setOpen((o) => !o);
        return;
      }
      const x = dragFrom.current.x + g.dx, y = Math.min(maxY, Math.max(minY, dragFrom.current.y + g.dy));
      setOpen(false);
      // Pushed past an edge: tuck it away there. Otherwise snap to the nearer side.
      const tuck = x < -SIZE / 3 ? "left" : x > w - SIZE * 2 / 3 ? "right" : false;
      if (tuck) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      place({ x: tuck === "left" || (!tuck && x + SIZE / 2 < w / 2) ? 12 : w - SIZE - 12, y, tucked: tuck }, true);
    },
  }));

  const current = options.find((o) => o.value === value) ?? options[0];
  const onRight = spot.x > width / 2;
  return (
    <>
      <Animated.View style={[styles.wrap, { transform: pos.getTranslateTransform() }]} pointerEvents="box-none">
        <View {...pan.panHandlers} accessibilityRole="button" accessibilityLabel={spot.tucked ? "Show player switcher" : `Playing as ${current.label}. Switch player`}
          style={spot.tucked ? [styles.tab, spot.tucked === "left" ? styles.tabLeft : styles.tabRight] : [styles.button, { backgroundColor: current.color }]}>
          {!spot.tucked && <Text style={styles.buttonText}>{current.label.toUpperCase()}</Text>}
        </View>
      </Animated.View>
      {/* The choices sit beside the button as their own layer, so they can be tapped (a child outside its parent can't). */}
      {open && !spot.tucked && (
        <View style={[styles.menu, { top: spot.y, left: onRight ? spot.x - MENU_W - 8 : spot.x + SIZE + 8 }]}>
          {options.map((o) => (
            <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }}
              onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(o.value); setOpen(false); }}
              style={[styles.choice, o.value === value && { borderColor: o.color }]}>
              <View style={[styles.dot, { backgroundColor: o.color }]} />
              <Text style={styles.choiceText}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, zIndex: 50, elevation: 20 },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.cream,
    shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  buttonText: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.6, color: colors.cream },
  tab: { position: "absolute", top: 0, width: TAB, height: SIZE, backgroundColor: colors.avatarGold, opacity: 0.9 },
  tabLeft: { right: 0, borderTopRightRadius: radius.chip, borderBottomRightRadius: radius.chip },
  tabRight: { left: 0, borderTopLeftRadius: radius.chip, borderBottomLeftRadius: radius.chip },
  menu: { position: "absolute", width: MENU_W, zIndex: 51, elevation: 21, padding: 6, gap: 6, borderRadius: radius.toast, backgroundColor: colors.inviteFill, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.45) },
  choice: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: "transparent" },
  dot: { width: 14, height: 14, borderRadius: 7 },
  choiceText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
});
