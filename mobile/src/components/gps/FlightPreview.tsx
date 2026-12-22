import { memo } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { previewGuides, previewPoints } from "~/components/gps/flightPreview.ts";
import { colors, radius } from "~/lib/theme.ts";

const SKY = "rgba(255,255,255,0.04)";
const GROUND = "rgba(46,107,79,0.35)";
const GUIDE = "rgba(201,168,110,0.22)"; // colors.gold at 22% (shared brass gold)

/** The tracer's line: thick near the viewer, thin far away. */
const strokeFor = (depth: number) => Math.max(1, Math.min(4.5, 9 / Math.sqrt(depth)));

/**
 * The shot details sheet's tracer, seen from behind the ball flying away (projection in flightPreview.ts). A fixed
 * size box: `width` x `height` never change with the sliders, only the gold line inside does.
 */
export const FlightPreview = memo(function FlightPreview({ apexFeet, curve, width, height }: { apexFeet: number; curve: number; width: number; height: number }) {
  const size = { width, height };
  const points = previewPoints(apexFeet, curve, size);
  const { horizon, vanishX, depthLines } = previewGuides(size);
  const land = points[points.length - 1];
  return (
    <View style={{ width, height, borderRadius: radius.control, overflow: "hidden", backgroundColor: colors.darkBackground }}
      accessibilityLabel="Shot shape preview">
      <Svg width={width} height={height}>
        <Rect x={0} y={0} width={width} height={horizon} fill={SKY} />
        <Rect x={0} y={horizon} width={width} height={height - horizon} fill={GROUND} />
        {/* The ground going away: two lines to the vanishing point and a few lines across it. */}
        <Line x1={width * 0.18} y1={height} x2={vanishX} y2={horizon} stroke={GUIDE} strokeWidth={1} />
        <Line x1={width * 0.82} y1={height} x2={vanishX} y2={horizon} stroke={GUIDE} strokeWidth={1} />
        {depthLines.map((y) => <Line key={y} x1={0} y1={y} x2={width} y2={y} stroke={GUIDE} strokeWidth={0.75} />)}
        {points.slice(1).map((p, i) => (
          <Line key={i} x1={points[i].x} y1={points[i].y} x2={p.x} y2={p.y} stroke={colors.gold} strokeWidth={strokeFor(p.depth)} strokeLinecap="round" />
        ))}
        <Circle cx={land.x} cy={land.y} r={3} fill={colors.goldBright} />
      </Svg>
    </View>
  );
});
