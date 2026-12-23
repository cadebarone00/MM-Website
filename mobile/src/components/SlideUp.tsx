import { type ReactNode } from "react";
import { ToastHost } from "~/components/Toast.tsx";
import { Animated, Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { sheetLook } from "~/lib/sheetLook.ts";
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
export function SlideUp({ children, onClose, flushTop = false, glass: wantGlass = false, light = false, glow = false, surface, lightColors, calm = false }: { children: ReactNode; onClose: () => void;
  /**
   * The calm glass look (owner 2026-12-23, docs/superpowers/specs/2026-12-23-slide-up-glass-design.md): dark glass a touch
   * lighter at the top, a thin ivory top line, a soft upward shadow, a darker backdrop and a brighter grab line, so the
   * sheet reads as its own layer. Ignored on sheets that ask for their own look (glass / glow / light / surface).
   */
  calm?: boolean;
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
  const hasGlass = useGlass();
  const glass = hasGlass && wantGlass && !surface;
  const calmOn = calm && !wantGlass && !glow && !light && !surface;
  const look = sheetLook(tripColors);
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.85;
  const drag = useDragToClose(onClose, sheetHeight, true);
  // Reduce Motion: a plain fade instead of the slide.
  const reduceMotion = useReduceMotion();
  return <Modal visible transparent animationType={reduceMotion ? "fade" : "slide"} onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, calmOn && { backgroundColor: look.backdrop }, { opacity: drag.fade }]} />
      {/* The outer view moves with the drag and casts the calm sheet's shadow; the inner one clips to the rounded top. */}
      <Animated.View {...drag.bodyPanHandlers} style={[{ height: sheetHeight, transform: [{ translateY: drag.y }] }, calmOn && styles.calmShadow]} accessibilityViewIsModal>
      <View style={[styles.sheet, styles.fill, { backgroundColor: surface ?? (glass || (calmOn && hasGlass) ? "transparent" : calmOn ? look.gradient[1] : tripColors.page) }, glass && styles.glassSheet, calmOn && [styles.glassSheet, { borderColor: look.topLine }]]}>
        {glass && <GlassBacking radius={GLASS_RADIUS} tint={`${tripColors.page}cc`} />}
        {calmOn && <GlassBacking radius={GLASS_RADIUS} tint={look.glassTint} />}
        {calmOn && <LinearGradient pointerEvents="none" colors={hasGlass ? look.glassGradient : look.gradient} locations={look.gradientStops} style={StyleSheet.absoluteFill} />}
        {glow && <GlowBackdrop mode="sheet" />}
        {light && <EdgeGlow edge="top" gold={lightColors?.[0] ?? tripColors.gold} ivory={lightColors?.[1] ?? colors.cream} />}
        {!flushTop && <View style={styles.handleSpace} />}
        <View style={styles.body}><SheetDragContext.Provider value={drag.sheet}>{children}</SheetDragContext.Provider></View>
        <SheetGrabber drag={drag} color={calmOn ? look.grabber : undefined} />
      </View>
      </Animated.View>
      <ToastHost />
    </View>
  </Modal>;
}
const GLASS_RADIUS = radius.glassSheet;
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  sheet: { backgroundColor: colors.page, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: "hidden" },
  glassSheet: { borderTopLeftRadius: GLASS_RADIUS, borderTopRightRadius: GLASS_RADIUS, borderTopWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.white, 0.22) },
  handleSpace: { height: GRABBER_SPACE },
  fill: { flex: 1 },
  // Soft shadow cast up onto the dimmed page (calm sheet).
  calmShadow: { shadowColor: "#000000", shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: -6 } },
  body: { flex: 1 },
});
