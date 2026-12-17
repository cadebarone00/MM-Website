import { useMemo, useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { roundDay } from "@/lib/platform/golfTab";
import { setGroups, savedBoxes } from "@/lib/platform/matchSelectionBoxes";
import { SlideUp } from "~/components/SlideUp.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

export type GroupRound = { key: string; number: number; course: string; date?: string; box?: string | null; locked: boolean };

/**
 * Trip Home → Match Selection gear (owner 2026-12-16, organizer only): which rounds are picked together. Every round
 * starts as its own selection. Press and hold a round card, drag it onto another card to pick those rounds together,
 * or onto New Selection to split it off. All at Once / Reset. Picked, played or started rounds stay put (greyed).
 * Saves when the sheet closes (setup.matchSelectionBoxes, one box = one selection).
 */
export function MatchGroupsSheet({ tripId, rounds, onClose }: { tripId: string; rounds: GroupRound[]; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const setup = useTripSetup(tripId, {});
  const ordered = useMemo(() => [...rounds].sort((a, b) => a.number - b.number), [rounds]);
  const open = ordered.filter((r) => !r.locked);
  // Groups of open round keys, in round order; a round with no box is on its own.
  const [groups, setGroupsState] = useState<string[][]>(() => {
    const byBox = new Map<string, string[]>();
    for (const r of open) { const id = r.box ?? `own:${r.key}`; byBox.set(id, [...(byBox.get(id) ?? []), r.key]); }
    return [...byBox.values()];
  });
  const [changed, setChanged] = useState(false);
  const update = (next: string[][]) => { setGroupsState(next.filter((g) => g.length)); setChanged(true); };
  const round = (key: string) => ordered.find((r) => r.key === key)!;

  // Drag: where each card and the New Selection zone sit (from layout), the card being moved, and how far.
  const spots = useRef(new Map<string, { y: number; h: number }>()).current;
  // Each group box's top inside the list (a card's spot is measured inside its box).
  const groupTop = useRef(new Map<string, number>());
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const dy = useRef(new Animated.Value(0)).current;
  const live = useRef({ dragging: null as string | null, over: null as string | null, groups });
  live.current.groups = groups;
  const targetAt = (key: string, moved: number): string | null => {
    // Card spots are inside their group box: add the box's top. The New Selection zone is measured from the list.
    const top = (id: string) => (spots.get(id)?.y ?? 0) + (id === "new" ? 0 : groupTop.current.get(id) ?? 0);
    const from = spots.get(key);
    if (!from) return null;
    const centre = top(key) + from.h / 2 + moved;
    for (const [id, s] of spots) if (id !== key && centre >= top(id) && centre <= top(id) + s.h) return id;
    return null;
  };
  const drop = () => {
    const { dragging: key, over: target, groups: now } = live.current;
    if (key && target) {
      const without = now.map((g) => g.filter((k) => k !== key));
      const next = target === "new" ? [...without, [key]] : without.map((g) => (g.includes(target) ? [...g, key].sort((a, b) => round(a).number - round(b).number) : g));
      update(next);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    live.current.dragging = null; live.current.over = null;
    setDragging(null); setOver(null); dy.setValue(0);
  };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: () => live.current.dragging !== null,
    onMoveShouldSetPanResponderCapture: () => live.current.dragging !== null,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      if (!live.current.dragging) return;
      dy.setValue(g.dy);
      const target = targetAt(live.current.dragging, g.dy);
      if (target !== live.current.over) { live.current.over = target; setOver(target); if (target) void Haptics.selectionAsync().catch(() => undefined); }
    },
    onPanResponderRelease: drop,
    onPanResponderTerminate: drop,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps -- reads the latest through `live`

  const close = () => {
    if (changed) void setup.saveWith((latest) => ({ matchSelectionBoxes: setGroups(savedBoxes(latest) ?? [], groups, { method: "Match Draft", draftType: "Response", date: "", time: "" }) }));
    onClose();
  };

  const card = (key: string, locked = false) => {
    const r = round(key);
    const moving = dragging === key;
    return <Animated.View key={key} onLayout={(e) => { if (!locked) spots.set(key, { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }); }}
      style={[styles.card, locked && styles.locked, over === key && styles.cardOver, moving && { transform: [{ translateY: dy }], zIndex: 2, opacity: 0.92 }]}>
      <Pressable disabled={locked} delayLongPress={250} accessibilityRole="button" accessibilityHint={locked ? undefined : "Hold and drag onto another round"}
        onLongPress={() => { live.current.dragging = key; setDragging(key); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined); }}>
        <Text style={styles.cardTitle}>Round {r.number}</Text>
        <Text style={styles.cardLine} numberOfLines={1}>{courseDisplayName(r.course) || "Course TBD"}</Text>
        {r.date ? <Text style={styles.cardLine}>{roundDay(r.date)}</Text> : null}
      </Pressable>
    </Animated.View>;
  };
  return <SlideUp onClose={close}>
    <View style={styles.head}>
      <Text style={styles.title} accessibilityRole="header">Group rounds</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => update([open.map((r) => r.key)])} style={styles.action}><Text style={styles.actionText}>All at Once</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => update(open.map((r) => [r.key]))} style={styles.action}><Text style={styles.actionText}>Reset</Text></Pressable>
      </View>
    </View>
    <ScrollView scrollEnabled={!dragging}>
      <View style={styles.list} {...pan.panHandlers}>
      {groups.map((group, i) => <View key={group.join()} onLayout={(e) => { for (const k of group) groupTop.current.set(k, e.nativeEvent.layout.y); }} style={[styles.group, group.length > 1 && styles.groupJoined]}>
        <Text style={styles.groupLabel}>Selection {i + 1}</Text>
        {group.map((key) => card(key))}
      </View>)}
      <View onLayout={(e) => spots.set("new", { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })} style={[styles.newZone, over === "new" && styles.cardOver]}>
        <Text style={styles.newText}>New Selection</Text>
      </View>
      {ordered.some((r) => r.locked) && <View style={styles.group}>
        {ordered.filter((r) => r.locked).map((r) => card(r.key, true))}
      </View>}
      </View>
    </ScrollView>
  </SlideUp>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  actions: { flexDirection: "row", gap: 8 },
  action: { minHeight: 34, paddingHorizontal: 12, borderRadius: 17, justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)" },
  actionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  list: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  group: { gap: 8, padding: 8, borderRadius: radius.card, borderWidth: 1, borderColor: "transparent" },
  groupJoined: { borderColor: colors.goldBright, backgroundColor: "rgba(227,194,127,0.08)" },
  groupLabel: { marginLeft: 4, fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  card: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 2, borderColor: "transparent" },
  cardOver: { borderColor: colors.goldBright },
  locked: { opacity: 0.4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  cardLine: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, marginTop: 2 },
  newZone: { minHeight: 56, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(251,248,241,0.3)", alignItems: "center", justifyContent: "center" },
  newText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
