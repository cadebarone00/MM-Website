import { useEffect, useRef, useState, type ComponentRef } from "react";
import { PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APEX_MAX_FEET, APEX_MIN_FEET, CLUBS, curveLabel, DEFAULT_CLUBS, guessApexFeet, type Club } from "@/lib/platform/golfGps/shots/flight";
import { FlightPreview } from "~/components/gps/FlightPreview.tsx";
import { settingsForClub, type ClubSettings } from "~/lib/clubSettings.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

const PANEL_FILL = "rgba(15,42,30,0.96)";
const PREVIEW_HEIGHT = 170;
const SLIDER_COLUMN = 56;
const TRACK = 4;
const THUMB = 24;

type Flight = { club: Club | null; apexFeet: number; curve: number };
/** One shot of the hole. `index` = its place in the hole's shots; `number` = the one on its dot on the map. */
export type ListedShot = { index: number; number: number; yards: number; club: Club | null; apexFeet: number | null; curve: number | null };
export type ShotDetails = Flight & { index: number };

/**
 * Shot details (design .superpowers/sdd/gps-replay/design.md): every shot on the hole not hit with a putter, one tab each
 * (owner 2026-12-31: it must be clear which shot is being set), with its club and the flight's height and shape on
 * sliders, previewed by a tracer from behind the ball. Done saves them all together. Sits over the hole map and covers
 * it, so the pin and the map's buttons can't be used while it is open. Nothing in it changes size with the values.
 */
export function ShotDetailsSheet({ shots, startAt, memory, bag, onDone, onCancel }: {
  shots: ListedShot[]; /** The shot showing first (its `index`). */ startAt: number;
  memory: ClubSettings;
  /** The clubs in my bag (What's in the bag on my profile). null = none picked: the usual list. */ bag: readonly Club[] | null;
  /** Only the shots that were changed. */ onDone(changed: ShotDetails[]): void; onCancel(): void;
}) {
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const [at, setAt] = useState(() => Math.max(0, shots.findIndex((s) => s.index === startAt)));
  const [edits, setEdits] = useState<Record<number, Flight>>({});
  const shot = shots[Math.min(at, shots.length - 1)], last = at >= shots.length - 1;
  const saved = (s: ListedShot): Flight => {
    const base = s.club ? settingsForClub(memory, s.club) : { apexFeet: Math.round(guessApexFeet(s.yards * 0.9144)), curve: 0 };
    return { club: s.club, apexFeet: s.apexFeet ?? base.apexFeet, curve: s.curve ?? 0 };
  };
  const { club, apexFeet, curve } = edits[shot.index] ?? saved(shot);
  const edit = (part: Partial<Flight>) => setEdits((all) => ({ ...all, [shot.index]: { ...(all[shot.index] ?? saved(shot)), ...part } }));
  const setApexFeet = (feet: number) => edit({ apexFeet: feet }), setCurve = (next: number) => edit({ curve: next });
  // A shot already saved with a club that has left the bag still shows it.
  const offered = CLUBS.filter((c) => (bag ?? DEFAULT_CLUBS).includes(c) || c === shot.club);
  const previewWidth = Math.max(120, screen - 2 * gutter - SLIDER_COLUMN - 10);

  // The chosen club in view when the sheet opens.
  const chips = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(false);
  const onChipLayout = (c: Club) => (e: LayoutChangeEvent) => {
    if (!scrolled.current && c === club) { scrolled.current = true; chips.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 40), animated: false }); }
  };

  const pick = (next: Club) => edit({ club: next, ...settingsForClub(memory, next) });
  const show = (next: number) => { scrolled.current = false; setAt(next); };
  const done = () => onDone(shots.flatMap((s) => (edits[s.index] ? [{ ...edits[s.index], index: s.index }] : [])));

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Covers the map: nothing behind the sheet can be touched while it is open. */}
      <View style={styles.backdrop} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header" accessibilityLiveRegion="polite">{`Shot ${shot.number}`}</Text>
          <Text style={styles.yards}>{`${shot.yards} yd`}</Text>
          <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={12} style={({ pressed }) => pressed && styles.pressed}><Text style={styles.skipText}>Cancel</Text></Pressable>
        </View>
        {shots.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsRow}>
            {shots.map((s, i) => {
              const name = (edits[s.index] ?? s).club;
              return (
                <Pressable key={s.index} accessibilityRole="tab" accessibilityLabel={`Shot ${s.number}, ${name ?? "no club"}, ${s.yards} yards`} accessibilityState={{ selected: i === at }} onPress={() => show(i)} style={styles.tab}>
                  <View style={[styles.dot, i === at && styles.dotOn]}><Text style={[styles.dotText, i === at && styles.chipTextOn]}>{s.number}</Text></View>
                  <Text style={[styles.tabText, i === at && styles.tabTextOn]} numberOfLines={1}>{name ?? "No club"}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <Text style={styles.label}>Club</Text>
        <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} key={`clubs:${shot.index}`} style={styles.chips} contentContainerStyle={styles.chipsRow}>
          {offered.map((c) => (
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
          {!last && (
            <Pressable accessibilityRole="button" onPress={() => show(at + 1)} style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
              <Text style={styles.nextText}>{`Shot ${shots[at + 1].number}  ›`}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={done} style={({ pressed }) => [styles.save, pressed && styles.pressed]}>
            <Text style={styles.saveText}>Done</Text>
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
  header: { height: 32, flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  tabs: { height: 66, marginTop: 8, flexGrow: 0, marginHorizontal: -gutter },
  tabsRow: { paddingHorizontal: gutter, gap: 6 },
  // A tab is the shot's numbered dot, as on the map, over its club.
  tab: { width: 72, alignItems: "center", gap: 4 },
  dot: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: colors.cream, alignItems: "center", justifyContent: "center" },
  dotOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  dotText: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  tabText: { fontFamily: fonts.regular, fontSize: 13, color: colors.tripMuted },
  tabTextOn: { fontFamily: fonts.bold, color: colors.cream },
  yards: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.tripGold },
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
  skipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  next: { flex: 1, height: 46, borderRadius: radius.control, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  nextText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  save: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  saveText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  pressed: { opacity: 0.85 },
});
