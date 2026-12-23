import { createContext, useContext, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView, type SFSymbol } from "expo-symbols";
import * as Haptics from "expo-haptics";
import type { CalendarEvent } from "~/lib/tripCalendar.ts";

/**
 * Pretend Apple pieces (spec "Golf Trip Home, Apple look" → "Sim look-alikes"): drawn copies of Apple's press-and-hold menu,
 * New Event screen and Maps place card, so the owner can see roughly what Phases 3–4 look like on a build that doesn't have
 * the real add-ons yet. Turned on only by the Trip simulator's "Pretend Apple pieces" switch, and a real piece always wins.
 * Every copy wears a "PRETEND" tag. Apple's light colors on purpose (these copy Apple, not our theme).
 */
export const PretendApple = createContext(false);
export const usePretendApple = () => useContext(PretendApple);

const apple = {
  blue: "#007AFF", red: "#FF3B30", label: "#000000", secondary: "rgba(60,60,67,0.6)", separator: "rgba(60,60,67,0.29)",
  grouped: "#F2F2F7", cell: "#FFFFFF", fill: "rgba(118,118,128,0.12)", menu: "rgba(249,249,249,0.97)",
};

function PretendTag({ style }: { style?: object }) {
  return <View style={[styles.tag, style]} pointerEvents="none"><Text style={styles.tagText}>PRETEND</Text></View>;
}

// ——— 1. Press-and-hold menu

export type PretendAction = { label: string; icon: SFSymbol; onPress: () => void; destructive?: boolean };
type Frame = { x: number; y: number; width: number; height: number };

/** The lifted row + Apple's menu, drawn over a dimmed page at the row's spot on screen. */
export function PretendHoldMenu({ frame, actions, preview, onClose }: { frame: Frame; actions: PretendAction[]; preview: React.ReactNode; onClose: () => void }) {
  const { height: screen } = useWindowDimensions();
  const menuHeight = actions.length * 44;
  const below = frame.y + frame.height + 8 + menuHeight < screen - 40;
  const menuTop = below ? frame.y + frame.height + 8 : Math.max(40, frame.y - 8 - menuHeight);
  useEffect(() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }, []);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={[StyleSheet.absoluteFill, styles.dim]} />
      <View pointerEvents="none" style={[styles.lifted, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]}>{preview}</View>
      <View style={[styles.menu, { top: menuTop, left: Math.min(frame.x + 8, 16 + 8) }]} accessibilityRole="menu">
        {actions.map((action, i) => (
          <Pressable key={action.label} accessibilityRole="menuitem" onPress={() => { onClose(); action.onPress(); }}
            style={({ pressed }) => [styles.menuRow, i > 0 && styles.menuLine, pressed && { backgroundColor: "rgba(0,0,0,0.08)" }]}>
            <Text style={[styles.menuText, action.destructive && { color: apple.red }]}>{action.label}</Text>
            <SymbolView name={action.icon} size={18} tintColor={action.destructive ? apple.red : apple.label} />
          </Pressable>
        ))}
      </View>
      <PretendTag style={{ position: "absolute", top: menuTop - 22, left: Math.min(frame.x + 8, 24) }} />
    </Modal>
  );
}

// ——— Apple-style sheet shell (light, rounded top, grabber)

function AppleSheet({ onClose, children, background = apple.grouped }: { onClose: () => void; children: React.ReactNode; background?: string }) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.sheet, { height: height * 0.9, backgroundColor: background }]}>
          <View style={styles.grabber} />
          {children}
        </View>
      </View>
    </Modal>
  );
}

// ——— 2. New Event (Add to Calendar)

function when(date: Date, zone: string | null, allDay: boolean) {
  const options: Intl.DateTimeFormatOptions = allDay ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" };
  try { return date.toLocaleString("en-US", { ...options, ...(zone ? { timeZone: zone } : {}) }); } catch { return date.toLocaleString("en-US", options); }
}

/** A drawn copy of Apple's New Event screen with the real filled-in values. Add only closes it (nothing is saved). */
export function PretendNewEvent({ event, onClose }: { event: CalendarEvent; onClose: () => void }) {
  const [added, setAdded] = useState(false);
  const zone = event.timeZone ?? null;
  return (
    <AppleSheet onClose={onClose}>
      <View style={styles.navBar}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10}><Text style={[styles.navButton, { color: apple.red }]}>Cancel</Text></Pressable>
        <Text style={styles.navTitle}>New Event</Text>
        <Pressable accessibilityRole="button" onPress={() => setAdded(true)} hitSlop={10}><Text style={[styles.navButton, { color: apple.red, fontWeight: "600" }]}>Add</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
        <PretendTag style={{ alignSelf: "flex-start" }} />
        {added && <Text style={styles.note}>Pretend, nothing saved. On the real build this lands in your Calendar.</Text>}
        <View style={styles.group}>
          <Text style={styles.cellText} numberOfLines={1}>{event.title}</Text>
          <View style={styles.cellLine} />
          <Text style={[styles.cellText, !event.location && { color: apple.secondary }]} numberOfLines={1}>{event.location || "Location or Video Call"}</Text>
        </View>
        <View style={styles.group}>
          <View style={styles.cellRow}><Text style={styles.cellText}>All-day</Text><Switch value={event.allDay} disabled /></View>
          <View style={styles.cellLine} />
          <View style={styles.cellRow}><Text style={styles.cellText}>Starts</Text><Text style={styles.pill}>{when(event.startDate, zone, event.allDay)}</Text></View>
          <View style={styles.cellLine} />
          <View style={styles.cellRow}><Text style={styles.cellText}>Ends</Text><Text style={styles.pill}>{when(event.endDate, zone, event.allDay)}</Text></View>
          {zone ? <><View style={styles.cellLine} /><View style={styles.cellRow}><Text style={styles.cellText}>Time Zone</Text><Text style={styles.secondary}>{zone.split("/").pop()?.replace(/_/g, " ")}</Text></View></> : null}
        </View>
        <View style={styles.group}>
          <View style={styles.cellRow}><Text style={styles.cellText}>Calendar</Text><Text style={styles.secondary}>Home  ›</Text></View>
          <View style={styles.cellLine} />
          <View style={styles.cellRow}><Text style={styles.cellText}>Alert</Text><Text style={styles.secondary}>None  ›</Text></View>
        </View>
        <View style={[styles.group, { minHeight: 90 }]}>
          <Text style={[styles.cellText, !event.notes && { color: apple.secondary }]}>{event.notes || "Notes"}</Text>
        </View>
      </ScrollView>
    </AppleSheet>
  );
}

// ——— 3. Apple Maps place card

/** A drawn copy of Apple's place card: the real name/address, pretend photos, ratings and hours (layout only). */
export function PretendPlaceCard({ name, address, kind = "Point of Interest", onClose }: { name: string; address?: string | null; kind?: string; onClose: () => void }) {
  const buttons: [SFSymbol, string][] = [["car.fill", "Directions"], ["phone.fill", "Call"], ["safari", "Website"], ["ellipsis", "More"]];
  return (
    <AppleSheet onClose={onClose} background={apple.cell}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 16 }}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.cardTitle} numberOfLines={2}>{name}</Text>
            <Text style={styles.secondary} numberOfLines={1}>{kind} · {address?.split(",").slice(-2).join(",").trim() || "Nearby"}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.closeDot}><SymbolView name="xmark" size={13} tintColor={apple.secondary} weight="bold" /></Pressable>
        </View>
        <PretendTag style={{ alignSelf: "flex-start" }} />
        <View style={styles.actions}>
          {buttons.map(([icon, label], i) => (
            <View key={label} style={[styles.action, i === 0 && { backgroundColor: apple.blue }]}>
              <SymbolView name={icon} size={18} tintColor={i === 0 ? "#FFFFFF" : apple.blue} />
              <Text style={[styles.actionText, i === 0 && { color: "#FFFFFF" }]}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.facts}>
          <View style={styles.fact}><Text style={styles.factLabel}>HOURS</Text><Text style={[styles.factValue, { color: "#34C759" }]}>Open</Text></View>
          <View style={styles.factLine} />
          <View style={styles.fact}><Text style={styles.factLabel}>RATINGS</Text><Text style={styles.factValue}>★ 4.5</Text><Text style={styles.factSub}>on Yelp</Text></View>
          <View style={styles.factLine} />
          <View style={styles.fact}><Text style={styles.factLabel}>COST</Text><Text style={styles.factValue}>$$</Text></View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[0, 1, 2].map((i) => <View key={i} style={[styles.photo, { backgroundColor: ["#C9D6C2", "#D9CBB8", "#BFCBD6"][i] }]}><SymbolView name="photo" size={26} tintColor="rgba(0,0,0,0.25)" /></View>)}
        </ScrollView>
        <Text style={styles.sectionTitle}>Ratings & Reviews</Text>
        <View style={styles.groupLight}>
          <Text style={styles.cellText}>“Great spot after a round. Fast service.”</Text>
          <Text style={styles.secondary}>Yelp review · pretend</Text>
        </View>
        <Text style={styles.sectionTitle}>Details</Text>
        <View style={styles.groupLight}>
          <Text style={styles.factLabel}>Address</Text><Text style={styles.cellText}>{address || "Address"}</Text>
          <View style={styles.cellLine} />
          <Text style={styles.factLabel}>Phone</Text><Text style={[styles.cellText, { color: apple.blue }]}>(555) 010-0000</Text>
        </View>
        <Text style={styles.note}>Pretend photos, ratings, hours and phone. The real card shows Apple's real ones.</Text>
      </ScrollView>
    </AppleSheet>
  );
}

const styles = StyleSheet.create({
  tag: { backgroundColor: "#FF9500", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  dim: { backgroundColor: "rgba(0,0,0,0.45)" },
  lifted: { position: "absolute", transform: [{ scale: 1.03 }], shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, borderRadius: 12, overflow: "visible" },
  menu: { position: "absolute", width: 250, borderRadius: 13, backgroundColor: apple.menu, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
  menuRow: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  menuLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: apple.separator },
  menuText: { fontSize: 17, color: apple.label },
  sheetOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { borderTopLeftRadius: 12, borderTopRightRadius: 12, overflow: "hidden" },
  grabber: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "rgba(60,60,67,0.3)", marginTop: 6, marginBottom: 4 },
  navBar: { height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  navButton: { fontSize: 17 },
  navTitle: { fontSize: 17, fontWeight: "600", color: apple.label },
  group: { backgroundColor: apple.cell, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11, gap: 11 },
  groupLight: { backgroundColor: apple.grouped, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11, gap: 4 },
  cellRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  cellLine: { height: StyleSheet.hairlineWidth, backgroundColor: apple.separator, marginRight: -16 },
  cellText: { fontSize: 17, color: apple.label },
  secondary: { fontSize: 15, color: apple.secondary },
  pill: { fontSize: 15, color: apple.label, backgroundColor: apple.fill, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, overflow: "hidden" },
  note: { fontSize: 13, color: apple.secondary },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: 8 },
  cardTitle: { fontSize: 28, fontWeight: "700", color: apple.label },
  closeDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: apple.fill, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 8 },
  action: { flex: 1, height: 56, borderRadius: 10, backgroundColor: apple.fill, alignItems: "center", justifyContent: "center", gap: 3 },
  actionText: { fontSize: 12, fontWeight: "600", color: apple.blue },
  facts: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: apple.separator, paddingVertical: 10 },
  fact: { flex: 1, gap: 2 },
  factLine: { width: StyleSheet.hairlineWidth, backgroundColor: apple.separator, marginHorizontal: 10 },
  factLabel: { fontSize: 12, fontWeight: "600", color: apple.secondary },
  factValue: { fontSize: 17, fontWeight: "600", color: apple.label },
  factSub: { fontSize: 12, color: apple.secondary },
  photo: { width: 150, height: 110, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 22, fontWeight: "700", color: apple.label, marginTop: 4 },
});
