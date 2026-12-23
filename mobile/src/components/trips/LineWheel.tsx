import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { Text } from "~/components/Text.tsx";
import { fonts } from "~/lib/theme.ts";

// One number's width on the line wheel: room for the longest label ("+12.5") plus clear space either side (owner 2026-12-03).
const slotFor = (labels: string[]) => Math.max(76, Math.max(...labels.map((l) => l.length)) * 15 + 36);

/**
 * The Over / Under line wheel (owner 2026-12-02, like Kalshi): swipe sideways, it snaps to a line. No lines or boxes:
 * the middle number white, the ones beside it faint grey. Tap a side number to move to it.
 * Smooth (owner 2026-12-03): while it moves only the wheel redraws (the white number follows the middle); the card's odds
 * update once it stops on a line, and it always settles exactly centred.
 */
export function LineWheel({ label, labels, index, onChange }: { label: string; labels: string[]; index: number; onChange: (i: number) => void }) {
  const [width, setWidth] = useState(0);
  const SLOT = slotFor(labels);
  const ref = useRef<ScrollViewInstance>(null);
  const [middle, setMiddle] = useState(index); // the number in the middle right now
  const middleRef = useRef(index);
  const reported = useRef(index); // the last line told to the card
  const lastX = useRef(index * slotFor(labels)), backup = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (backup.current) clearTimeout(backup.current); }, []);
  const clamp = (i: number) => Math.max(0, Math.min(labels.length - 1, i));
  // A tap on a side number (or VoiceOver): glide there and pick it straight away.
  const go = (to: number) => {
    const i = clamp(to);
    ref.current?.scrollTo({ x: i * SLOT, animated: true });
    middleRef.current = i; setMiddle(i);
    if (i !== reported.current) { reported.current = i; onChange(i); }
  };
  // The card moved the line itself (a refresh): put the wheel there. Never fights a swipe in progress.
  useEffect(() => {
    if (index === reported.current) return;
    reported.current = index; middleRef.current = index; setMiddle(index);
    ref.current?.scrollTo({ x: index * SLOT, animated: false });
  }, [index, SLOT]);
  const settle = (x: number) => {
    const i = clamp(Math.round(x / SLOT));
    if (Math.abs(x - i * SLOT) > 0.5) ref.current?.scrollTo({ x: i * SLOT, animated: true }); // land dead centre
    if (i !== middleRef.current) { middleRef.current = i; setMiddle(i); }
    if (i !== reported.current) { reported.current = i; onChange(i); }
  };
  return <View style={styles.lineWheel} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel={`${label} ${labels[middle]}`}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
    onAccessibilityAction={(e) => go(middle + (e.nativeEvent.actionName === "increment" ? 1 : -1))}>
    {width > 0 && <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false}
      snapToOffsets={labels.map((_, i) => i * SLOT)} snapToStart snapToEnd decelerationRate="fast"
      contentOffset={{ x: index * SLOT, y: 0 }} contentContainerStyle={{ paddingHorizontal: (width - SLOT) / 2 }} scrollEventThrottle={16}
      onScroll={(e) => { lastX.current = e.nativeEvent.contentOffset.x; const i = clamp(Math.round(e.nativeEvent.contentOffset.x / SLOT)); if (i !== middleRef.current) { middleRef.current = i; setMiddle(i); } }}
      // A hard, fast flick sometimes ends without "momentum ended" (owner 2026-12-08: "they freeze up"): settle on what it
      // shows a moment later anyway.
      onScrollEndDrag={(e) => {
        lastX.current = e.nativeEvent.contentOffset.x;
        if (!e.nativeEvent.velocity?.x) { settle(lastX.current); return; }
        if (backup.current) clearTimeout(backup.current);
        backup.current = setTimeout(() => settle(lastX.current), 700);
      }}
      onMomentumScrollBegin={() => { if (backup.current) { clearTimeout(backup.current); backup.current = null; } }}
      onMomentumScrollEnd={(e) => { if (backup.current) { clearTimeout(backup.current); backup.current = null; } settle(e.nativeEvent.contentOffset.x); }}>
      {labels.map((text, i) => {
        const away = Math.abs(i - middle);
        return <View key={i} style={[styles.lineSlot, { width: SLOT }]}>
          <Text numberOfLines={1} onPress={away ? () => go(i) : undefined} style={[styles.lineNumber, away === 0 ? styles.lineNumberOn : { color: away === 1 ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)" }]}>{text}</Text>
        </View>;
      })}
    </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  lineWheel: { height: 44, justifyContent: "center" },
  lineSlot: { alignItems: "center", justifyContent: "center" },
  lineNumber: { fontFamily: fonts.semibold, fontSize: 17, textAlign: "center" },
  lineNumberOn: { fontFamily: fonts.bold, fontSize: 22, color: "#fff" },
});
