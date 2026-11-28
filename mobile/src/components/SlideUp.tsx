import { useRef, type ReactNode } from "react";
import { Modal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { colors } from "~/lib/theme.ts";

/** Standard 85% slide-up for in-place content, with a dimmed background and no top outline. */
export function SlideUp({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const close = useRef(onClose);
  close.current = onClose;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 12 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.5,
    onPanResponderRelease: (_, gesture) => { if (gesture.dy > 55 || gesture.vy > 0.6) close.current(); },
  })).current;
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={[styles.sheet, { height: height * 0.85 }]} accessibilityViewIsModal>
        <View {...pan.panHandlers} style={styles.handle}><View style={styles.grabber} /></View>
        <View style={styles.body}>{children}</View>
      </View>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handle: { height: 20, alignItems: "center", justifyContent: "center" },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  body: { flex: 1 },
});
