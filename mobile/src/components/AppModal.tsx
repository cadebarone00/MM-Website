import { Animated, Modal as NativeModal, Pressable, StyleSheet, useWindowDimensions, View, type ModalProps } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { SheetClose } from "~/components/SheetClose.tsx";
import { GRABBER_SPACE, SheetGrabber } from "~/components/SheetGrabber.tsx";
import { colors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Preserve regular modals; show page sheets at the app's standard 85% height (`heightRatio` for a shorter one, e.g. 0.5).
 * Dragging the grabber or the top two percent moves the sheet; the body remains available for scrolling.
 * An 85% sheet gets the X at its bottom-right; shorter sheets also close on an outside tap.
 */
export function AppModal({ presentationStyle, children, onRequestClose, heightRatio = 0.85, closeButton = heightRatio === 0.85, ...props }: ModalProps & { heightRatio?: number;
  /** The bottom-right X (on by default for 85% sheets). */ closeButton?: boolean }) {
  const tripColors = useTripColors();
  const { height } = useWindowDimensions();
  const sheetHeight = height * heightRatio;
  const dismiss = () => onRequestClose?.({} as Parameters<NonNullable<ModalProps["onRequestClose"]>>[0]);
  const drag = useDragToClose(dismiss, sheetHeight, props.visible !== false);
  // Pulling is limited to the grabber and top strip. Short sheets retain their outside-tap close.
  const tall = heightRatio === 0.85;
  if (presentationStyle !== "pageSheet") return <NativeModal {...props} presentationStyle={presentationStyle} onRequestClose={onRequestClose}>{children}</NativeModal>;
  return <NativeModal {...props} transparent presentationStyle="overFullScreen" onRequestClose={onRequestClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      {!tall && <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={dismiss} style={StyleSheet.absoluteFill} />}
      {/* The body scrolls independently; only the top strip or grabber can drag the sheet. */}
      <Animated.View style={[styles.sheet, { backgroundColor: tripColors.maroon900, height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        <View style={styles.handleSpace} />
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} stripHeight={sheetHeight * 0.02} />
        {closeButton && <SheetClose corner onPress={dismiss} />}
      </Animated.View>
    </View>
  </NativeModal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handleSpace: { height: GRABBER_SPACE },
  body: { flex: 1 },
});
