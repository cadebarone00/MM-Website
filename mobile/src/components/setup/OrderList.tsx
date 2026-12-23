import { useContext, useMemo, useRef, useState } from "react";
import { SheetDragContext } from "~/components/dragToClose.ts";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { Animated, PanResponder, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { movedOrder, shuffledOrder } from "@/lib/platform/roundBoard";
import { colors, fonts, radius } from "~/lib/theme.ts";

const ROW = 48;
const GAP = 6;
const STEP = ROW + GAP;

type Person = { key: string; name: string };

/**
 * Round setup → Order (owner 2026-12-01): a drop-down with Randomize, and the name cards in playing order. Press and
 * hold a card, then drag it up or down to its spot. `onDragging` lets the page stop scrolling while a card moves.
 */
export function OrderList({ people, onOrder, onDragging, startOpen = false }: { people: Person[]; onOrder: (keys: string[]) => void; onDragging?: (on: boolean) => void; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const dy = useRef(new Animated.Value(0)).current;
  const sheet = useContext(SheetDragContext);
  const live = useRef({ from: null as number | null, to: null as number | null, people, onOrder, onDragging, sheet });
  live.current.sheet = sheet;
  live.current.people = people;
  live.current.onOrder = onOrder;
  live.current.onDragging = onDragging;

  const finish = () => {
    const { from: f, to: t } = live.current;
    if (f !== null && t !== null && f !== t) onOrder(movedOrder(live.current.people.map((p) => p.key), f, t));
    live.current.from = null; live.current.to = null;
    setFrom(null); setTo(null);
    dy.setValue(0);
    live.current.onDragging?.(false);
    live.current.sheet?.hold?.(false);
  };

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: () => live.current.from !== null,
    onMoveShouldSetPanResponderCapture: () => live.current.from !== null,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      const f = live.current.from;
      if (f === null) return;
      const n = live.current.people.length;
      const lo = -f * STEP, hi = (n - 1 - f) * STEP;
      const moved = Math.max(lo, Math.min(hi, g.dy));
      dy.setValue(moved);
      const target = Math.max(0, Math.min(n - 1, f + Math.round(moved / STEP)));
      if (target !== live.current.to) { live.current.to = target; setTo(target); Haptics.selectionAsync().catch(() => {}); }
    },
    onPanResponderRelease: finish,
    onPanResponderTerminate: finish,
  // finish only reads refs
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [dy]);

  const pick = (i: number) => {
    live.current.from = i; live.current.to = i;
    setFrom(i); setTo(i);
    live.current.onDragging?.(true);
    sheet?.hold?.(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  /** Where a card sits while another is being dragged: the cards between slide over by one place. */
  const shift = (i: number) => {
    if (from === null || to === null || i === from) return 0;
    if (from < to && i > from && i <= to) return -STEP;
    if (from > to && i < from && i >= to) return STEP;
    return 0;
  };

  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.head}>
        <Text style={styles.headText}>Order</Text>
        <Text style={styles.headNote} numberOfLines={1}>{people.map((p) => p.name).join(", ")}</Text>
        <SymbolView name={open ? "chevron.up" : "chevron.down"} size={13} tintColor={colors.wizardMuted} />
      </Pressable>
      {open && (
        <View style={styles.body}>
          <Pressable accessibilityRole="button" onPress={() => { Haptics.selectionAsync().catch(() => {}); onOrder(shuffledOrder(people.map((p) => p.key))); }} style={styles.random}>
            <SymbolView name="shuffle" size={14} tintColor={colors.cream} />
            <Text style={styles.randomText}>Randomize</Text>
          </Pressable>
          <View {...pan.panHandlers} style={{ height: people.length * STEP - GAP }}>
            {people.map((p, i) => {
              const dragging = i === from;
              const translateY = dragging ? dy : shift(i);
              return (
                <Animated.View key={p.key} style={[styles.card, { top: i * STEP, transform: [{ translateY }] }, dragging && styles.cardLifted]}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${i + 1}. ${p.name}. Hold to move`} delayLongPress={180} onLongPress={() => pick(i)} style={styles.cardInner}>
                    <Text style={styles.number}>{i + 1}</Text>
                    <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                    <SymbolView name="line.3.horizontal" size={15} tintColor={colors.wizardMuted} />
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill, overflow: "hidden" },
  head: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14 },
  headText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  headNote: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted, textAlign: "right" },
  body: { gap: 10, paddingHorizontal: 10, paddingBottom: 10 },
  random: { alignSelf: "flex-start", minHeight: 36, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.wizardLine },
  randomText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  card: { position: "absolute", left: 0, right: 0, height: ROW, borderRadius: 10, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.raised },
  cardLifted: { zIndex: 2, borderColor: colors.gold, shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  cardInner: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12 },
  number: { width: 18, fontFamily: fonts.bold, fontSize: 15, color: colors.gold, textAlign: "center" },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
});
