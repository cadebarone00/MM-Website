import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Text } from "~/components/Text.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** The Scout page's panel: dark green at about 92%. */
const PANEL_FILL = "rgba(15,42,30,0.92)";
/** The bottom panel's body never changes height (three rows of buttons and a title), so the map's band stays put. */
const BODY = 204;
/** The rundown's room: the flat screen's panel body plus its footer. */
const RUNDOWN = 286;

export type PanelButtonSpec = { label: string; onPress(): void; primary?: boolean; disabled?: boolean };
/** What the bottom panel shows: a title (a question's is big and centered), a hint, then rows of buttons. */
export type Panel3d = {
  title?: string; question?: boolean; hint?: string; rows: PanelButtonSpec[][];
  /** A small text button at the top right of the body (Edit Shot), when there is no title. */
  link?: PanelButtonSpec;
};

/**
 * The GPS hole screen's full-screen layout over the 3D hole (design addendum): the map fills the screen, the header
 * floats on top, the buttons in a panel at the bottom, the rundown in a sheet that slides up. Presentational only:
 * GpsHoleScreen owns every decision. `onInset` reports how much of the map the top bar and bottom panel cover.
 */
export function GpsHole3dLayout({ map, heading, status, live, note, moves, panel, rundown, onBack, onInset }: {
  map: ReactNode; heading: string; status: string; live: string; note: string | null;
  moves: { onMoveTee(): void; onMovePin(): void } | null;
  panel: Panel3d | null; rundown: ReactNode | null; onBack(): void;
  onInset(inset: { top: number; bottom: number }): void;
}) {
  const insets = useSafeAreaInsets();
  const sizes = useRef({ top: 0, bottom: 0 });
  const measure = (side: "top" | "bottom") => (e: LayoutChangeEvent) => {
    const height = Math.round(e.nativeEvent.layout.height);
    if (sizes.current[side] === height) return;
    sizes.current = { ...sizes.current, [side]: height };
    onInset(sizes.current);
  };

  return (
    <View style={styles.page}>
      <View style={StyleSheet.absoluteFill}>{map}</View>
      <View style={[styles.top, { paddingTop: insets.top + 4 }]} onLayout={measure("top")}>
        <View style={styles.headerRow}>
          <BackButton onPress={onBack} tone="dark" />
          <View style={styles.headerText}>
            <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>{heading}</Text>
            <Text style={styles.status} numberOfLines={1}>{status}</Text>
          </View>
          {moves && (
            <View style={styles.moves}>
              <Pressable accessibilityRole="button" onPress={moves.onMoveTee} style={styles.move}><Text style={styles.moveText}>Move tee</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={moves.onMovePin} style={styles.move}><Text style={styles.moveText}>Move pin</Text></Pressable>
            </View>
          )}
        </View>
        <Text style={styles.live} numberOfLines={1} accessibilityLiveRegion="polite">{live}</Text>
      </View>
      {panel && !rundown && (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]} onLayout={measure("bottom")}>
          <Text style={styles.note} numberOfLines={1} accessibilityLiveRegion="polite">{note ?? ""}</Text>
          <View style={styles.body}>
            {panel.title ? <Text style={panel.question ? styles.question : styles.title} accessibilityRole="header">{panel.title}</Text> : null}
            {panel.hint ? <Text style={styles.hint}>{panel.hint}</Text> : null}
            {panel.link && !panel.title ? (
              <View style={styles.linkRow}>
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!panel.link.disabled }} disabled={panel.link.disabled} hitSlop={8}
                  onPress={panel.link.onPress} style={({ pressed }) => [styles.link, panel.link?.disabled && styles.disabled, pressed && styles.pressed]}>
                  <Text style={styles.linkText}>{panel.link.label}</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.rows}>
              {panel.rows.map((row, r) => (
                <View key={r} style={styles.row}>{row.map((b) => <PanelButton key={b.label} {...b} />)}</View>
              ))}
            </View>
          </View>
        </View>
      )}
      {rundown && <RundownSheet bottom={insets.bottom} note={note}>{rundown}</RundownSheet>}
    </View>
  );
}

/** The rundown over the map, sliding up from the bottom. */
function RundownSheet({ bottom, note, children }: { bottom: number; note: string | null; children: ReactNode }) {
  const slide = useRef(new Animated.Value(RUNDOWN + 80)).current;
  useEffect(() => { Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start(); }, [slide]);
  return (
    <Animated.View style={[styles.bottom, styles.sheet, { paddingBottom: bottom + 12, transform: [{ translateY: slide }] }]}>
      <Text style={styles.note} numberOfLines={1} accessibilityLiveRegion="polite">{note ?? ""}</Text>
      <View style={styles.rundown}>{children}</View>
    </Animated.View>
  );
}

function PanelButton({ label, onPress, primary = false, disabled = false }: PanelButtonSpec) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={primary ? styles.primaryText : styles.secondaryText} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  top: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: gutter, paddingBottom: 8, backgroundColor: PANEL_FILL },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerText: { flex: 1, minWidth: 0 },
  heading: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  status: { height: 18, fontFamily: fonts.regular, fontSize: 13, color: colors.tripGold },
  moves: { flexDirection: "row", gap: 6 },
  move: { height: 36, paddingHorizontal: 10, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine, backgroundColor: colors.tripPillFill },
  moveText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  live: { height: 28, marginTop: 2, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: gutter, paddingTop: 6, backgroundColor: PANEL_FILL, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  sheet: { paddingTop: 10 },
  note: { height: 20, fontFamily: fonts.regular, fontSize: 14, color: colors.goldBright },
  body: { height: BODY, gap: 10 },
  rundown: { height: RUNDOWN },
  rows: { flex: 1, justifyContent: "flex-end", gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  hint: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.cream },
  question: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream, textAlign: "center" },
  row: { flexDirection: "row", gap: 10 },
  linkRow: { height: 30, flexDirection: "row", justifyContent: "flex-end" },
  link: { height: 30, paddingHorizontal: 4, justifyContent: "center" },
  linkText: { fontFamily: fonts.bold, fontSize: 15, color: colors.tripGold, textDecorationLine: "underline" },
  button: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  primary: { backgroundColor: colors.gold },
  secondary: { borderWidth: 1, borderColor: colors.tripBorder },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
