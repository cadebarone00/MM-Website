import { useRef } from "react";
import { Modal as NativeModal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View, type ModalProps } from "react-native";
import { colors } from "~/lib/theme.ts";

/** Preserve regular modals; show page sheets at the app's standard 85% height (`heightRatio` for a shorter one, e.g. 0.5). */
export function AppModal({ presentationStyle, children, onRequestClose, heightRatio = 0.85, ...props }: ModalProps & { heightRatio?: number }) {
  const { height } = useWindowDimensions();
  const close = useRef(onRequestClose);
  close.current = onRequestClose;
  const dismiss = () => close.current?.({} as Parameters<NonNullable<ModalProps["onRequestClose"]>>[0]);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 12 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
    onPanResponderRelease: (_, g) => { if (g.dy > 55 || g.vy > 0.6) dismiss(); },
  })).current;
  if (presentationStyle !== "pageSheet") return <NativeModal {...props} presentationStyle={presentationStyle} onRequestClose={onRequestClose}>{children}</NativeModal>;
  return <NativeModal {...props} transparent presentationStyle="overFullScreen" onRequestClose={onRequestClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={dismiss} style={StyleSheet.absoluteFill} />
      <View style={[styles.sheet, { height: height * heightRatio }]} accessibilityViewIsModal>
        <View {...pan.panHandlers} style={styles.handle}><View style={styles.grabber} /></View>
        <View style={styles.body}>{children}</View>
      </View>
    </View>
  </NativeModal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  handle: { height: 20, alignItems: "center", justifyContent: "center" },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.wizardMuted },
  body: { flex: 1 },
});
