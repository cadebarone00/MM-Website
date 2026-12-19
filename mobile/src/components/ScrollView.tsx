import { forwardRef, useContext, useEffect, useRef, type ComponentRef } from "react";
import { ScrollView as NativeScrollView, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewProps } from "react-native";
import { SheetDragContext } from "~/components/dragToClose.ts";

let nextId = 1;
/** Points a sheet's list is pulled down past its top before letting go closes the sheet. */
const PULL_TO_CLOSE = 14;
/** iOS rubber-bands an over-pull to about half the finger's travel; the sheet follows the finger instead (owner 2026-12-17: "hard to pull down"). */
const FOLLOW = 1.8;
/** A downward flick at the top this fast closes the sheet. */
const FLICK = 0.25;

/**
 * React Native's ScrollView, the same everywhere except inside a slide-up sheet (owner 2026-11-30): a vertical list
 * there tells the sheet when it's scrolled down, closes the sheet when pulled down past its top, and holds still while the sheet is
 * being dragged — so pulling the sheet down moves the sheet and its contents together.
 */
export const ScrollView = forwardRef<ComponentRef<typeof NativeScrollView>, ScrollViewProps>(function ScrollView(props, ref) {
  const sheet = useContext(SheetDragContext);
  const id = useRef(nextId++).current;
  const pulling = useRef(false);
  useEffect(() => () => sheet?.report(id, false), [sheet, id]);
  if (!sheet || props.horizontal) return <NativeScrollView ref={ref} {...props} />;
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.y;
    sheet.report(id, offset > 1);
    // Pulled down past the top with a finger on it: the whole sheet comes down with it.
    if (pulling.current && offset < 0) sheet.follow(-offset * FOLLOW);
    props.onScroll?.(event);
  };
  // On iPhone the list takes a downward swipe before the sheet can (owner 2026-12-12: "tough to slide down"): so at the
  // top the list may pull down a little (bounce), and let go after pulling past PULL_TO_CLOSE (or with a downward flick
  // while at the top) closes the whole sheet.
  const onScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, velocity } = event.nativeEvent;
    pulling.current = false;
    if (contentOffset.y < -PULL_TO_CLOSE || (contentOffset.y <= 0 && (velocity?.y ?? 0) < -FLICK)) sheet.close();
    else sheet.follow(0);
    props.onScrollEndDrag?.(event);
  };
  return <NativeScrollView ref={ref} {...props} bounces alwaysBounceVertical scrollEventThrottle={props.scrollEventThrottle ?? 16} onScroll={onScroll}
    onScrollBeginDrag={(event) => { pulling.current = true; props.onScrollBeginDrag?.(event); }} onScrollEndDrag={onScrollEndDrag} scrollEnabled={props.scrollEnabled !== false && !sheet.dragging} />;
});
