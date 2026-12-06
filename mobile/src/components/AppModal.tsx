import { Animated, Modal as NativeModal, Pressable, StyleSheet, useWindowDimensions, View, type ModalProps } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { colors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Preserve regular modals; show page sheets at the app's standard 85% height (`heightRatio` for a shorter one, e.g. 0.5).
 * Pull a sheet down to close: it follows the thumb (owner 2026-11-30).
 */
export function AppModal({ presentationStyle, children, onRequestClose, heightRatio = 0.85, dragAnywhere = false, ...props }: ModalProps & { heightRatio?: number; /** No scrolling list inside: drag down from anywhere, buttons too. */ dragAnywhere?: boolean }) {
  const tripColors = useTripColors();
  const { height } = useWindowDimensions();
  const sheetHeight = height * heightRatio;
  const dismiss = () => onRequestClose?.({} as Parameters<NonNullable<ModalProps["onRequestClose"]>>[0]);
  const drag = useDragToClose(dismiss, sheetHeight, props.visible !== false, dragAnywhere);
  if (presentationStyle !== "pageSheet") return <NativeModal {...props} presentationStyle={presentationStyle} onRequestClose={onRequestClose}>{children}</NativeModal>;
  return <NativeModal {...props} transparent presentationStyle="overFullScreen" onRequestClose={onRequestClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={dismiss} style={StyleSheet.absoluteFill} />
      <Animated.View {...drag.panHandlers} style={[styles.sheet, { backgroundColor: tripColors.maroon900, height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        <View {...drag.handlePanHandlers} accessible accessibilityRole="button" accessibilityLabel="Close sheet" accessibilityHint="Tap or drag down to close" onAccessibilityTap={drag.dismiss} style={styles.handle}><View style={[styles.grabber, { backgroundColor: tripColors.wizardMuted }]} /></View>
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
      </Animated.View>
    </View>
  </NativeModal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handle: { height: 32, alignItems: "center", justifyContent: "center" },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  body: { flex: 1 },
});
