import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { apiJson } from "~/lib/api.ts";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type CourseCard = { teeSets?: { name: string; totalYards?: number }[]; scorecard?: { number: number; par: number; strokeIndex?: number; yards?: Record<string, number> }[] };
const NINE = Array.from({ length: 9 }, (_, i) => i);

/**
 * The course's scorecard with yardages (owner 2026-12-24), opened by tapping the date / course / tee / yardage / rating
 * block on a trip round sheet. Each nine: Hole, Yds (the round's tees), Par and Hcp (each hole's handicap, 1 = the
 * hardest; owner 2027-01-01), with OUT / IN, then the totals. Hcp has no total.
 * The box is there from the first moment, with empty boxes until the course's card arrives (nothing appears late or
 * moves). `pars` = the round's pars already on the sheet, shown straight away. Tap anywhere to close.
 */
export function CourseCardPopup({ courseRef, course, tee, pars, ratingSlope, onClose }: {
  /** The course's search handle; null = typed by hand (no yardages on file). */ courseRef: string | null;
  course: string; tee: string | null; pars: (number | null)[]; ratingSlope: string | null; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [card, setCard] = useState<CourseCard | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!courseRef) return;
    let on = true;
    void apiJson<{ course?: CourseCard }>(`/api/courses/${encodeURIComponent(courseRef)}`).then((reply) => {
      if (!on) return;
      if (reply.ok && reply.body.course) setCard(reply.body.course); else setFailed(true);
    });
    return () => { on = false; };
  }, [courseRef]);

  const holes = [...(card?.scorecard ?? [])].sort((a, b) => a.number - b.number);
  // The round's tees; a round with no tees picked shows the course's first (longest) set, named on the line under the title.
  const tees = (card?.teeSets ?? []).map((t) => t.name).filter(Boolean);
  const shownTee = tee && (tees.includes(tee) || !tees.length) ? tee : tees[0] ?? tee;
  const yards = (h: number): number | null => (shownTee ? holes[h]?.yards?.[shownTee] : undefined) ?? null;
  const par = (h: number): number | null => holes.length === 18 ? holes[h]?.par ?? null : pars[h] ?? null;
  const hcp = (h: number): number | null => (holes.length === 18 ? holes[h]?.strokeIndex : undefined) ?? null;
  const sum = (from: number, to: number, pick: (h: number) => number | null) => {
    const values = Array.from({ length: to - from }, (_, i) => pick(from + i));
    return values.every((v) => v !== null) ? (values as number[]).reduce((a, b) => a + b, 0) : null;
  };
  const line = (label: string, start: number, cell: (h: number) => string | number | null, total: string | number | null, look?: object) => <View style={styles.row}>
    <Text style={styles.head}>{label}</Text>
    {NINE.map((i) => <Text key={i} style={[styles.cell, look]} numberOfLines={1}>{cell(start + i) ?? ""}</Text>)}
    <Text style={[styles.cell, styles.total, look]} numberOfLines={1}>{total ?? ""}</Text>
  </View>;
  const nine = (start: number) => <View accessibilityLabel={start === 0 ? "Front nine" : "Back nine"}>
    {line("Hole", start, (h) => h + 1, start === 0 ? "OUT" : "IN", styles.gold)}
    {line("Yds", start, yards, sum(start, start + 9, yards), styles.yards)}
    {line("Par", start, par, sum(start, start + 9, par))}
    {line("Hcp", start, hcp, null, styles.yards)}
  </View>;
  const totalYards = sum(0, 18, yards), totalPar = sum(0, 18, par);
  const under = [shownTee ? `${shownTee} tees` : null, totalYards != null ? `${totalYards.toLocaleString()} yds` : null, totalPar != null ? `Par ${totalPar}` : null, ratingSlope].filter(Boolean).join("  |  ");
  const note = !courseRef ? "This course was typed by hand, so there are no yardages on file." : failed ? "Couldn't load the yardages right now." : "";

  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <Pressable accessibilityRole="button" accessibilityLabel="Close scorecard" onPress={onClose} style={styles.over}>
      <View style={styles.box} accessibilityLabel="Course scorecard">
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityRole="header">{courseDisplayName(course) || course}</Text>
        {/* One line, always there, so the card under it never moves when the yardages arrive. */}
        <Text style={styles.under} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{under || " "}</Text>
        <View style={styles.nines}>{nine(0)}{nine(9)}</View>
        <Text style={styles.note} numberOfLines={1}>{note || " "}</Text>
      </View>
    </Pressable>
  </Modal>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  over: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: gutter, backgroundColor: "rgba(0,0,0,0.6)" },
  box: { alignSelf: "stretch", paddingTop: 16, paddingBottom: 10, paddingHorizontal: 10, borderRadius: 18, backgroundColor: colors.page,
    borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.avatarGold, 0.6) },
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 23, textAlign: "center", color: colors.cream },
  under: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, textAlign: "center", color: withAlpha(colors.cream, 0.75) },
  nines: { marginTop: 12, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", height: 28 },
  head: { width: 40, fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  cell: { flex: 1, minWidth: 0, textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.white, fontVariant: ["lining-nums", "tabular-nums"] },
  total: { flex: 1.4, fontFamily: fonts.bold },
  gold: { color: colors.avatarGold, fontSize: 13 },
  yards: { fontSize: 12, color: withAlpha(colors.cream, 0.8) },
  note: { marginTop: 8, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, textAlign: "center", color: withAlpha(colors.cream, 0.6) },
});
const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
