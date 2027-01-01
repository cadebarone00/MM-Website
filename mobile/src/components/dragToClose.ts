import { createContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Keyboard, PanResponder, type PanResponderGestureState } from "react-native";
import { sheetHandleAction } from "~/lib/sheetHandle.ts";

/** Points from the top of the sheet that always pull it down (grab bar + title row). */
const TOP_ZONE = 90;
const downward = (g: PanResponderGestureState) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;

/**
 * What a list inside a sheet needs (components/ScrollView.tsx): tell the sheet when it's scrolled away from the top
 * (then a drag on the list scrolls it, not the sheet), and stop scrolling while the sheet is being dragged — so the
 * list doesn't move faster than the sheet.
 */
export type SheetDrag = { report: (id: number, scrolled: boolean) => void; dragging: boolean;
  /** Slide the sheet away and close it (a list pulled down past its top, owner 2026-12-12). */ close: () => void;
  /** Move the sheet down with a list pulled past its top (owner 2026-12-15: drag from anywhere); 0 springs it back. */ follow: (dy: number) => void;
  /** Something inside is being dragged on purpose (a held card being reordered): the sheet leaves the drag alone. */ hold?: (on: boolean) => void };
export const SheetDragContext = createContext<SheetDrag | null>(null);

/** A full page is open over the sheets (its touches still reach them): they all stay put until it closes. */
let covered = 0;
export function useSheetsCovered(): void { useEffect(() => { covered++; return () => { covered--; }; }, []); }

/** Drag a sheet from its grabber, its top strip, or anywhere on it (`bodyPanHandlers`, owner 2026-12-12). */
export function useDragToClose(onClose: () => void, height: number, visible = true) {
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const scrolled = useRef(new Map<number, boolean>());
  const held = useRef(false);
  const [dragging, setDragging] = useState(false);
  useEffect(() => { if (visible) y.setValue(0); }, [visible, y]);
  // The visible grabber owns its touch, regardless of scroll position or modal geometry.
  const handlePan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { Keyboard.dismiss(); y.stopAnimation(); setDragging(true); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { y.setValue(Math.max(0, g.dy)); },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      if (sheetHandleAction(g.dx, g.dy, g.vy, height) === "dismiss") {
        Animated.timing(y, { toValue: height, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) close.current(); });
      } else {
        Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
      }
    },
    onPanResponderTerminate: () => { setDragging(false); Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(); },
  }), [y, height]);
  // The full-width top strip responds only to a downward drag; a tap outside the visible grabber does nothing.
  const stripPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !covered && downward(g),
    onPanResponderGrant: () => { Keyboard.dismiss(); y.stopAnimation(); setDragging(true); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { y.setValue(Math.max(0, g.dy)); },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      if (g.dy > height * 0.12 || g.vy > 0.35) Animated.timing(y, { toValue: height, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) close.current(); });
      else Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
    },
    onPanResponderTerminate: () => { setDragging(false); Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start(); },
  }), [y, height]);
  // Anywhere on the sheet (owner 2026-12-12: no X, "very easy to slide up and down from anywhere"): a clear downward drag
  // moves the sheet, unless a list inside it is scrolled down (then the list scrolls back up first). Taps, sideways
  // swipes and upward drags still reach the content. Released past 12% of the way or flicked, it closes; otherwise it
  // springs back up.
  const bodyPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => !covered && !held.current && downward(g) && ![...scrolled.current.values()].some(Boolean),
    onPanResponderGrant: () => { Keyboard.dismiss(); y.stopAnimation(); setDragging(true); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { y.setValue(Math.max(0, g.dy)); },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      if (g.dy > height * 0.12 || g.vy > 0.35) Animated.timing(y, { toValue: height, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) close.current(); });
      else Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
    },
    onPanResponderTerminate: () => { setDragging(false); Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start(); },
  }), [y, height]);
  const sheet = useMemo<SheetDrag>(() => ({ report: (id, isScrolled) => { scrolled.current.set(id, isScrolled); }, dragging, hold: (on) => { held.current = on; },
    close: () => { Keyboard.dismiss(); Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }).start(() => close.current()); },
    follow: (dy) => { if (dy > 0) y.setValue(dy); else Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start(); } }), [dragging, y, height]);
  /** The dimmed background fades as the sheet goes down. */
  const fade = y.interpolate({ inputRange: [0, Math.max(1, height)], outputRange: [1, 0], extrapolate: "clamp" });
  /** Slide the sheet away, then close it (a tap on the grab bar). */
  const dismiss = () => Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }).start(() => close.current());
  return { y, fade, handlePanHandlers: handlePan.panHandlers, stripPanHandlers: stripPan.panHandlers, bodyPanHandlers: bodyPan.panHandlers, sheet, dismiss };
}
