import { type ReactNode } from "react";
import { ToastHost } from "~/components/Toast.tsx";
import { Animated, Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { SheetDragContext, useDragToClose } from "~/components/dragToClose.ts";
import { GRABBER_SPACE, SheetGrabber } from "~/components/SheetGrabber.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { EdgeGlow } from "~/components/LivingLight.tsx";
import { GlowBackdrop } from "~/components/PredictGlow.tsx";
import { useReduceMotion } from "~/lib/motion.ts";
import { colors, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Standard 85% slide-up for in-place content, with a dimmed background and no top outline. No X (owner 2026-12-16):
 * drag it down from anywhere on it, or tap / pull the grab line.
 */
export function SlideUp({ children, onClose, flushTop = false, glass: wantGlass = false, light = false, glow = false, surface, lightColors }: { children: ReactNode; onClose: () => void;
  /** The living light drifting along the top edge, behind the title (owner 2026-12-21: Predict slide-ups). */
  light?: boolean;
  /** Fades from dark at the top into green at the bottom (owner 2026-12-21: Predict slide-ups, reference "analytics" app). */
  glow?: boolean;
  /** A solid sheet color instead of glass (owner 2026-12-21: the bet sheet is ivory down to its chart line). */
  surface?: string;
  /** The top light's two colors (default gold + cream). */
  lightColors?: [string, string];
  /** The content runs right up to the sheet's top edge (a full-width top box, Profile look); the grabber sits on top of it and a press on it slides the sheet down. */
  flushTop?: boolean;
  /** Apple Liquid Glass sheet (iOS 26; solid maroon elsewhere): maroon-tinted glass, rounder top corners. Content must have no background of its own. */
  glass?: boolean }) {
  const tripColors = useTripColors();
  const glass = useGlass() && wantGlass && !surface;
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight, true);
  // Reduce Motion: a plain fade instead of the slide.
  const reduceMotion = useReduceMotion();
  return <Modal visible transparent animationType={reduceMotion ? "fade" : "slide"} onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drag.fade }]} />
      <Animated.View {...drag.bodyPanHandlers} style={[styles.sheet, { backgroundColor: surface ?? (glass ? "transparent" : tripColors.maroon900), height: sheetHeight, transform: [{ translateY: drag.y }] }, glass && styles.glassSheet]} accessibilityViewIsModal>
        {glass && <GlassBacking radius={GLASS_RADIUS} tint={`${tripColors.maroon900}cc`} />}
        {glow && <GlowBackdrop mode="sheet" />}
        {light && <EdgeGlow edge="top" gold={lightColors?.[0] ?? tripColors.gold} ivory={lightColors?.[1] ?? colors.cream} />}
        {!flushTop && <View style={styles.handleSpace} />}
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} />
      </Animated.View>
      <ToastHost />
    </View>
  </Modal>;
}
const GLASS_RADIUS = radius.glassSheet;
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.maroon900, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: "hidden" },
  glassSheet: { borderTopLeftRadius: GLASS_RADIUS, borderTopRightRadius: GLASS_RADIUS, borderTopWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.white, 0.22) },
  handleSpace: { height: GRABBER_SPACE },
  body: { flex: 1 },
});
