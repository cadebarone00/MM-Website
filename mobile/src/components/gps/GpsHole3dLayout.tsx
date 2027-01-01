import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import type { GreenYards } from "~/lib/greenYards.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** The Scout page's panel: dark green at about 92%. */
const PANEL_FILL = "rgba(15,42,30,0.92)";
/** Keeps numbers readable over grass, sand and sky. */
const YARDS_SHADOW = { textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 };
/** The rundown's room. */
const RUNDOWN = 316;

export type PanelButtonSpec = { label: string; onPress(): void; primary?: boolean; disabled?: boolean };
/** What the bottom shows: one main button (it changes with the step), or a question with its answers. */
export type Panel3d =
  | { main: PanelButtonSpec; hint?: string; /** Beside the main button (Penalty; Tap-In and Made It while putting). */ others: PanelButtonSpec[] }
  | { question: string; rows: PanelButtonSpec[][] };

/**
 * The GPS hole screen's layout over the 3D hole (owner 2026-12-30: as simple as it can be). The hole fills the screen;
 * one line on top, one main button (and Penalty) at the bottom, and round buttons stacked on the right of the map (owner
 * 2026-12-31).
 * Presentational only: GpsHoleScreen owns every decision. `onInset` reports how much of the map is covered; only the
 * main button's bar counts, so a question never moves the map.
 */
export function GpsHole3dLayout({ map, heading, live, yards, status, note, tilt, onTilt, green, undo, onAtBall, panel, onShots, more, rundown, onBack, onInset }: {
  map: ReactNode; heading: string; live: string; /** To the green, top left like Scout; null = hidden. */ yards: GreenYards | null; status: string; note: string | null;
  tilt: boolean; onTilt(): void;
  /** The green zoom; null = not offered now. */ green: { on: boolean; onPress(): void } | null;
  /** Takes back the last shot; null = not offered now. */ undo: { disabled: boolean; onPress(): void } | null;
  /** Puts the pin where I'm standing; null = I'm not on this hole. */ onAtBall: (() => void) | null;
  panel: Panel3d | null; /** Every full shot's club, height and curve; null = no shots yet. */ onShots: (() => void) | null; /** Behind "•••". */ more: PanelButtonSpec[]; rundown: ReactNode | null; onBack(): void;
  onInset(inset: { top: number; bottom: number }): void;
}) {
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);
  const sizes = useRef({ top: 0, bottom: 0 });
  const measure = (side: "top" | "bottom") => (e: LayoutChangeEvent) => {
    const height = Math.round(e.nativeEvent.layout.height);
    if (sizes.current[side] === height) return;
    sizes.current = { ...sizes.current, [side]: height };
    onInset(sizes.current);
  };
  const asking = panel && "question" in panel ? panel : null, main = panel && "main" in panel ? panel : null;
  const message = note ?? main?.hint ?? "";
  // Clear of the bar: its padding (12 + 12), its 52 buttons and a gap.
  const aboveBar = insets.bottom + 92;
  const over = (
    <View pointerEvents="none" style={[styles.over, { bottom: aboveBar }]}>
      {message ? <Text style={styles.note} numberOfLines={2} accessibilityLiveRegion="polite">{message}</Text> : null}
    </View>
  );

  return (
    <View style={styles.page}>
      <View style={StyleSheet.absoluteFill}>{map}</View>
      <View style={[styles.top, { paddingTop: insets.top + 2 }]} onLayout={measure("top")}>
        <BackButton onPress={onBack} tone="dark" />
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>{heading}</Text>
        {status ? <Text style={styles.status} numberOfLines={1}>{status}</Text> : null}
        <Text style={styles.live} numberOfLines={1} accessibilityLiveRegion="polite">{live}</Text>
      </View>

      {yards && main && !rundown && (
        <View pointerEvents="none" style={[styles.yards, { top: insets.top + 60 }]} accessible accessibilityLabel={`Back ${yards.back}, middle ${yards.middle}, front ${yards.front} yards`}>
          <Yards value={yards.back} label="Back" /><Yards value={yards.middle} label="Middle" big /><Yards value={yards.front} label="Front" />
        </View>
      )}

      {main && !rundown && (
        <View pointerEvents="box-none" style={[styles.tools, { bottom: aboveBar }]}>
          <Round label={tilt ? "Switch to 2D view" : "Switch to 3D view"} onPress={onTilt}><Text style={styles.roundText}>{tilt ? "2D" : "3D"}</Text></Round>
          {green && <Round label={green.on ? "Show the whole hole" : "Zoom to the green"} on={green.on} onPress={green.onPress}><FlagIcon /></Round>}
          {undo && <Round label="Undo last shot" disabled={undo.disabled} onPress={undo.onPress}><UndoIcon /></Round>}
          {onAtBall && <Round label="I'm at my ball" onPress={onAtBall}><TargetIcon /></Round>}
          {onShots && <Round label="Clubs, height and curve of your shots" onPress={onShots}><ClubIcon /></Round>}
          {more.length > 0 && <Round label="More options" onPress={() => setMenu(true)}><Text style={styles.roundText}>•••</Text></Round>}
        </View>
      )}

      {main && !rundown && (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]} onLayout={measure("bottom")}>
          <View style={styles.row}>
            <PanelButton {...main.main} primary />
            {main.others.map((b) => <View key={b.label} style={main.others.length > 1 ? styles.sideSmall : styles.side}><PanelButton {...b} /></View>)}
          </View>
        </View>
      )}

      {main && !rundown && over}

      {asking && !rundown && (
        <View style={[styles.bottom, styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={styles.question} accessibilityRole="header">{asking.question}</Text>
          {asking.rows.map((row, r) => <View key={r} style={styles.row}>{row.map((b) => <PanelButton key={b.label} {...b} />)}</View>)}
        </View>
      )}

      {menu && main && !rundown && (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setMenu(false)} style={styles.scrim} />
          <View style={[styles.bottom, styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            {more.map((b) => (
              <Pressable key={b.label} accessibilityRole="button" onPress={() => { setMenu(false); b.onPress(); }} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <Text style={styles.itemText}>{b.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {rundown && <RundownSheet bottom={insets.bottom} note={note}>{rundown}</RundownSheet>}
    </View>
  );
}

/** One number on the view, no card behind it: the same sizes as Scout In 3D (phone/page.html). */
function Yards({ value, label, big = false }: { value: number; label: string; big?: boolean }) {
  return (
    <View style={big && styles.yardsMiddle}>
      <Text style={[styles.yardsNumber, big && styles.yardsBig]}>{value}</Text>
      <Text style={styles.yardsLabel}>{label}</Text>
    </View>
  );
}

/** The rundown over the map, sliding up from the bottom. */
function RundownSheet({ bottom, note, children }: { bottom: number; note: string | null; children: ReactNode }) {
  const slide = useRef(new Animated.Value(RUNDOWN + 80)).current;
  useEffect(() => { Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start(); }, [slide]);
  return (
    <Animated.View style={[styles.bottom, styles.sheet, { paddingBottom: bottom + 12, transform: [{ translateY: slide }] }]}>
      {note ? <Text style={styles.sheetNote} numberOfLines={1} accessibilityLiveRegion="polite">{note}</Text> : null}
      <View style={styles.rundown}>{children}</View>
    </Animated.View>
  );
}

/** Also used by the 3D hole page (ShotMapSheet), so looking back feels like scoring. */
export function Round({ label, on = false, disabled = false, onPress, children }: { label: string; on?: boolean; disabled?: boolean; onPress(): void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.round, on && styles.roundOn, disabled && styles.roundOff, pressed && styles.pressed]}>{children}</Pressable>
  );
}
export const FlagIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 22 22"><Path d="M7 20 V3 L17 6.5 L7 10" fill="none" stroke={colors.cream} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></Svg>
);
const UndoIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M8 4 L3.5 8.5 L8 13 M4 8.5 H14.5 A5.5 5.5 0 0 1 14.5 19.5 H8" fill="none" stroke={colors.cream} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" /></Svg>
);
/** A golf club, drawn like the flag. */
const ClubIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 22 22"><Path d="M17 2 L11 14.5 C8 12.2 3 13.4 2.6 17.2 C2.5 18.8 3.4 19.5 4.8 19.5 H10.6 C12.2 18 12.3 15.8 11 14.5" fill="none" stroke={colors.cream} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></Svg>
);
const TargetIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={7} fill="none" stroke={colors.cream} strokeWidth={2} /><Circle cx={12} cy={12} r={2.5} fill={colors.goldBright} />
    <Path d="M12 1.5 V5 M12 19 V22.5 M1.5 12 H5 M19 12 H22.5" stroke={colors.cream} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export function PanelButton({ label, onPress, primary = false, disabled = false }: PanelButtonSpec) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={primary ? styles.primaryText : styles.secondaryText} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

export const gpsLayoutStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  top: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: gutter, paddingBottom: 6, backgroundColor: PANEL_FILL },
  heading: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  status: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.tripGold },
  live: { fontFamily: fonts.bold, fontSize: 18, color: colors.goldBright },
  yards: { position: "absolute", left: 18 },
  yardsMiddle: { marginVertical: 8 },
  yardsNumber: { fontFamily: "System", fontWeight: "700", fontSize: 24, lineHeight: 28, color: "#fff", ...YARDS_SHADOW },
  yardsBig: { fontSize: 42, lineHeight: 46 },
  yardsLabel: { fontFamily: "System", fontWeight: "600", fontSize: 12, color: "#fff", ...YARDS_SHADOW },
  tools: { position: "absolute", right: gutter, gap: 10 },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: PANEL_FILL, borderWidth: 1, borderColor: colors.tripPillLine },
  roundOn: { borderColor: colors.goldBright },
  roundOff: { opacity: 0.55 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.35)" },
  item: { minHeight: 48, justifyContent: "center" },
  itemText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  roundText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: gutter, paddingTop: 12 },
  // Over the map, not part of the bar, so the map never shifts.
  over: { position: "absolute", left: gutter, right: gutter + 60, alignItems: "flex-start", gap: 8 },
  note: { maxWidth: "100%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.control, overflow: "hidden", backgroundColor: PANEL_FILL, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  sheet: { gap: 10, paddingTop: 14, backgroundColor: PANEL_FILL, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  sheetNote: { fontFamily: fonts.regular, fontSize: 14, color: colors.goldBright },
  rundown: { height: RUNDOWN },
  question: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream, textAlign: "center" },
  row: { flexDirection: "row", gap: 10 },
  button: { flex: 1, height: 52, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  primary: { backgroundColor: colors.gold },
  secondary: { borderWidth: 1, borderColor: colors.tripBorder },
  primaryText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  sideSmall: { width: 92, borderRadius: radius.control, backgroundColor: PANEL_FILL },
  side: { width: 112, borderRadius: radius.control, backgroundColor: PANEL_FILL },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
const styles = gpsLayoutStyles;
