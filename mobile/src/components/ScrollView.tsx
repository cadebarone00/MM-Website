import { forwardRef, useContext, useEffect, useRef, type ComponentRef } from "react";
import { ScrollView as NativeScrollView, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewProps } from "react-native";
import { SheetDragContext } from "~/components/dragToClose.ts";

let nextId = 1;

/**
 * React Native's ScrollView, the same everywhere except inside a slide-up sheet (owner 2026-11-30): a vertical list
 * there doesn't stretch past its top, tells the sheet when it's scrolled down, and holds still while the sheet is
 * being dragged — so pulling the sheet down moves the sheet and its contents together.
 */
export const ScrollView = forwardRef<ComponentRef<typeof NativeScrollView>, ScrollViewProps>(function ScrollView(props, ref) {
  const sheet = useContext(SheetDragContext);
  const id = useRef(nextId++).current;
  useEffect(() => () => sheet?.report(id, false), [sheet, id]);
  if (!sheet || props.horizontal) return <NativeScrollView ref={ref} {...props} />;
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    sheet.report(id, event.nativeEvent.contentOffset.y > 1);
    props.onScroll?.(event);
  };
  return <NativeScrollView ref={ref} {...props} bounces={false} scrollEventThrottle={props.scrollEventThrottle ?? 16} onScroll={onScroll}
    scrollEnabled={props.scrollEnabled !== false && !sheet.dragging} />;
});
