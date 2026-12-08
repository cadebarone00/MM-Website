import { createContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, useWindowDimensions, type PanResponderGestureState } from "react-native";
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

/**
 * Pull a slide-up sheet down with your thumb (owner 2026-11-30): the sheet follows the finger, and let go far or fast
 * enough → it slides away and closes; otherwise it springs back. The top strip and empty space move the sheet; a list
 * at its top moves the sheet when pulled down. `height` = the sheet's height (it sits at the bottom of the screen).
 * `anywhere` = no scrolling list inside, so a drag on a button moves the sheet too.
 * `long` (the 85% sheets, owner 2026-12-07: "slide super easily"): a pull down anywhere on the sheet follows the thumb
 * (taken from a list at its top), and a pull of about a sixth of the sheet or a light flick closes it.
 */
export function useDragToClose(onClose: () => void, height: number, visible = true, anywhere = false, long = false) {
  const { height: screen } = useWindowDimensions();
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const scrolled = useRef(new Map<number, boolean>());
  const [dragging, setDragging] = useState(false);
  useEffect(() => { if (visible) y.setValue(0); }, [visible, y]);
  const pan = useMemo(() => {
    const listScrolled = () => [...scrolled.current.values()].some(Boolean);
    const settle = () => setDragging(false);
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => downward(g) && !listScrolled(),
      // Buttons hold on to a touch, so take the drag first on the top strip, or anywhere in a sheet with no list.
      // The 85% sheets (`long`, owner 2026-12-07: "slips doesn't work"): a list holds on to the touch, so with every list at
      // its top a pull down is taken from it here; a list scrolled down keeps scrolling.
      onMoveShouldSetPanResponderCapture: (_, g) => downward(g) && (anywhere || g.y0 - (screen - height) < TOP_ZONE || (long && !listScrolled())),
      onPanResponderGrant: () => setDragging(true),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => { y.setValue(Math.max(0, g.dy)); },
      onPanResponderRelease: (_, g) => {
        settle();
        // The 85% sheets close "super easily" (owner 2026-12-07): a pull of about a sixth of the sheet, or a light flick.
        if (long ? g.dy > height * 0.16 || g.vy > 0.5 : g.dy > Math.min(140, height * 0.25) || g.vy > 0.8) {
          Animated.timing(y, { toValue: height, duration: 180, useNativeDriver: true }).start(() => close.current());
        } else {
          Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
        }
      },
      onPanResponderTerminate: () => { settle(); Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(); },
    });
  }, [y, height, screen, anywhere, long]);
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
  const sheet = useMemo<SheetDrag>(() => ({ report: (id, isScrolled) => { scrolled.current.set(id, isScrolled); }, dragging }), [dragging]);
  /** The dimmed background fades as the sheet goes down. */
  const fade = y.interpolate({ inputRange: [0, Math.max(1, height)], outputRange: [1, 0], extrapolate: "clamp" });
  /** Slide the sheet away, then close it (a tap on the grab bar). */
  const dismiss = () => Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }).start(() => close.current());
  return { y, fade, panHandlers: pan.panHandlers, handlePanHandlers: handlePan.panHandlers, sheet, dismiss };
}
