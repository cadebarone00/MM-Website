import { type ReactNode } from "react";
import { Animated, Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { GRABBER_SPACE, SheetGrabber } from "~/components/SheetGrabber.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { EdgeGlow } from "~/components/LivingLight.tsx";
import { colors } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Standard 85% slide-up for in-place content, with a dimmed background and no top outline. No X (owner 2026-12-16):
 * drag it down from anywhere on it, or tap / pull the grab line.
 */
export function SlideUp({ children, onClose, flushTop = false, glass: wantGlass = false, light = false }: { children: ReactNode; onClose: () => void;
  /** The living light drifting along the top edge, behind the title (owner 2026-12-21: Predict slide-ups). */
  light?: boolean;
  /** The content runs right up to the sheet's top edge (a full-width top box, Profile look); the grabber sits on top of it and a press on it slides the sheet down. */
  flushTop?: boolean;
  /** Apple Liquid Glass sheet (iOS 26; solid maroon elsewhere): maroon-tinted glass, rounder top corners. Content must have no background of its own. */
  glass?: boolean }) {
  const tripColors = useTripColors();
  const glass = useGlass() && wantGlass;
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight, true);
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Animated.View {...drag.bodyPanHandlers} style={[styles.sheet, { backgroundColor: glass ? "transparent" : tripColors.maroon900, height: sheetHeight, transform: [{ translateY: drag.y }] }, glass && styles.glassSheet]} accessibilityViewIsModal>
        {glass && <GlassBacking radius={GLASS_RADIUS} tint={`${tripColors.maroon900}cc`} />}
        {light && <EdgeGlow edge="top" gold="#c9a86e" ivory={colors.cream} />}
        {!flushTop && <View style={styles.handleSpace} />}
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} />
      </Animated.View>
    </View>
  </Modal>;
}
const GLASS_RADIUS = 34;
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  glassSheet: { borderTopLeftRadius: GLASS_RADIUS, borderTopRightRadius: GLASS_RADIUS, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.22)" },
  handleSpace: { height: GRABBER_SPACE },
  body: { flex: 1 },
});
