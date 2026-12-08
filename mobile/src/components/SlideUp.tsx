import { type ReactNode } from "react";
import { Animated, Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { SheetClose } from "~/components/SheetClose.tsx";
import { GRABBER_SPACE, SheetGrabber } from "~/components/SheetGrabber.tsx";
import { colors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Standard 85% slide-up for in-place content, with a dimmed background and no top outline. Closes from the grab line (tap
 * or pull), the X at the bottom-right, or a long slide down anywhere on the sheet (owner 2026-12-07: "hard to slide the
 * tab down"; a list scrolled down scrolls first).
 */
export function SlideUp({ children, onClose, flushTop = false }: { children: ReactNode; onClose: () => void;
  /** The content runs right up to the sheet's top edge (a full-width top box, Profile look); the grabber sits on top of it and a press on it slides the sheet down. */
  flushTop?: boolean }) {
  const tripColors = useTripColors();
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight, true, false, true);
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Animated.View {...drag.panHandlers} style={[styles.sheet, { backgroundColor: tripColors.maroon900, height: sheetHeight, transform: [{ translateY: drag.y }] }]} accessibilityViewIsModal>
        {!flushTop && <View style={styles.handleSpace} />}
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} />
        <SheetClose corner onPress={onClose} />
      </Animated.View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handleSpace: { height: GRABBER_SPACE },
  body: { flex: 1 },
});
