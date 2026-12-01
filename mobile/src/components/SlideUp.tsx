import { type ReactNode } from "react";
import { Animated, Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { colors } from "~/lib/theme.ts";

/** Standard 85% slide-up for in-place content, with a dimmed background and no top outline. Pull down to close (follows the thumb). */
export function SlideUp({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight);
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View {...drag.panHandlers} style={[styles.sheet, { height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        <View style={styles.handle}><View style={styles.grabber} /></View>
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
      </Animated.View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handle: { height: 20, alignItems: "center", justifyContent: "center" },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  body: { flex: 1 },
});
