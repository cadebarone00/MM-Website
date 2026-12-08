import { useTripColors } from "~/lib/tripModContext.ts";
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "~/lib/theme.ts";
import { LiftedBox, type LiftGlow } from "~/components/LiftedBox.tsx";

/**
 * The app's outlined box (owner 2026-11-29: "how it should be across the app when there is the outline"): the lifted box
 * with its thin gold line, the same depth as the Golf tab's team standings (project_specs.md "Lifted boxes + corner glow").
 * Used by the Big Board, draft cards, golf schedule, join code and dark cards. Boxes with no outline (match cards) use
 * LiftedBox with outline "none".
 * Size and spacing in `style` (margins, height, flex) go on the box; everything else (padding, gap, layout) goes inside it.
 */
export function GoldBox({ style, children, glow, flushTop, topGlow, outline = "gold", corner, aboveColor, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; children?: React.ReactNode; glow?: LiftGlow | null;
  /** Flush-top only: the color above the box when the page is pulled down (LiftedBox `aboveColor`). */
  aboveColor?: string;
  /** Corner rounding in points (LiftedBox's `corner`). */
  corner?: number;
  /** "none" = the match card look (full-width sections on Play and Profile). */
  outline?: "gold" | "none";
  /** Runs up into the top of the screen: square top corners, no top line. */
  flushTop?: boolean;
  /** Flush-top boxes glow white from the top unless this is false. */
  topGlow?: boolean }) {
  const { outer, inner } = splitBoxStyle(StyleSheet.flatten(style) ?? {});
  return (
    <View {...rest} style={outer}>
      <LiftedBox glow={glow} flushTop={flushTop} topGlow={topGlow} outline={outline} corner={corner} aboveColor={aboveColor} style={styles.fill} contentStyle={inner}>{children}</LiftedBox>
    </View>
  );
}

const OUTER = /^(margin[A-Za-z]*|width|height|minWidth|maxWidth|minHeight|maxHeight|flex|flexGrow|flexShrink|flexBasis|alignSelf|position|top|left|right|bottom|zIndex)$/;

/** Splits a box style: the box's own size and place vs. what lays out its contents. Colors and borders are the box's own. */
function splitBoxStyle(style: ViewStyle) {
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style)) {
    if (OUTER.test(key)) outer[key] = value;
    else if (!/^(border|backgroundColor|overflow|shadow|elevation)/.test(key)) inner[key] = value;
  }
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/** A hairline that fades out at both ends (website .divider). */
export function FadeLine({ style }: { style?: StyleProp<ViewStyle> }) {
  const colors = useTripColors();
  return <LinearGradient pointerEvents="none" colors={["transparent", colors.tripLineFaint, "transparent"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[{ height: 1 }, style]} />;
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
});
