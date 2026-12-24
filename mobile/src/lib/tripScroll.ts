import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

type ScrollHandler = (event: NativeSyntheticEvent<NativeScrollEvent>) => void;

/**
 * The trip page's tuck-away header (owner 2026-11-26): scroll down on any trip tab and the top row (menu · feed · chat ·
 * name · gear) tucks up, leaving the slightly smaller Home · Golf · Venue · Itinerary tabs right under the Dynamic Island;
 * scroll back up (or reach the top) and it comes back down. Each tab's main ScrollView passes `useTripScroll()` as onScroll.
 */
export const TripScrollContext = createContext<ScrollHandler | undefined>(undefined);

/** The onScroll handler for a trip tab's main list (undefined outside a trip page, e.g. an imported past trip). */
export const useTripScroll = () => useContext(TripScrollContext);

const MOVE = 6; // points of scrolling in one direction before the header reacts (ignores tiny jitters)
const TOP = 24; // within this much of the top the header is always out
/** While the header moves (200 ms) the list grows or shrinks under the finger and the phone reports scroll jumps that
 *  aren't the player's: they're ignored, so the header can't flick in and out (owner 2026-12-24). */
const SETTLE_MS = 300;

/**
 * 0 = header out, 1 = tucked away. `revealAtTop`: scrolling up doesn't bring it back, only reaching the very top does
 * (a player's trip profile, owner 2026-12-06); `minRange` = how far the list must be able to scroll before it tucks,
 * so a short list doesn't flicker as the header shrinks and grows.
 */
export function useTripCollapse({ revealAtTop = false, minRange = 0, native = false }: { revealAtTop?: boolean; minRange?: number;
  /** Run the slide on the phone's own animation thread (smoothest). Only for pages that move it with transform / opacity,
   *  never height or font size (the trip page, owner 2026-12-24). */ native?: boolean } = {}) {
  const [progress] = useState(() => new Animated.Value(0));
  const tucked = useRef(false);
  /** The same as `tucked`, for drawing (taps off while hidden). */
  const [isTucked, setIsTucked] = useState(false);
  const lastY = useRef(0);
  const settleUntil = useRef(0);

  const go = useCallback((tuck: boolean) => {
    if (tucked.current === tuck) return;
    tucked.current = tuck;
    // Tucking: say so now (the page can grow under the slide). Coming back: only once the slide is done, so no gap shows.
    if (tuck) setIsTucked(true);
    settleUntil.current = Date.now() + SETTLE_MS;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) { progress.setValue(tuck ? 1 : 0); if (!tuck) setIsTucked(false); return; }
      // Native: a soft iOS-style ease (quick start, long gentle finish) over 300 ms; else the original 200 ms.
      Animated.timing(progress, native ? { toValue: tuck ? 1 : 0, duration: 300, easing: Easing.bezier(0.2, 0.8, 0.2, 1), useNativeDriver: true }
        : { toValue: tuck ? 1 : 0, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => { if (finished && !tucked.current) setIsTucked(false); });
    });
  }, [progress, native]);

  const onScroll = useCallback<ScrollHandler>((event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const y = contentOffset.y;
    if (Date.now() < settleUntil.current) { lastY.current = y; return; }
    // Ignore the bounce past the bottom so the header doesn't pop out at the end of a list.
    const bottom = Math.max(0, contentSize.height - layoutMeasurement.height);
    if (y > bottom) { lastY.current = bottom; return; }
    const dy = y - lastY.current;
    if (revealAtTop) {
      if (y <= 1) go(false);
      else if (dy > MOVE && y > TOP && bottom > minRange) go(true);
      else if (Math.abs(dy) <= MOVE) return;
      lastY.current = y;
      return;
    }
    if (y <= TOP) go(false);
    else if (dy > MOVE) go(true);
    else if (dy < -MOVE) go(false);
    else return; // keep comparing against the last point where we decided
    lastY.current = y;
  }, [go, revealAtTop, minRange]);

  /** Bring the header back (switching tabs). */
  const expand = useCallback(() => { lastY.current = 0; go(false); }, [go]);

  return { progress, onScroll, expand, tucked: isTucked };
}
