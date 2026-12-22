import { Animated, Modal as NativeModal, Pressable, StyleSheet, useWindowDimensions, View, type ModalProps } from "react-native";
import { ToastHost } from "~/components/Toast.tsx";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { GRABBER_SPACE, SheetGrabber } from "~/components/SheetGrabber.tsx";
import { useReduceMotion } from "~/lib/motion.ts";
import { colors, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Preserve regular modals; show page sheets at the app's standard 85% height (`heightRatio` for a shorter one, e.g. 0.5).
 * Dragging the grabber or the full-width strip around the line moves the sheet; the body remains available for scrolling.
 * No X (owner 2026-12-12): an 85% sheet slides down from anywhere on it; shorter sheets also close on an outside tap.
 */
export function AppModal({ presentationStyle, children, onRequestClose, heightRatio = 0.85, closeButton: _closeButton, ...props }: ModalProps & { heightRatio?: number;
  /** No longer used (owner 2026-12-12: no X on 85% sheets; drag them down from anywhere). Kept so callers still compile. */ closeButton?: boolean }) {
  const tripColors = useTripColors();
  const { height } = useWindowDimensions();
  const sheetHeight = height * heightRatio;
  const dismiss = () => onRequestClose?.({} as Parameters<NonNullable<ModalProps["onRequestClose"]>>[0]);
  const drag = useDragToClose(dismiss, sheetHeight, props.visible !== false);
  // Pull it down from anywhere on the sheet. Short sheets also close on an outside tap.
  const tall = heightRatio === 0.85;
  // Reduce Motion: a plain fade instead of the slide.
  const reduceMotion = useReduceMotion();
  if (presentationStyle !== "pageSheet") return <NativeModal {...props} presentationStyle={presentationStyle} onRequestClose={onRequestClose}>{children}<ToastHost /></NativeModal>;
  return <NativeModal {...props} {...(reduceMotion ? { animationType: "fade" as const } : null)} transparent presentationStyle="overFullScreen" onRequestClose={onRequestClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      {!tall && <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={dismiss} style={StyleSheet.absoluteFill} />}
      {/* Drag it down from anywhere (a scrolled list scrolls back up first); the grabber and top strip too. */}
      <Animated.View {...drag.bodyPanHandlers} style={[styles.sheet, { backgroundColor: tripColors.maroon900, height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        <View style={styles.handleSpace} />
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} />
      </Animated.View>
      <ToastHost />
    </View>
  </NativeModal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: "hidden" },
  handleSpace: { height: GRABBER_SPACE },
  body: { flex: 1 },
});
