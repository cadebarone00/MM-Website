import { useContext, useMemo, useRef, useState, type ComponentRef } from "react";
import * as Haptics from "expo-haptics";
import { Alert, Animated, PanResponder, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SheetDragContext } from "~/components/dragToClose.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { roundDay } from "@/lib/platform/golfTab";
import { setGroups, savedBoxes } from "@/lib/platform/matchSelectionBoxes";
import { SlideUp } from "~/components/SlideUp.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

export type GroupRound = { key: string; number: number; course: string; date?: string; box?: string | null; locked: boolean; format?: string };

/**
 * Trip Home → Match Selection gear (owner 2026-12-16, organizer only): which rounds are picked together. Every round
 * starts as its own selection. Owner 2026-12-17: press and hold a round card and it lifts as a solid card that follows
 * your finger; a drop box opens under every selection (and a New Selection box at the end). Let go over one to move the
 * round there. All at Once / Reset. Picked, played or started rounds stay put (greyed).
 * Saves when the sheet closes (setup.matchSelectionBoxes, one box = one selection).
 */
type Rect = { x: number; y: number; w: number; h: number };
export function MatchGroupsSheet({ tripId, rounds, onClose }: { tripId: string; rounds: GroupRound[]; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const setup = useTripSetup(tripId, {});
  const sheet = useContext(SheetDragContext);
  const ordered = useMemo(() => [...rounds].sort((a, b) => a.number - b.number), [rounds]);
  const open = ordered.filter((r) => !r.locked);
  const round = (key: string) => ordered.find((r) => r.key === key)!;
  const [groups, setGroupsState] = useState<string[][]>(() => {
    const byBox = new Map<string, string[]>();
    for (const r of open) { const id = r.box ?? `own:${r.key}`; byBox.set(id, [...(byBox.get(id) ?? []), r.key]); }
    return [...byBox.values()];
  });
  const [changed, setChanged] = useState(false);
  const [shown, setShown] = useState(0);
  // Selections are numbered by their first round, so Selection 1 is always picked first.
  const update = (next: string[][]) => {
    const first = (g: string[]) => Math.min(...g.map((k) => round(k).number));
    setGroupsState(next.filter((g) => g.length).sort((a, b) => first(a) - first(b)));
    setChanged(true);
  };

  // The drag. Everything is in screen (window) points: the finger, the drop boxes, and the area the lifted card is drawn in.
  const area = useRef<ComponentRef<typeof View>>(null);
  const areaAt = useRef({ x: 0, y: 0 });
  const cards = useRef(new Map<string, ComponentRef<typeof View> | null>());
  const buckets = useRef(new Map<string, ComponentRef<typeof View> | null>());
  const bucketAt = useRef(new Map<string, Rect>());
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [lifted, setLifted] = useState<{ w: number; h: number } | null>(null);
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const live = useRef({ dragging: null as string | null, over: null as string | null, grab: { x: 0, y: 0 }, groups });
  live.current.groups = groups;
  const measureBucket = (id: string) => buckets.current.get(id)?.measureInWindow((x, y, w, h) => bucketAt.current.set(id, { x, y, w, h }));
  // Boxes drawn right now (a redraw must never forget a box's place: owner 2026-12-17, drops weren't landing).
  const shownBuckets = useRef(new Set<string>());
  const bucketUnder = (x: number, y: number): string | null => {
    for (const [id, r] of bucketAt.current) if (shownBuckets.current.has(id) && x >= r.x && x <= r.x + r.w && y >= r.y - 6 && y <= r.y + r.h + 6) return id;
    return null;
  };
  const end = () => {
    live.current.dragging = null; live.current.over = null;
    setDragging(null); setOver(null); setLifted(null);
    sheet?.report(-7, false); // the sheet may be pulled down again
  };
  const drop = () => {
    const { dragging: key, over: target, groups: now } = live.current;
    if (key && target) {
      const without = now.map((g) => g.filter((k) => k !== key));
      const into = target === "new" ? null : Number(target);
      const next = into === null ? [...without, [key]] : without.map((g, i) => (i === into ? [...g, key].sort((a, b) => round(a).number - round(b).number) : g));
      update(next);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    end();
  };
  const start = (key: string, fingerX: number, fingerY: number) => {
    const card = cards.current.get(key);
    if (!card) return;
    sheet?.report(-7, true); // stop the sheet's pull-down from taking the drag
    live.current.dragging = key;
    bucketAt.current.clear();
    area.current?.measureInWindow((ax, ay) => {
      areaAt.current = { x: ax, y: ay };
      card.measureInWindow((x, y, w, h) => {
        if (live.current.dragging !== key) return; // let go before it was measured
        live.current.grab = { x: fingerX - x, y: fingerY - y };
        pos.setValue({ x: x - ax, y: y - ay });
        setLifted({ w, h }); setDragging(key);
        // The drop boxes appear now: measure them again once they've settled on screen.
        setTimeout(() => { for (const id of buckets.current.keys()) measureBucket(id); }, 60);
        setTimeout(() => { for (const id of buckets.current.keys()) measureBucket(id); }, 250);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
      });
    });
  };
  // Each card owns its whole touch (owner 2026-12-17: handing the touch from the card to the list kept failing). Hold
  // 250 ms without moving and it lifts; move first and the list scrolls instead. Lifted, it follows the finger until
  // let go. `act` holds the latest functions, so the responders (made once per card) never go stale.
  const act = useRef({ start, drop, end });
  act.current = { start, drop, end };
  const finger = useRef({ x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const responders = useRef(new Map<string, ReturnType<typeof PanResponder.create>>()).current;
  const responderFor = (key: string) => {
    let r = responders.get(key);
    if (!r) {
      r = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          finger.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          stopTimer();
          timer.current = setTimeout(() => { timer.current = null; act.current.start(key, finger.current.x, finger.current.y); }, 250);
        },
        onPanResponderMove: (_, g) => {
          finger.current = { x: g.moveX, y: g.moveY };
          if (live.current.dragging !== key) { if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) stopTimer(); return; }
          pos.setValue({ x: g.moveX - live.current.grab.x - areaAt.current.x, y: g.moveY - live.current.grab.y - areaAt.current.y });
          if (bucketAt.current.size < shownBuckets.current.size) for (const id of shownBuckets.current) measureBucket(id); // not measured yet
          const target = bucketUnder(g.moveX, g.moveY);
          if (target !== live.current.over) { live.current.over = target; setOver(target); if (target) void Haptics.selectionAsync().catch(() => undefined); }
        },
        // Before it lifts, the list (or the sheet) may take the touch to scroll; once lifted, the card keeps it.
        onPanResponderTerminationRequest: () => live.current.dragging !== key,
        onPanResponderRelease: (_, g) => {
          stopTimer();
          if (live.current.dragging !== key) return;
          live.current.over = bucketUnder(g.moveX, g.moveY) ?? live.current.over;
          act.current.drop();
        },
        onPanResponderTerminate: () => { stopTimer(); if (live.current.dragging === key) act.current.end(); },
      });
      responders.set(key, r);
    }
    return r;
  };

  const save = () => {
    if (changed) void setup.saveWith((latest) => ({ matchSelectionBoxes: setGroups(savedBoxes(latest) ?? [], groups, { method: "Match Draft", draftType: "Response", date: "", time: "" }) }));
    onClose();
  };
  // Owner 2026-12-17: any round can go in any selection, but picking out of order gets a warning on the way out
  // (e.g. Rounds 1 + 3 together, Round 2 later: Round 3's matches are set before Round 2's).
  const inOrder = groups.flatMap((g) => g.map((k) => round(k).number)).every((n, i, all) => i === 0 || n > all[i - 1]);
  const close = () => {
    if (!changed || inOrder) { save(); return; }
    Alert.alert("Selection is not in order", "Some rounds will be picked before earlier rounds.", [
      // The sheet already slid away: show it again (a fresh SlideUp), with the groups as they were.
      { text: "Go Back", style: "cancel", onPress: () => setShown((n) => n + 1) },
      { text: "Save Anyway", style: "destructive", onPress: save },
    ]);
  };

  const face = (r: GroupRound) => <>
    {/* Owner 2026-12-17: the round's format on the right, level with the round number. */}
    <View style={styles.cardTop}><Text style={styles.cardTitle}>Round {r.number}</Text>{!!r.format && <Text style={styles.cardFormat} numberOfLines={1}>{r.format}</Text>}</View>
    <Text style={styles.cardLine} numberOfLines={1}>{[r.date ? roundDay(r.date) : "", courseDisplayName(r.course) || "Course TBD"].filter(Boolean).join(" @ ")}</Text>
  </>;
  const card = (r: GroupRound) => r.locked
    ? <View key={r.key} style={[styles.card, styles.locked]}>{face(r)}</View>
    : <View key={r.key} ref={(v) => { cards.current.set(r.key, v); }} accessible accessibilityHint="Hold, then drag into a selection" {...responderFor(r.key).panHandlers}
      style={[styles.card, dragging === r.key && styles.hidden]}>{face(r)}</View>;
  shownBuckets.current = new Set();
  /** Makes a box a drop spot: its spot on screen is measured so a let-go over it lands there. */
  const target = (id: string) => { shownBuckets.current.add(id); return { ref: (v: ComponentRef<typeof View> | null) => { if (v) buckets.current.set(id, v); }, onLayout: () => measureBucket(id) }; };

  return <SlideUp key={shown} onClose={close}>
    <View style={styles.head}>
      <Text style={styles.title} accessibilityRole="header">Group Rounds</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => update([open.map((r) => r.key)])} hitSlop={6}><Text style={styles.actionText}>All at Once</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => update(open.map((r) => [r.key]))} hitSlop={6}><Text style={styles.actionText}>Reset</Text></Pressable>
      </View>
    </View>
    <View ref={area} style={{ flex: 1 }}>
      {/* Owner 2026-12-17: the old drop boxes were confusing, so each selection box is now the drop spot itself. */}
      <Text style={styles.hint}>{dragging ? "Drop it into a selection" : "Hold a round, then drag it to a selection"}</Text>
      <ScrollView scrollEnabled={!dragging}>
        <View style={styles.list}>
          {/* At the top so it's always in reach: the list can't scroll while a card is held (owner 2026-12-17: taking a
              round back out of a selection didn't work when this box was below the screen). */}
          {dragging && <View key="bucket:new" {...target("new")} style={[styles.bucket, over === "new" && styles.bucketOver]}>
            <Text style={[styles.bucketText, over === "new" && styles.bucketTextOver]}>+ New Selection</Text>
          </View>}
          {groups.map((group, i) => {
            const id = String(i);
            const drop = !!dragging && !group.includes(dragging); // its own selection isn't a drop spot
            const isOver = drop && over === id;
            return <View key={group.join()} {...(drop ? target(id) : {})}
              style={[styles.group, group.length > 1 && styles.groupJoined, drop && styles.dropZone, isOver && styles.bucketOver]}>
              <View style={styles.groupHead}>
                <Text style={styles.groupLabel}>Selection {i + 1}</Text>
                {drop && <Text style={[styles.dropText, isOver && styles.bucketTextOver]}>{isOver ? "Let Go" : "Drop Here"}</Text>}
              </View>
              {group.map((key) => card(round(key)))}
            </View>;
          })}
          {!open.length && <Text style={styles.cardLine}>Every round's matches are set.</Text>}
          {ordered.some((r) => r.locked) && <View style={styles.group}><Text style={styles.groupLabel}>Played / Set</Text>{ordered.filter((r) => r.locked).map(card)}</View>}
        </View>
      </ScrollView>
      {dragging && lifted && <Animated.View pointerEvents="none" style={[styles.card, styles.liftedCard, { width: lifted.w, height: lifted.h, transform: pos.getTranslateTransform() }]}>
        {face(round(dragging))}
      </Animated.View>}
    </View>
  </SlideUp>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  actions: { flexDirection: "row", gap: 18 },
  actionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  list: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  hint: { paddingHorizontal: gutter, paddingBottom: 10, fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  groupHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dropZone: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.goldBright },
  dropText: { marginRight: 4, fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  group: { gap: 8, padding: 10, borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.14) },
  groupJoined: { borderColor: colors.goldBright, backgroundColor: "rgba(227,194,127,0.08)" },
  groupLabel: { marginLeft: 4, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  card: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.raised, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.16) },
  liftedCard: { position: "absolute", left: 0, top: 0, zIndex: 10, borderColor: colors.goldBright, shadowColor: colors.black, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  hidden: { opacity: 0 },
  locked: { opacity: 0.4 },
  cardTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  cardFormat: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright, textAlign: "right" },
  cardLine: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, marginTop: 2 },
  bucket: { minHeight: 52, borderRadius: radius.control, borderWidth: 1.5, borderStyle: "dashed", borderColor: withAlpha(colors.cream, 0.35), alignItems: "center", justifyContent: "center" },
  bucketOver: { borderStyle: "solid", borderColor: colors.goldBright, backgroundColor: "rgba(227,194,127,0.14)" },
  bucketText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
  bucketTextOver: { color: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
