import { useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { ToastHost } from "~/components/Toast.tsx";
import { Scorecard } from "~/components/trips/TripPlayerCard.tsx";
import { ShotMapSheet } from "~/components/gps/ShotMapSheet.tsx";
import { useShotMaps } from "~/lib/useShotMaps.ts";
import { shotHoles, type ShotSource } from "~/lib/shotMap.ts";
import type { TrackedStats } from "@/lib/platform/personalRound";
import type { LiveRoundHole } from "@/lib/platform/liveRounds";
import { toParText } from "@/lib/platform/roundScoring";
import { rowStatusLine, type RowStatus } from "@/lib/platform/holeStatus";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type Person = { key: string; name: string; strokes: (number | null)[] };

/**
 * Round Summary (owner 2026-12-29): the entire page after Finish Round (it was a pop-up for an hour). ONE card (owner
 * 2026-12-30): my scorecard as the round sheet draws it, with the score row of anyone I am scoring for right under my own
 * row, then my stats rows when the round tracks them. With `rows` (attesting, or a round that saves hole by hole) every
 * score box is green (saved and the other phone agrees), red (the two phones differ) or grey (not finished), and a line
 * per row under the card says where it stands. Submit Round is greyed out until every score and every stat the round asks
 * for is in and every row is green. Keep Editing (or the back arrow) goes back to the holes; Submit Round is the real submit.
 */
export function RoundSummaryPage({ visible, people, meKey, par, range, tracked, myStats, rows, notice, missing = null, onKeepEditing, onSubmit, submitting, canSubmit, shotSource = null }: {
  /** My round's GPS shots, when it is scored that way: its holes open in 3D. */ shotSource?: ShotSource | null;
  visible: boolean; people: Person[]; meKey: string; par: number[]; range: [number, number]; tracked: TrackedStats; myStats: MyStats;
  /** Each row's hole statuses, by person key. Missing = no colours and no status lines. */
  rows?: Record<string, RowStatus>;
  /** Under the cards: what stands in the way of submitting, a trip's status and corrections. */
  notice?: ReactNode;
  /** Above Keep Editing: the holes not completed that I am on or went past, "Hole 4, 7". */
  missing?: string | null;
  onKeepEditing: () => void;
  /** Missing = the card is locked (already in): only Keep Editing shows. */
  onSubmit?: () => void; submitting: boolean; canSubmit: boolean;
}) {
  const palette = useTripColors();
  const insets = useSafeAreaInsets();
  const inRange = (h: number) => h >= range[0] && h < range[1];
  // Only the holes being played: the scorecard leaves out a nine with no pars (a 9-hole round).
  const shownPar = Array.from({ length: 18 }, (_, h) => (inRange(h) ? par[h] ?? null : null));
  const holesOf = (person: Person) => Array.from({ length: 18 }, (_, h) => (inRange(h) ? person.strokes[h] ?? null : null));
  const anyStat = tracked.putts || tracked.fairways || tracked.greens;
  const myHoleStats: LiveRoundHole[] = shownPar.flatMap((p, h) => p === null ? [] : [{
    hole: h + 1, par: p, yards: null, strokes: null,
    putts: tracked.putts ? myStats.putts[h] ?? null : null, fairway: tracked.fairways ? myStats.fairways[h] ?? null : null, green: tracked.greens ? myStats.greens[h] ?? null : null,
  }]);
  const me = people.find((p) => p.key === meKey);
  const others = people.filter((p) => p.key !== meKey);
  const shots = useShotMaps([visible ? shotSource : null], me?.strokes.filter((s) => s != null).length ?? 0)[0];
  const [shotHole, setShotHole] = useState<number | null>(null);
  const totalLine = (person: Person) => {
    const played = holesOf(person).flatMap((s, h) => (s === null ? [] : [{ s, p: shownPar[h] ?? 0 }]));
    if (!played.length) return "No scores yet";
    const total = played.reduce((a, x) => a + x.s, 0);
    return `${total}  (${toParText(total - played.reduce((a, x) => a + x.p, 0))})`;
  };
  // A shared ball's side ("Cam / Drew") keeps both names; its row label is their initials ("C/D").
  const isSide = (name: string) => name.includes(" / ");
  const first = (name: string) => isSide(name) ? name : name.trim().split(/\s+/)[0] || name;
  // The row's short name down the card's left side (the head column is narrow).
  const rowLabel = (name: string) => isSide(name) ? name.split(" / ").map((n) => n[0]).join("/").toUpperCase() : first(name).slice(0, 5).toUpperCase();
  const toneStyle = { good: styles.good, bad: styles.bad, quiet: styles.quiet } as const;
  const statusLine = (person: Person) => {
    const row = rows?.[person.key];
    if (!row) return null;
    const line = rowStatusLine(row);
    return <Text key={person.key} style={[styles.statusLine, toneStyle[line.tone]]} accessibilityLiveRegion="polite">{`${person.key === meKey ? "Your card" : `${first(person.name)}'s card`}: ${line.text}`}</Text>;
  };
  const card = (person: Person, stats?: LiveRoundHole[]) => (
    <View key={person.key} style={styles.card}>
      <View style={styles.nameRow}>
        <Text style={styles.name} numberOfLines={1}>{person.name}</Text>
        <Text style={styles.total}>{totalLine(person)}</Text>
      </View>
      <Scorecard par={shownPar} holes={holesOf(person)} stats={stats} scoreLabel={others.length || rows ? rowLabel(person.name) : undefined} status={rows?.[person.key]?.holes}
        shotHoles={person.key === meKey ? shotHoles(shots?.holes, holesOf(person)) : undefined} onShotHole={setShotHole}
        extraRows={others.map((other) => ({ label: rowLabel(other.name), holes: holesOf(other), status: rows?.[other.key]?.holes }))} />
      {others.map((other) => <View key={other.key} style={styles.nameRow}>
        <Text style={styles.otherName} numberOfLines={1}>{other.name}</Text>
        <Text style={styles.otherTotal}>{totalLine(other)}</Text>
      </View>)}
      {rows && <View style={styles.statusLines}>{[person, ...others].map(statusLine)}</View>}
    </View>
  );
  const button = (text: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: palette.control }, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{text}</Text>
    </Pressable>
  );
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onKeepEditing}>
      <View style={[styles.page, { backgroundColor: palette.darkBackground, paddingTop: insets.top + 8, paddingBottom: Math.max(12, insets.bottom) }]}>
        <View style={styles.head}>
          <View style={styles.side}><BackButton onPress={onKeepEditing} /></View>
          <Text style={styles.title} accessibilityRole="header">Round Summary</Text>
          <View style={styles.side} />
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {me && card(me, anyStat ? myHoleStats : undefined)}
          {notice && <View style={styles.notice}>{notice}</View>}
        </ScrollView>
        <View style={styles.actions}>
          {onSubmit && missing && <Text style={styles.missing} accessibilityLiveRegion="polite" accessibilityLabel={`Not completed: ${missing}`}>{missing}</Text>}
          {button("Keep Editing", onKeepEditing)}
          {/* Submit Round stands off the page like the last hole's button (owner 2026-12-29: depth), greyed out until the card is whole. */}
          {onSubmit && <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSubmit || submitting }} disabled={!canSubmit || submitting} onPress={onSubmit}
            style={({ pressed }) => [styles.submit, (!canSubmit || submitting) && styles.disabled, pressed && styles.pressed]}>
            <LiftedBox corner={radius.control} style={styles.fill} contentStyle={styles.center}>
              <Text style={styles.submitText}>{submitting ? "Submitting..." : "Submit Round"}</Text>
            </LiftedBox>
          </Pressable>}
        </View>
        {shotHole !== null && shots && me && <ShotMapSheet hole={shotHole} par={shownPar} players={[{ name: null, map: shots, scores: holesOf(me), source: shotSource }]} onClose={() => setShotHole(null)} />}
        <ToastHost />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, paddingBottom: 12 },
  side: { flex: 1 },
  title: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.7, textTransform: "uppercase", color: colors.avatarGold },
  scroll: { flex: 1 },
  content: { paddingHorizontal: gutter, gap: 22, paddingBottom: 16 },
  card: { gap: 8 },
  nameRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  total: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  otherName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  otherTotal: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  statusLines: { gap: 4, marginTop: 4 },
  statusLine: { fontFamily: fonts.semibold, fontSize: 14 },
  good: { color: colors.gainOnDark },
  bad: { color: colors.lossOnDark },
  quiet: { color: withAlpha(colors.cream, 0.7) },
  notice: { backgroundColor: colors.cream, borderRadius: radius.control, padding: 12 },
  actions: { paddingHorizontal: gutter, paddingTop: 10, gap: 8 },
  button: { alignSelf: "stretch", height: 46, alignItems: "center", justifyContent: "center", borderRadius: radius.control },
  buttonText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  submit: { alignSelf: "stretch", height: 50 },
  submitText: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.4, color: colors.avatarGold },
  fill: { width: "100%", height: "100%" },
  center: { alignItems: "center", justifyContent: "center" },
  missing: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});
