import { useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { lift as defaultLift, maroonMastersLift, radius } from "~/lib/theme.ts";
import { useMaroonMastersMod } from "~/lib/tripModContext.ts";
import { GlassBacking, useGlass } from "./Glass.tsx";

export type LiftGlow = { color: string; corner: "left" | "right" };

/**
 * A box lifted just off the maroon page (Kalshi-style depth, project_specs.md "Lifted boxes + corner glow").
 * Always: a tight + a wide dark shadow under it, and a face a touch lighter at the top than the bottom.
 * - outline "gold" (default): a thin gold line all the way round.
 * - outline "none": no line; a faint lit hairline along the top keeps the edge.
 * - glow (the leader): the leader's top corner is outlined (on top of the gold line, if any; match cards use outline "none") in its team color (solid at the corner,
 *   fading out near the bottom of the side and most of the way along the top, like Kalshi) and a soft glow spreads from that corner.
 * - flushTop: a section that runs up behind the clock (Play's top board, a profile's head): square top corners, no top line, and a
 *   soft white glow from the top of the screen. Give it paddingTop = the safe-area top so its content sits below the clock.
 * Put height / margins in `style`; padding and layout in `contentStyle`.
 */
export function LiftedBox({ children, outline = "gold", glow, secondGlow, topStop, flushTop = false, topGlow = flushTop, style, contentStyle, corner, aboveColor, glass = false }: {
  children?: ReactNode; outline?: "gold" | "none"; glow?: LiftGlow | null; secondGlow?: LiftGlow | null; flushTop?: boolean;
  /**
   * Frosted glass instead of the lifted maroon face (match boxes, owner 2026-12-16, project_specs.md "Match boxes — frosted
   * glass look + comments row"): see-through, Apple Liquid Glass behind it where the phone has it, a thin soft light line all
   * round, no drop shadows. The leader's corner glow still draws. Not for flushTop boxes.
   */
  glass?: boolean;
  /** Corner rounding in points (default radius.card); smaller = a squarer rectangle (Trip Settings round boxes). */
  corner?: number;
  /** A flush-top box's white glow from the top of the screen. Off = one flat lit-top color right to the top edge (Play home, owner 2026-11-29: no line under the clock). */
  topGlow?: boolean;
  /** The leader's top line has faded out this many points before the box's middle (e.g. where a centered title starts). */
  topStop?: number;
  /** Flush-top only: the color that keeps going up above the box (shows when the page is pulled down). Default = the box's lit top. */
  aboveColor?: string;
  style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>;
}) {
  const lift = useMaroonMastersMod() ? maroonMastersLift : defaultLift;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  const gold = outline === "gold";
  const round = corner === undefined ? null : { borderRadius: corner };
  const nativeGlass = useGlass();

  if (glass) return (
    <View style={[styles.glassShell, round, style]}>
      <View style={[styles.face, styles.glassFace, round, !nativeGlass && styles.glassTint]} onLayout={onLayout}>
        <GlassBacking radius={corner ?? radius.card} />
        <LinearGradient pointerEvents="none" colors={[GLASS_SHINE, "transparent"]} end={{ x: 0.5, y: 0.5 }} style={StyleSheet.absoluteFill} />
        {glow && size.width > 0 && <CornerGlow glow={glow} width={size.width} height={size.height} topStop={topStop} corner={corner} />}
        {secondGlow && size.width > 0 && <CornerGlow glow={secondGlow} width={size.width} height={size.height} topStop={topStop} corner={corner} />}
        <View style={[styles.content, contentStyle]}>{children}</View>
      </View>
    </View>
  );

  return (
    <View style={[styles.shell, { backgroundColor: lift.shineBottom }, round, lift.wideShadow, flushTop && styles.square, style]}>
      <View style={[styles.layer, { backgroundColor: lift.shineBottom }, round, lift.tightShadow, flushTop && styles.square]}>
        <View style={[styles.face, round, gold && [styles.goldLine, { borderColor: lift.goldLine }], flushTop && styles.square, flushTop && gold && styles.noTopLine]} onLayout={onLayout}>
          <LinearGradient pointerEvents="none" colors={[lift.shineTop, lift.shineBottom]} style={StyleSheet.absoluteFill} />
          {!(flushTop && !topGlow) && <LinearGradient pointerEvents="none" colors={[lift.innerHighlight, "transparent"]} end={{ x: 0.5, y: 0.4 }} style={StyleSheet.absoluteFill} />}
          {flushTop && topGlow && <LinearGradient pointerEvents="none" colors={[lift.screenGlow, "transparent"]} end={{ x: 0.5, y: 0.7 }} style={StyleSheet.absoluteFill} />}
          {!gold && !glow && !secondGlow && !flushTop && <LinearGradient pointerEvents="none" colors={["transparent", lift.topHairline, "transparent"]}
            start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.topHairline, corner !== undefined && { left: corner, right: corner }]} />}
          {glow && size.width > 0 && <CornerGlow glow={glow} width={size.width} height={size.height} topStop={topStop} />}
          {secondGlow && size.width > 0 && <CornerGlow glow={secondGlow} width={size.width} height={size.height} topStop={topStop} />}
          <View style={[styles.content, contentStyle]}>{children}</View>
        </View>
      </View>
      {/* Pulled down past the top: the box's lit top color keeps going up, so no line shows above it.
          Drawn last so it covers the shadows' edge, and it overlaps the box's top by 1pt (same color there). */}
      {flushTop && <View pointerEvents="none" style={[styles.above, { backgroundColor: aboveColor ?? lift.shineTop }]}>
        {topGlow && <View style={[StyleSheet.absoluteFill, { backgroundColor: lift.innerHighlight }]} />}
        {topGlow && <View style={[StyleSheet.absoluteFill, { backgroundColor: lift.screenGlow }]} />}
      </View>}
    </View>
  );
}

/** The leader's corner: a soft glow coming out of the top corner, and its team-color outline (arc + two fading lines). */
function CornerGlow({ glow, width, height, topStop, corner }: { glow: LiftGlow; width: number; height: number; topStop?: number; corner?: number }) {
  const lift = useMaroonMastersMod() ? maroonMastersLift : defaultLift;
  const left = glow.corner === "left";
  const r = corner ?? radius.card;
  const w = lift.cornerWidth;
  // A straight gradient whose fade lines cut the corner off: it reaches glowAcross of the width along the top and
  // glowDown of the height down the side, so it reads as light from the corner, not a wash down the side.
  const a = width * lift.glowAcross, b = height * lift.glowDown;
  const l2 = 1 / (1 / (a * a) + 1 / (b * b));
  const dx = l2 / a / width, dy = l2 / b / height;
  // The lines stop before the far corners' curves; they've faded out by then.
  const down = Math.max(0, Math.min(height * lift.cornerDown, height - r) - r);
  const across = Math.max(0, Math.min(topStop === undefined ? width * lift.cornerAcross : width / 2 - topStop, width - r) - r);
  const fade = { colors: [glow.color, glow.color, "transparent"] as const, locations: [0, lift.cornerSolid, 1] as const };
  const side = left ? { left: 0 } : { right: 0 };
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[`${glow.color}${lift.glowStrong}`, `${glow.color}${lift.glowSoft}`, "transparent"]} locations={[0, 0.45, 1]}
        start={{ x: left ? 0 : 1, y: 0 }} end={{ x: left ? dx : 1 - dx, y: dy }} style={StyleSheet.absoluteFill} />
      <View style={[styles.arc, side, { width: r, height: r, borderTopWidth: w, borderColor: glow.color },
        left ? { borderLeftWidth: w, borderTopLeftRadius: r } : { borderRightWidth: w, borderTopRightRadius: r }]} />
      <LinearGradient {...fade} start={{ x: left ? 0 : 1, y: 0.5 }} end={{ x: left ? 1 : 0, y: 0.5 }}
        style={[styles.line, left ? { left: r } : { right: r }, { top: 0, width: across, height: w }]} />
      <LinearGradient {...fade}
        style={[styles.line, side, { top: r, width: w, height: down }]} />
    </View>
  );
}

const lift = defaultLift;
/** The glass box's faint light from the top. */
const GLASS_SHINE = "rgba(255,255,255,0.08)";
const styles = StyleSheet.create({
  // Shadows only draw outside a view that doesn't clip, so the two shadow views stay unclipped and the face clips.
  shell: { borderRadius: radius.card, backgroundColor: lift.shineBottom },
  layer: { flexGrow: 1, borderRadius: radius.card, backgroundColor: lift.shineBottom },
  face: { flexGrow: 1, borderRadius: radius.card, overflow: "hidden" },
  goldLine: { borderWidth: lift.goldWidth, borderColor: lift.goldLine },
  square: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  above: { position: "absolute", left: 0, right: 0, top: -2000, height: 2001, backgroundColor: lift.shineTop },
  noTopLine: { borderTopWidth: 0 },
  topHairline: { position: "absolute", top: 0, left: radius.card, right: radius.card, height: StyleSheet.hairlineWidth },
  arc: { position: "absolute", top: 0 },
  line: { position: "absolute" },
  content: { flexGrow: 1 },
  // Glass (match boxes): see-through, a thin soft light line all round, a faint light from the top.
  glassShell: { borderRadius: radius.card },
  glassFace: { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: "rgba(255,255,255,0.16)" },
  glassTint: { backgroundColor: "rgba(255,255,255,0.07)" },
});
