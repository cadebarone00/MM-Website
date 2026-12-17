import { useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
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
 * starts as its own selection. Redone 2026-12-17 (the drag was hard to use): the open rounds are listed in order and the
 * link between two rounds joins or splits them, so a selection is always back-to-back rounds (the day before, after
 * each round, two at a time). All at Once / Reset. Picked, played or started rounds stay put (greyed).
 * Saves when the sheet closes (setup.matchSelectionBoxes, one box = one selection).
 */
export function MatchGroupsSheet({ tripId, rounds, onClose }: { tripId: string; rounds: GroupRound[]; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const setup = useTripSetup(tripId, {});
  const ordered = useMemo(() => [...rounds].sort((a, b) => a.number - b.number), [rounds]);
  const open = ordered.filter((r) => !r.locked);
  // joined[i]: open round i and the one after it are picked together (same saved box).
  const [joined, setJoined] = useState<boolean[]>(() => open.slice(1).map((r, i) => !!r.box && r.box === open[i].box));
  const [changed, setChanged] = useState(false);
  const groups: string[][] = [];
  open.forEach((r, i) => { if (i > 0 && joined[i - 1]) groups[groups.length - 1].push(r.key); else groups.push([r.key]); });
  const set = (next: boolean[]) => { setJoined(next); setChanged(true); void Haptics.selectionAsync().catch(() => undefined); };

  const close = () => {
    if (changed) void setup.saveWith((latest) => ({ matchSelectionBoxes: setGroups(savedBoxes(latest) ?? [], groups, { method: "Match Draft", draftType: "Response", date: "", time: "" }) }));
    onClose();
  };

  const card = (r: GroupRound) => <View key={r.key} style={[styles.card, r.locked && styles.locked]}>
    <Text style={styles.cardTitle}>Round {r.number}</Text>
    <Text style={styles.cardLine} numberOfLines={1}>{[courseDisplayName(r.course) || "Course TBD", r.date ? roundDay(r.date) : ""].filter(Boolean).join(" · ")}</Text>
  </View>;
  // The link under a round: Join (pick with the next round) or Split.
  const link = (i: number) => <Pressable key={`link:${i}`} accessibilityRole="button" accessibilityLabel={joined[i] ? `Split round ${open[i].number} and round ${open[i + 1].number}` : `Pick round ${open[i].number} and round ${open[i + 1].number} together`}
    onPress={() => set(joined.map((v, k) => (k === i ? !v : v)))} hitSlop={6} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
    <SymbolView name={joined[i] ? "link" : "plus"} size={14} tintColor={colors.goldBright} />
    <Text style={styles.linkText}>{joined[i] ? "Split" : "Join"}</Text>
  </Pressable>;

  let at = 0;
  return <SlideUp onClose={close}>
    <View style={styles.head}>
      <Text style={styles.title} accessibilityRole="header">Group Rounds</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => set(joined.map(() => true))} hitSlop={6}><Text style={styles.actionText}>All at Once</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => set(joined.map(() => false))} hitSlop={6}><Text style={styles.actionText}>Reset</Text></Pressable>
      </View>
    </View>
    <ScrollView>
      <View style={styles.list}>
        {groups.map((group, g) => {
          const first = at;
          at += group.length;
          return <View key={group.join()} style={{ gap: 6 }}>
            <View style={[styles.group, group.length > 1 && styles.groupJoined]}>
              <Text style={styles.groupLabel}>Selection {g + 1}</Text>
              {group.map((key, k) => [card(open[first + k]), first + k < at - 1 ? link(first + k) : null])}
            </View>
            {at < open.length && link(at - 1)}
          </View>;
        })}
        {!open.length && <Text style={styles.cardLine}>Every round's matches are set.</Text>}
        {ordered.some((r) => r.locked) && <View style={styles.group}>{ordered.filter((r) => r.locked).map(card)}</View>}
      </View>
    </ScrollView>
  </SlideUp>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  actions: { flexDirection: "row", gap: 18 },
  actionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  list: { paddingHorizontal: gutter, paddingBottom: 40, gap: 6 },
  group: { gap: 8, padding: 10, borderRadius: radius.card, borderWidth: 1, borderColor: "rgba(251,248,241,0.14)" },
  groupJoined: { borderColor: colors.goldBright, backgroundColor: "rgba(227,194,127,0.08)" },
  groupLabel: { marginLeft: 4, fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  card: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)" },
  locked: { opacity: 0.4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  cardLine: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, marginTop: 2 },
  link: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12 },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
