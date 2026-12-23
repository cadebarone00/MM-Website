import { View } from "react-native";
import { Text } from "~/components/Text.tsx";
import Svg, { Circle } from "react-native-svg";
import { fonts } from "~/lib/theme.ts";

/**
 * The money mark (owner 2026-12-10: not a real currency, not bitcoin): a golf ball marker — the coin you drop to mark
 * your ball on the green — with a serif lowercase "b" (Balata) in the middle. Used for Balata Coins (Predict) and Play's Game row.
 */
export function BallMarker({ size = 20, color }: { size?: number; color: string }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute" }}>
        <Circle cx={12} cy={12} r={10.5} stroke={color} strokeWidth={1.8} fill="none" />
        <Circle cx={12} cy={12} r={7.9} stroke={color} strokeWidth={0.9} strokeDasharray="1.4 1.4" fill="none" />
      </Svg>
      {/* Centered by the glyph, not the line box: Spectral's box is 1.059em above the baseline and 0.463em below, and a
          lowercase b stands about 0.75em tall, so it sits 0.077em high — nudged down by that. */}
      <Text allowFontScaling={false} style={{ fontFamily: fonts.bold, fontSize: size * 0.56, color, includeFontPadding: false, transform: [{ translateY: size * 0.56 * 0.077 }] }}>b</Text>
    </View>
  );
}
