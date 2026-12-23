import { forwardRef, type ComponentRef } from "react";
import { Text as NativeText, type TextProps } from "react-native";

/** The most the phone's Larger Text setting can grow our text (owner 2026-12-22, Impeccable audit): fixed boxes stop clipping. */
export const MAX_FONT_SCALE = 1.4;

/**
 * The app's Text: React Native's, with Larger Text capped at 1.4×. Screens import this instead of react-native's Text.
 * A screen can still pass its own maxFontSizeMultiplier (e.g. a long reading paragraph that may grow more).
 */
export const Text = forwardRef<ComponentRef<typeof NativeText>, TextProps>(function Text(props, ref) {
  return <NativeText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} ref={ref} />;
});
