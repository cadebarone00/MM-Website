import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, withAlpha, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { GlassBacking, glassGoldTint } from "~/components/Glass.tsx";

/**
 * The format picker: slide sideways; the format in the see-through pill in the middle is the one picked. Tap a format to
 * slide it in. Snaps to one format at a time. Centers itself in whatever width it is given (full screen or inside a box).
 * Used by Trip Settings → Team Competition (owner 2026-11-30: the Golf Schedule round screen only shows the format).
 */
const FULL_WIDTH = 132, COMPACT_WIDTH = 104;
export function FormatSlider({ options, value, onChange, disabled, label = "Format", compact = false, liquidGlass = false }: { options: readonly string[]; value: string; onChange: (v: string) => void; disabled: boolean; label?: string; liquidGlass?: boolean;
  /** Smaller and shorter (Trip Settings' round boxes, owner 2026-12-01). */
  compact?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const FORMAT_WIDTH = compact ? COMPACT_WIDTH : FULL_WIDTH;
  const h = compact ? { height: 30 } : null;
  const [width, setWidth] = useState(0);
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const side = Math.max(0, (width - FORMAT_WIDTH) / 2);
  const index = Math.max(0, options.indexOf(value));
  // Wherever the slide stops, finish on the nearest format, right under the pill (owner 2026-12-16: it could stop
  // halfway between two names).
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.min(options.length - 1, Math.max(0, Math.round(x / FORMAT_WIDTH)));
    if (Math.abs(x - i * FORMAT_WIDTH) > 0.5) ref.current?.scrollTo({ x: i * FORMAT_WIDTH, animated: true });
    if (options[i] !== value) onChange(options[i]);
  };
  // Opening the page again: the starting offset is set before the row is measured, so iOS cuts it short and the picked
  // format sits right of the pill. Snap it under the pill once the size is known (not on every change, so a tapped
  // format still slides in smoothly).
  const center = () => ref.current?.scrollTo({ x: index * FORMAT_WIDTH, animated: false });
  useEffect(() => { if (width > 0) center(); }, [width, FORMAT_WIDTH]);
  const slideTo = (name: string) => { onChange(name); ref.current?.scrollTo({ x: options.indexOf(name) * FORMAT_WIDTH, animated: true }); };
  return <View style={[styles.slider, h, disabled && styles.dim]} pointerEvents={disabled ? "none" : "auto"} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    accessibilityRole="adjustable" accessibilityLabel={`${label}: ${value}`} accessibilityState={{ disabled }}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
    onAccessibilityAction={(e) => slideTo(options[Math.min(options.length - 1, Math.max(0, index + (e.nativeEvent.actionName === "increment" ? 1 : -1)))])}>
    {width > 0 && <>
      <View pointerEvents="none" style={[styles.pill, h, { left: side, width: FORMAT_WIDTH }]}>
        {liquidGlass && <GlassBacking radius={999} tint={glassGoldTint} />}
      </View>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToOffsets={options.map((_, i) => i * FORMAT_WIDTH)} decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: side }} contentOffset={{ x: index * FORMAT_WIDTH, y: 0 }} onContentSizeChange={center} onMomentumScrollEnd={settle} onScrollEndDrag={(e) => { if (!e.nativeEvent.velocity?.x) settle(e); }}>
        {options.map((name) => <Pressable key={name} onPress={() => slideTo(name)} style={[styles.item, h, { width: FORMAT_WIDTH }]}>
          <Text style={[styles.text, compact && styles.textSmall, name === value && styles.textOn]} numberOfLines={1}>{name}</Text>
        </Pressable>)}
      </ScrollView>
    </>}
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  slider: { height: 44 },
  dim: { opacity: 0.5 },
  pill: { position: "absolute", top: 0, height: 44, borderRadius: radius.pill, backgroundColor: withAlpha(colors.avatarGold, 0.18), borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.55) },
  item: { height: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  text: { fontFamily: fonts.semibold, fontSize: 14, color: colors.wizardMuted },
  textSmall: { fontSize: 12 },
  textOn: { color: colors.cream, fontFamily: fonts.bold },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
