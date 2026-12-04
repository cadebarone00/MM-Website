import { useRef, useState } from "react";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import { cardNines, nineTotal } from "@/lib/platform/roundBoard";
import { PUTT_CHOICES, puttLabel, stepStrokes, thruAndToPar, toParText } from "@/lib/platform/roundScoring";
import { inconsistentPuttHoles } from "~/lib/scoringCompleteness.ts";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";
import { CardRow, Compass, ScoreCard, Stat, scoringStyles as s } from "./ScoringSheet.tsx";

const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const pick = () => { Haptics.selectionAsync().catch(() => {}); };

/**
 * Import Round → Hole By Hole (owner 2026-12-03, project_specs.md "Import Round: hole-by-hole on the real scoring card"):
 * the live round's scoring card on the page instead of 18 boxes — Thru · Hole + Par · To Par, hole chips, my − score +
 * (tap the number for par), a Stats switch for Putts / FWY / GIR / PEN, Next Hole, and the CARD view (tap a hole to fix it).
 */
export function ImportScorecard({ par, range, label, strokes, onStrokes, statsOn, onStatsOn, stats, onStats }: {
  par: number[]; range: [number, number]; label: string;
  strokes: (number | null)[]; onStrokes: (hole: number, value: number) => void;
  statsOn: boolean; onStatsOn: (on: boolean) => void; stats: MyStats; onStats: (next: MyStats) => void;
}) {
  const order = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  const [hole, setHole] = useState(range[0]);
  const [view, setView] = useState<"scoring" | "card">("scoring");
  const current = order.includes(hole) ? hole : order[0]; // the Holes choice changed under us
  const go = (next: number) => { if (order.includes(next)) { pick(); setHole(next); setView("scoring"); } };
  const goRef = useRef((by: 1 | -1) => { void by; });
  goRef.current = (by) => go(current + by);
  // A clear sideways swipe on the score: left = next hole, right = previous (same as a round).
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dy) < 40,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60 && Math.abs(g.dy) < 40) goRef.current(g.dx < 0 ? 1 : -1); },
  })).current;

  const { thru, toPar } = thruAndToPar(strokes, par, range);
  const holePar = par[current];
  const last = current === order[order.length - 1];
  const pen = stats.penalties[current] ?? { fairway: false, green: false };
  const bad = statsOn ? inconsistentPuttHoles(strokes, stats.putts, range) : [];
  const setStat = (part: { putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null; penalty?: keyof HolePenalties }) => {
    const next: MyStats = { putts: [...stats.putts], fairways: [...stats.fairways], greens: [...stats.greens], penalties: [...stats.penalties] };
    if ("putts" in part) next.putts[current] = part.putts ?? null;
    if ("fairway" in part) next.fairways[current] = part.fairway ?? null;
    if ("green" in part) next.greens[current] = part.green ?? null;
    if (part.penalty) { const now = next.penalties[current] ?? { fairway: false, green: false }; next.penalties[current] = { ...now, [part.penalty]: !now[part.penalty] }; }
    onStats(next);
  };

  return (
    <View style={styles.sheet}>
      <LinearGradient colors={[colors.sheetTop, colors.sheetBottom]} style={StyleSheet.absoluteFill} />
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={view === "card" ? "Back to scoring" : "Open Card"} onPress={() => { pick(); setView(view === "card" ? "scoring" : "card"); }}
          style={[s.cardPill, view === "card" && s.cardPillOn]}>
          <Text style={[s.cardPillText, view === "card" && s.cardPillTextOn]}>CARD</Text>
        </Pressable>
      </View>
      {view === "scoring" ? (
        <View style={s.body}>
          <View style={s.holeHeader}>
            <Stat label="THRU" value={String(thru)} />
            <View style={s.holeTitle}>
              <Text style={s.holeNumber}>Hole {current + 1}</Text>
              <Text style={s.holePar}>Par {holePar}</Text>
            </View>
            <Stat label="TO PAR" value={toPar !== null && thru ? toParText(toPar) : "—"} />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} keyboardShouldPersistTaps="handled">
            {order.map((h) => {
              const filled = strokes[h] != null;
              return (
                <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Hole ${h + 1}`} accessibilityState={{ selected: h === current }}
                  onPress={() => go(h)} style={[s.chip, filled && s.chipFilled, h === current && s.chipActive]}>
                  <Text style={[s.chipText, filled && s.chipTextFilled]}>{h + 1}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View {...swipe.panHandlers} style={[s.scoreSplit, s.scoreSplitOne]}>
            <ScoreCard solo parDefault label={label} strokes={strokes[current]} par={holePar} disabled={false} referencePar={false}
              setPar={() => onStrokes(current, holePar)} step={(delta) => onStrokes(current, stepStrokes(strokes[current], holePar, delta))} />
          </View>

          <PillToggle small label="Stats" value={statsOn} onChange={onStatsOn} />
          {statsOn && (
            <>
              <View style={s.puttsWrap}>
                <Text style={s.smallCaps}>PUTTS</Text>
                <View style={s.putts}>
                  {PUTT_CHOICES.map((value) => (
                    <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${puttLabel(value)} putts`} accessibilityState={{ selected: stats.putts[current] === value }}
                      onPress={() => { pick(); setStat({ putts: stats.putts[current] === value ? null : value }); }} style={[s.putt, stats.putts[current] === value && s.puttOn]}>
                      <Text style={[s.puttText, stats.putts[current] === value && s.puttTextOn]}>{puttLabel(value)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={s.compassRow}>
                <Compass label="FWY" value={stats.fairways[current]} disabled={holePar === 3} onChange={(fairway) => setStat({ fairway })} />
                <View style={s.penColumn}>
                  <Text style={s.smallCaps}>PEN</Text>
                  <View style={s.penButtons}>
                    {(["fairway", "green"] as const).map((key) => {
                      const off = key === "fairway" && holePar === 3;
                      return (
                        <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${key === "fairway" ? "FWY" : "GRN"} penalty`} accessibilityState={{ selected: pen[key] }}
                          disabled={off} onPress={() => { pick(); setStat({ penalty: key }); }} style={[s.penButton, pen[key] && s.dialOn, off && s.off]}>
                          <Text style={[s.penText, pen[key] && s.dialTextOn]}>{key === "fairway" ? "FWY" : "GRN"}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                <Compass label="GIR" value={stats.greens[current]} disabled={false} onChange={(green) => setStat({ green })} />
              </View>
              {bad.length > 0 && <Text style={s.hint}>Putts are more than the score on hole {bad.join(", ")}.</Text>}
            </>
          )}

          <Pressable accessibilityRole="button" onPress={() => { tap(); if (strokes[current] == null) onStrokes(current, holePar); if (last) setView("card"); else go(current + 1); }}
            style={({ pressed }) => [s.next, pressed && s.pressed]}>
            <Text style={s.nextText}>{last ? "View Card" : "Next Hole"}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={s.body}>
          {cardNines(range).map((nine, i) => (
            <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false} style={s.card}>
              <View>
                {/* Hole numbers: tap one to go back and fix it. */}
                <View style={s.cardRow}>
                  <Text style={[s.cardHead, s.faint]}>{nine[0] === 0 ? "Out" : "In"}</Text>
                  {nine.map((h) => (
                    <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Go to hole ${h + 1}`} onPress={() => go(h)}>
                      <Text style={[s.cell, styles.holeLink]}>{h + 1}</Text>
                    </Pressable>
                  ))}
                  <Text style={[s.cell, s.cellTotal, s.faint]}>Tot</Text>
                </View>
                <CardRow head="Par" cells={nine.map((h) => String(par[h]))} total={String(nine.reduce((t, h) => t + par[h], 0))} faint />
                <CardRow head="Score" cells={nine.map((h) => String(strokes[h] ?? ""))} total={String(nineTotal(nine, strokes) ?? "")} />
                {statsOn && <CardRow head="Putts" cells={nine.map((h) => String(stats.putts[h] ?? ""))} total={String(nine.reduce((t, h) => t + (stats.putts[h] ?? 0), 0) || "")} faint />}
              </View>
            </ScrollView>
          ))}
          <Text style={s.hint}>{order.every((h) => strokes[h] != null) ? "Every hole is in. Save Round below." : "Tap a hole number to enter or fix it."}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { overflow: "hidden", borderRadius: radius.control + 8, paddingTop: 10 },
  top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 12 },
  holeLink: { fontFamily: fonts.bold },
});
