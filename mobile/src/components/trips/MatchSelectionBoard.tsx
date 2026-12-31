import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, minTap } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { FadeLine, GoldBox } from "./GoldBox.tsx";
import { FitSelectionCourse } from "./FitSelectionCourse.tsx";

/** The same date/countdown and round details used in the Match Selection room. */
export function MatchSelectionBoard({ heading, title, number, course, format, when, target, onOpen, outlined = false, compact = false }: {
  /** Golf tab (owner 2026-12-31): a shorter box with the title, round and course close together. */ compact?: boolean;
  heading?: string;
  /** A box's title ("Rounds 1 & 2"); a single round shows "Round N". */ title?: string; number: number; course: string; /** Left out on the Golf tab (owner 2026-12-31): the round's format is already right above the box. */ format?: string; when: string | null; target: number | null; onOpen?: () => void; outlined?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (target === null) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [target]);
  const seconds = target === null ? null : Math.max(0, Math.ceil((target - now) / 1000));
  const clock = seconds === null ? "--:--" : `${Math.floor(seconds / 86400) ? `${Math.floor(seconds / 86400)}d ` : ""}${String(Math.floor(seconds % 86400 / 3600)).padStart(2, "0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return <GoldBox outline={outlined ? "gold" : "none"} accessibilityLabel="Match selection round details">
    {heading && <Text accessibilityRole="header" style={[styles.heading, compact && styles.headingCompact]}>{heading}</Text>}
    <Pressable disabled={!onOpen} onPress={onOpen} accessibilityRole={onOpen ? "button" : undefined} accessibilityLabel={onOpen ? `Open match selection for round ${number}` : undefined}>
      {/* Owner 2026-12-16: no match selection timing; captains open it whenever. */}
      {(when !== null || target !== null) && <><View style={styles.top}><Text style={styles.date}>{when || "Time not set"}</Text><Text style={styles.countdown} accessibilityRole="timer">{clock}</Text></View>
      <FadeLine /></>}
      <View style={[styles.bottom, compact && styles.bottomCompact]}><Text style={styles.round}>{title ?? `Round ${number}`}</Text><FitSelectionCourse key={course} name={course} style={styles.course} />{format !== undefined && <Text style={styles.format} numberOfLines={1}>{format}</Text>}</View>
    </Pressable>
  </GoldBox>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  heading: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream, textAlign: "center", paddingTop: 12 },
  top: { minHeight: 62, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, paddingVertical: 6, gap: 2 },
  date: { fontFamily: fonts.bold, fontSize: 12, color: colors.cream, textAlign: "center" },
  countdown: { fontFamily: fonts.semibold, fontSize: 17, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  bottom: { minHeight: 76, alignItems: "center", justifyContent: "center", paddingHorizontal: minTap, gap: 1 },
  headingCompact: { fontSize: 15, paddingTop: 8 },
  bottomCompact: { minHeight: 0, paddingTop: 2, paddingBottom: 8, gap: 0 },
  round: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  course: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  format: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
