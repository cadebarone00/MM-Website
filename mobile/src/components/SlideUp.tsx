import { type ReactNode } from "react";
import { Animated, Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { colors } from "~/lib/theme.ts";

/** Standard 85% slide-up for in-place content, with a dimmed background and no top outline. Pull down to close (follows the thumb). */
export function SlideUp({ children, onClose, flushTop = false }: { children: ReactNode; onClose: () => void;
  /** The content runs right up to the sheet's top edge (a full-width top box, Profile look); the grabber sits on top of it and a press on it slides the sheet down. */
  flushTop?: boolean }) {
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight);
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View {...drag.panHandlers} style={[styles.sheet, { height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        {!flushTop && <View style={styles.handle}><View style={styles.grabber} /></View>}
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        {flushTop && <Pressable accessibilityRole="button" accessibilityLabel="Slide down to close" onPress={drag.dismiss} hitSlop={{ left: 40, right: 40 }}
          style={styles.handleOver}><View style={styles.grabber} /></Pressable>}
      </Animated.View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handle: { height: 20, alignItems: "center", justifyContent: "center" },
  // The grab bar on a full-width top box: a 44pt-tall strip in the middle you can press or pull.
  handleOver: { position: "absolute", top: 0, left: "50%", marginLeft: -60, width: 120, height: 44, alignItems: "center", paddingTop: 8 },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  body: { flex: 1 },
});
