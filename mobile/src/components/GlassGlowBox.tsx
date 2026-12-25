import type { ComponentType, ReactNode } from "react";
import { Platform, StyleSheet, TurboModuleRegistry, type StyleProp, type ViewStyle } from "react-native";
import type { EdgeGlowProps } from "~/components/EdgeGlowCanvas.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import type { PaperAccent } from "~/lib/paperAccent.ts";
import { colors as defaultColors, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** The glow's colour on the dark page: the trip's bright green (bright maroon on Maroon Masters), or bright brass. */
const PRIMARY_GREEN = "#4fd67a", PRIMARY_MAROON = "#e05a6e";

/** Loads the Skia painter once, and only where it can run (same rule as GlowField.tsx). null = the still glow shows. */
function loadPainter(): ComponentType<EdgeGlowProps> | null {
  if (Platform.OS === "web") return null;
  if (!["RNSkiaModule", "WorkletsModule", "ReanimatedModule"].every((name) => TurboModuleRegistry.get(name) != null)) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const painter = require("~/components/EdgeGlowCanvas.tsx") as { default: ComponentType<EdgeGlowProps>; EDGE_GLOW_READY: boolean };
    return painter.EDGE_GLOW_READY ? painter.default : null;
  } catch {
    return null;
  }
}
const Painter = loadPainter();

/**
 * A Predict box (owner 2026-12-24: "go back to the primary colored boxes … the glassy versions with the edge glow like
 * our match boxes' lead fill and glow, just have it fixed to a corner right, then use Skia to make it move around the
 * edges"): the match boxes' frosted glass (LiftedBox `glass`) on the trip's page colour, with the leader-style corner
 * glow fixed to the top right. Where Skia is in the build the glow is alive: the light slides along the top edge and
 * down the side (EdgeGlowCanvas). Otherwise it is the match boxes' still corner glow. Each box takes its colour from
 * `accentFor(place in the list)`. Margins go in `style`; padding and gap in `contentStyle`.
 */
export function GlassGlowBox({ accent, style, contentStyle, children }: { accent: PaperAccent; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const mod = useTripColors() !== defaultColors;
  // Two accents melting into each other (owner 2026-12-24): the trip's bright colour and bright brass; which one leads alternates box to box.
  const primary = mod ? PRIMARY_MAROON : PRIMARY_GREEN, gold = defaultColors.goldBright;
  const color = accent.tone === "gold" ? gold : primary, second = accent.tone === "gold" ? primary : gold;
  return <LiftedBox glass outline="none" corner={radius.predict} glow={Painter ? null : { color, corner: accent.corner }} style={style} contentStyle={[styles.content, contentStyle]}>
    {Painter && <Painter color={color} second={second} corner={accent.corner} radius={radius.predict} seed={accent.seed} />}
    {children}
  </LiftedBox>;
}

const styles = StyleSheet.create({
  // The painter fills the whole box behind the content (it is the first child, absolutely placed).
  content: { position: "relative" },
});
