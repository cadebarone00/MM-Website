import { createContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, type PanResponderGestureState } from "react-native";
import { sheetHandleAction } from "~/lib/sheetHandle.ts";

/** Points from the top of the sheet that always pull it down (grab bar + title row). */
const TOP_ZONE = 90;
const downward = (g: PanResponderGestureState) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;

/**
 * What a list inside a sheet needs (components/ScrollView.tsx): tell the sheet when it's scrolled away from the top
 * (then a drag on the list scrolls it, not the sheet), and stop scrolling while the sheet is being dragged — so the
 * list doesn't move faster than the sheet.
 */
export type SheetDrag = { report: (id: number, scrolled: boolean) => void; dragging: boolean };
export const SheetDragContext = createContext<SheetDrag | null>(null);

/** Drag a sheet from its visible grabber or narrow top strip. The content never initiates dismissal. */
export function useDragToClose(onClose: () => void, height: number, visible = true) {
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const scrolled = useRef(new Map<number, boolean>());
  const [dragging, setDragging] = useState(false);
  useEffect(() => { if (visible) y.setValue(0); }, [visible, y]);
  // The visible grabber owns its touch, regardless of scroll position or modal geometry.
  const handlePan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { y.stopAnimation(); setDragging(true); },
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
    onMoveShouldSetPanResponder: (_, g) => downward(g),
    onPanResponderGrant: () => { y.stopAnimation(); setDragging(true); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { y.setValue(Math.max(0, g.dy)); },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      if (g.dy > height * 0.16 || g.vy > 0.5) Animated.timing(y, { toValue: height, duration: 200, useNativeDriver: true }).start(({ finished }) => { if (finished) close.current(); });
      else Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
    },
    onPanResponderTerminate: () => { setDragging(false); Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start(); },
  }), [y, height]);
  const sheet = useMemo<SheetDrag>(() => ({ report: (id, isScrolled) => { scrolled.current.set(id, isScrolled); }, dragging }), [dragging]);
  /** The dimmed background fades as the sheet goes down. */
  const fade = y.interpolate({ inputRange: [0, Math.max(1, height)], outputRange: [1, 0], extrapolate: "clamp" });
  /** Slide the sheet away, then close it (a tap on the grab bar). */
  const dismiss = () => Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }).start(() => close.current());
  return { y, fade, handlePanHandlers: handlePan.panHandlers, stripPanHandlers: stripPan.panHandlers, sheet, dismiss };
}
