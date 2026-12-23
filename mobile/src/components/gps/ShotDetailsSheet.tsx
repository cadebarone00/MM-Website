import { useEffect, useRef, useState, type ComponentRef } from "react";
import { PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APEX_MAX_FEET, APEX_MIN_FEET, CLUBS, curveLabel, type Club } from "@/lib/platform/golfGps/shots/flight";
import { FlightPreview } from "~/components/gps/FlightPreview.tsx";
import { settingsForClub, type ClubSettings } from "~/lib/clubSettings.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

const PANEL_FILL = "rgba(15,42,30,0.96)";
const PREVIEW_HEIGHT = 170;
const SLIDER_COLUMN = 56;
const TRACK = 4;
const THUMB = 24;

export type ShotDetails = { club: Club; apexFeet: number; curve: number };

/**
 * Shot details (design .superpowers/sdd/gps-replay/design.md): which club, and the flight's height and shape, previewed
 * by a tracer from behind the ball. Sits over the hole map (the 3D layout and the flat one) and covers it, so the pin
 * and the map's buttons can't be used while it is open. One fixed height; nothing in it changes size with the values.
 * `initial` = the shot's saved details (Edit Shot), else the last club used with its remembered settings, else no club.
 */
export function ShotDetailsSheet({ shotNumber, yards, initial, memory, onSave, onSkip }: {
  shotNumber: number; yards: number | null;
  initial: { club: Club | null; apexFeet: number; curve: number };
  memory: ClubSettings;
  onSave(details: ShotDetails): void; onSkip(): void;
}) {
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const [club, setClub] = useState<Club | null>(initial.club);
  const [apexFeet, setApexFeet] = useState(initial.apexFeet);
  const [curve, setCurve] = useState(initial.curve);
  const previewWidth = Math.max(120, screen - 2 * gutter - SLIDER_COLUMN - 10);

  // The chosen club in view when the sheet opens.
  const chips = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(false);
  const onChipLayout = (c: Club) => (e: LayoutChangeEvent) => {
    if (!scrolled.current && c === initial.club) { scrolled.current = true; chips.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 40), animated: false }); }
  };

  const pick = (next: Club) => {
    setClub(next);
    const setting = settingsForClub(memory, next);
    setApexFeet(setting.apexFeet);
    setCurve(setting.curve);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Covers the map: nothing behind the sheet can be touched while it is open. */}
      <View style={styles.backdrop} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{`Shot ${shotNumber}`}</Text>
          <Text style={styles.yards}>{yards === null ? "" : `${yards} yd`}</Text>
        </View>

        <Text style={styles.label}>Club</Text>
        <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipsRow}>
          {CLUBS.map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: c === club }} onPress={() => pick(c)} onLayout={onChipLayout(c)}
              style={({ pressed }) => [styles.chip, c === club && styles.chipOn, pressed && styles.pressed]}>
              <Text style={[styles.chipText, c === club && styles.chipTextOn]}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.previewRow}>
          <FlightPreview apexFeet={apexFeet} curve={curve} width={previewWidth} height={PREVIEW_HEIGHT} />
          <View style={styles.heightColumn}>
            <Text style={styles.value} numberOfLines={1}>{`${Math.round(apexFeet)} ft`}</Text>
            <DragSlider vertical value={(apexFeet - APEX_MIN_FEET) / (APEX_MAX_FEET - APEX_MIN_FEET)}
              onChange={(v) => setApexFeet(Math.round(APEX_MIN_FEET + v * (APEX_MAX_FEET - APEX_MIN_FEET)))}
              label="Height" valueText={`${Math.round(apexFeet)} feet`} />
          </View>
        </View>

        <DragSlider value={(curve + 1) / 2} centerTick onChange={(v) => setCurve(snapCenter(v * 2 - 1))}
          label="Shape" valueText={curveLabel(curve)} />
        <View style={styles.shapeLabels}>
          <Text style={styles.shapeLabel}>Starts left</Text>
          <Text style={styles.shapeLabel}>Starts right</Text>
        </View>

        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !club }} disabled={!club}
            onPress={() => { if (club) onSave({ club, apexFeet, curve }); }}
            style={({ pressed }) => [styles.save, !club && styles.disabled, pressed && styles.pressed]}>
            <Text style={styles.saveText}>{club ? "Save Shot" : "Pick a club"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Two decimals, and a small dead zone at the middle so straight is easy to hit. */
const snapCenter = (curve: number) => (Math.abs(curve) < 0.04 ? 0 : Math.round(curve * 100) / 100);

/**
 * A slider dragged with one finger (PanResponder, no native package). `value` 0..1: left to right, or bottom to top
 * when `vertical`. The whole track is the touch target (at least 44pt across). Tapping jumps to the spot.
 */
function DragSlider({ value, onChange, vertical = false, centerTick = false, label, valueText }: {
  value: number; onChange(value: number): void; vertical?: boolean; centerTick?: boolean; label: string; valueText: string;
}) {
  const [length, setLength] = useState(0);
  const lengthRef = useRef(0);
  const start = useRef(0);
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; });
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      start.current = vertical ? e.nativeEvent.locationY : e.nativeEvent.locationX;
      change.current(sliderValue(start.current, lengthRef.current, vertical));
    },
    onPanResponderMove: (_e, g) => change.current(sliderValue(start.current + (vertical ? g.dy : g.dx), lengthRef.current, vertical)),
  })).current;
  const onLayout = (e: LayoutChangeEvent) => {
    const next = Math.round(vertical ? e.nativeEvent.layout.height : e.nativeEvent.layout.width);
    lengthRef.current = next;
    setLength(next);
  };
  const step = (by: number) => change.current(Math.min(1, Math.max(0, value + by)));

  // The thumb's center runs from THUMB / 2 to length - THUMB / 2, the same span sliderValue reads touches on.
  const travel = Math.max(0, length - THUMB) * Math.min(1, Math.max(0, value));
  return (
    <View style={vertical ? styles.vSlider : styles.hSlider} onLayout={onLayout} {...responder.panHandlers}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 0.05 : -0.05)}>
      {/* Children never take the touch, so locationX / locationY are always measured on the slider itself. */}
      <View pointerEvents="none" style={vertical ? styles.vTrack : styles.hTrack} />
      {centerTick && <View pointerEvents="none" style={vertical ? styles.vTick : styles.hTick} />}
      {length > 0 && <View pointerEvents="none" style={[styles.thumb, vertical ? { top: length - THUMB - travel, left: (SLIDER_COLUMN - THUMB) / 2 } : { left: travel, top: (minTap - THUMB) / 2 }]} />}
    </View>
  );
}

/** A touch `position` along a slider `length` long as a value 0..1 (bottom = 0 when vertical). */
function sliderValue(position: number, length: number, vertical: boolean): number {
  if (length <= THUMB) return 0;
  const v = Math.min(1, Math.max(0, (position - THUMB / 2) / (length - THUMB)));
  return vertical ? 1 - v : v;
}

const styles = StyleSheet.create({
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(4,16,11,0.45)" },
  sheet: {
    position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: gutter, paddingTop: 14,
    backgroundColor: PANEL_FILL, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card,
    borderTopWidth: 1, borderColor: colors.tripBorder,
  },
  header: { height: 32, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  yards: { fontFamily: fonts.bold, fontSize: 20, color: colors.tripGold },
  label: { height: 22, marginTop: 6, fontFamily: fonts.semibold, fontSize: 15, color: colors.tripLabel },
  chips: { height: minTap, flexGrow: 0, marginHorizontal: -gutter },
  chipsRow: { paddingHorizontal: gutter, gap: 8, alignItems: "center" },
  chip: { height: minTap, minWidth: 56, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine, backgroundColor: colors.tripPillFill, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  chipTextOn: { fontFamily: fonts.bold, color: colors.ink },
  previewRow: { height: PREVIEW_HEIGHT, marginTop: 12, flexDirection: "row", gap: 10 },
  heightColumn: { width: SLIDER_COLUMN, alignItems: "center" },
  value: { height: 22, width: SLIDER_COLUMN, textAlign: "center", fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  // Both sliders: the whole box takes the touch; track, tick and thumb are drawn inside it.
  vSlider: { flex: 1, width: SLIDER_COLUMN },
  vTrack: { position: "absolute", top: THUMB / 2, bottom: THUMB / 2, left: (SLIDER_COLUMN - TRACK) / 2, width: TRACK, borderRadius: TRACK / 2, backgroundColor: colors.tripLineFaint },
  vTick: { position: "absolute", top: "50%", marginTop: -1, left: (SLIDER_COLUMN - 14) / 2, width: 14, height: 2, backgroundColor: colors.tripGold },
  hSlider: { height: minTap, marginTop: 8 },
  hTrack: { position: "absolute", left: THUMB / 2, right: THUMB / 2, top: (minTap - TRACK) / 2, height: TRACK, borderRadius: TRACK / 2, backgroundColor: colors.tripLineFaint },
  hTick: { position: "absolute", left: "50%", marginLeft: -1, top: (minTap - 14) / 2, width: 2, height: 14, backgroundColor: colors.tripGold },
  thumb: { position: "absolute", width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.gold, borderWidth: 2, borderColor: colors.cream },
  shapeLabels: { height: 20, flexDirection: "row", justifyContent: "space-between" },
  shapeLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.tripMuted },
  buttons: { height: 46, marginTop: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  skip: { height: 46, minWidth: 72, alignItems: "center", justifyContent: "center" },
  skipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream, textDecorationLine: "underline" },
  save: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  saveText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
