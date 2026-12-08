import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PillToggle } from "~/components/PillToggle.tsx";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Alert, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { playOrder, trackedStats, type TrackedStats } from "@/lib/platform/personalRound";
import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import type { GameConfig, HoleInput } from "@/lib/platform/roundGames";
import { cardDone, holeStatsDone, nextHoleLabel, nextPar, PUTT_CHOICES, puttLabel, stepStrokes, thruAndToPar, toParText } from "@/lib/platform/roundScoring";
import type { SideGames } from "@/lib/platform/sideGames";
import { SimPillSlot } from "~/components/dev/SimulatorShell.tsx";
import { HoleGame } from "./HoleGame.tsx";
import { ScorecardSummary } from "./ScorecardSummary.tsx";
import { TuckSheet } from "./TuckSheet.tsx";
import { allScoresEntered, inconsistentPuttHoles } from "~/lib/scoringCompleteness.ts";
import type { MyStats } from "~/lib/useRoundScoring.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type Person = { key: string; name: string; strokes: (number | null)[] };
const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const pick = () => { Haptics.selectionAsync().catch(() => {}); };
/** Score card label: first name, upper case (website ScoreCard). */
/** Play: how much of the tucked sheet shows above its handle, enough for the hole number and par. */
export const PLAY_PEEK = 56;
const label = (name: string) => (name.trim().split(/\s+/)[0] || name).toUpperCase();
/** My score's label: "CAM L." (first name, last initial). */
const myLabel = (name?: string) => {
  const parts = name?.trim().split(/\s+/) ?? [];
  if (!parts[0]) return "MY SCORE";
  return (parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]).toUpperCase();
};

/**
 * The scorekeeper's scoring sheet, tucked into the bottom of the round screen (website GolfTripScoring as Play uses it).
 * Scoring view: Thru · Hole + Par · To Par, hole chips, a 2-across grid of score cards (label, − number +), Putts
 * 0–4+, FWY / GIR dials with PEN, the hole's game taps, Next hole. Card view: everyone's nines and Submit & Save.
 * Only the stats the round tracks show (round setup's Stats switches); a round started on 10 plays 10→18, then 1→9.
 * The Scoring page IS a full page (owner 2026-12-06): Play / Trips / Tourneys / Leagues pull it up to the full screen
 * and tuck it away (TuckSheet); `page` shows the same page plainly, no tuck (Import Round: you're "in a round").
 */
export function ScoringSheet({ open, onOpenChange, people, meKey, par, range, stats, myStats, onMyStats, onStrokes, onFinish, holeAlert,
  game, gameFits, sideGames, inputs, onPick, onParChange, onSubmit, submitting, locked, referencePar = false, canSubmit = true, cardNotice, startHole, mustScore, myStatsSwitch, myName, parDefault = false, cardPeople, gamePeople, wolves, holeExtra, photoOf, page, initialView = "scoring", yardage }: {
  open: boolean; onOpenChange: (open: boolean) => void; people: Person[]; meKey: string; par: number[]; range: [number, number]; stats: boolean | TrackedStats;
  myStats: MyStats; onMyStats: (next: MyStats) => void; onStrokes: (key: string, hole: number, strokes: number) => void;
  onFinish: (hole: number) => void; holeAlert: (hole: number) => boolean; game: GameConfig | null; gameFits: boolean; sideGames: SideGames | undefined;
  inputs: HoleInput[]; onPick: (hole: number, next: HoleInput) => void; onParChange?: (hole: number, par: number) => void;
  /** `withoutStats`: Submit Without Stats (owner 2026-12-07): my optional stats were left out. */
  onSubmit: (opts?: { withoutStats?: boolean }) => void; submitting: boolean; locked: boolean; referencePar?: boolean; canSubmit?: boolean; cardNotice?: ReactNode; startHole?: number;
  /** More on each hole under the game taps: a trip's games (owner 2026-12-02: picks are made where scores go in). */
  holeExtra?: (hole: number) => ReactNode;
  /** A person's profile photo by key, for the game's pick buttons (none = the default picture). */
  photoOf?: (key: string) => string | null | undefined;
  /** Whose scores must be in to submit (Everyone round: just mine and my guests). Default: everyone on the sheet. */
  mustScore?: string[];
  /** My stats on / off for my own card (owner 2026-11-30); only passed when the round tracks stats. */
  myStatsSwitch?: { on: boolean; onChange: (on: boolean) => void };
  /** The whole group in playing order, for game / side-game picks (owner 2026-12-07: greenies when everyone scores their own card); default `people`. */
  gamePeople?: { key: string; name: string }[];
  /** My full name, shown on my score as "CAM L." (owner 2026-11-30); "MY SCORE" when not known. */
  myName?: string;
  /** Play (owner 2026-11-30): an empty score shows the hole's par, and Next hole records par for anyone still empty. */
  parDefault?: boolean;
  /** Who the Card shows (owner 2026-11-30): the whole group, even people scoring themselves. Default: `people`. */
  cardPeople?: Person[];
  /** Wolf: the Wolf on each hole (by hole index), when it isn't the plain rotation. */
  wolves?: number[];
  /** Show it as a plain full page (no tuck-away), with a back arrow top left (Import Round, owner 2026-12-06). */
  page?: { onBack: () => void };
  /** Starting screen for a freshly mounted sheet, including the development scorecard simulator. */
  initialView?: "scoring" | "card";
  yardage?: (number | null)[] | null;
}) {
  const insets = useSafeAreaInsets();
  const tripColors = useTripColors();
  const me = people.find((p) => p.key === meKey);
  const on = trackedStats(stats);
  const anyStat = on.putts || on.fairways || on.greens || on.penalties;
  const order = useMemo(() => playOrder(range, startHole), [range, startHole]);
  const firstOpen = useMemo(() => order.find((h) => me?.strokes[h] == null) ?? order[order.length - 1], [me, order]);
  const [hole, setHole] = useState(firstOpen);
  const [view, setView] = useState<"scoring" | "card">(initialView);
  // Closing the sheet always goes back to scoring (owner 2026-11-30: it stayed on Card and the tucked peek broke).
  useEffect(() => { if (!open) setView("scoring"); }, [open]);
  const holes = order;
  const { thru, toPar } = thruAndToPar(me?.strokes ?? [], par, range);
  const go = (next: number) => { if (order.includes(next)) { pick(); setHole(next); } };
  /** The hole before / after this one in playing order. */
  const step = (from: number, by: 1 | -1) => order[order.indexOf(from) + by];
  const goRef = useRef((by: 1 | -1) => { void by; });
  goRef.current = (by) => { const next = step(hole, by); if (next !== undefined) go(next); };
  // A clear sideways swipe on the score cards: left = next hole, right = previous (website swipeHoles).
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dy) < 40,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60 && Math.abs(g.dy) < 40) goRef.current(g.dx < 0 ? 1 : -1); },
  })).current;

  const inconsistent = on.putts ? inconsistentPuttHoles(me?.strokes ?? [], myStats.putts, range) : [];
  const scoresIn = allScoresEntered(mustScore ? people.filter((p) => mustScore.includes(p.key)) : people, range);
  const statsIn = cardDone({ range, par, ...myStats, stats });
  const done = statsIn && scoresIn && inconsistent.length === 0;
  // Stats are optional when I can turn mine off (owner 2026-12-07: "a way to submit a round without entering stats"): with
  // every score in, Submit becomes Submit Without Stats. Required stats (no switch) still block Submit.
  const statsOptional = !!myStatsSwitch;
  const skipStats = statsOptional && scoresIn && !done;
  const missingStats = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i).filter((h) => !holeStatsDone({ hole: h, par, ...myStats, stats }));
  const anyStats = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i)
    .some((h) => myStats.putts[h] != null || myStats.fairways[h] != null || myStats.greens[h] != null);
  // Fill In Remaining Stats (owner 2026-12-07): the holes still missing stats get a yellow rim until they're filled in.
  const [fillStats, setFillStats] = useState(false);
  const fillRemaining = () => { setFillStats(true); if (missingStats.length) { go(missingStats[0]); setView("scoring"); } };
  const setStat = (part: { putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null; penalty?: keyof HolePenalties }) => {
    const next: MyStats = { putts: [...myStats.putts], fairways: [...myStats.fairways], greens: [...myStats.greens], penalties: [...myStats.penalties] };
    if ("putts" in part) next.putts[hole] = part.putts ?? null;
    if ("fairway" in part) next.fairways[hole] = part.fairway ?? null;
    if ("green" in part) next.greens[hole] = part.green ?? null;
    if (part.penalty) { const now = next.penalties[hole] ?? { fairway: false, green: false }; next.penalties[hole] = { ...now, [part.penalty]: !now[part.penalty] }; }
    onMyStats(next);
  };
  // Only asked at the end (owner 2026-12-07): no stats → Submit Round Without Stats; some → Submit Without Stats or Fill In
  // Remaining Stats; all → Submit Round.
  const confirmSubmit = (withoutStats = false) => Alert.alert("Are You Sure?", undefined, [
    { text: "Keep Editing", style: "cancel" },
    { text: "Submit Score", onPress: () => { if (withoutStats) { myStatsSwitch?.onChange(false); onSubmit({ withoutStats: true }); } else onSubmit(); } },
  ]);
  const lastHole = order[order.length - 1] === hole;
  const holePar = par[hole];
  const pen = myStats.penalties[hole] ?? { fairway: false, green: false };

  // The simulators' SIM pill sits beside CARD (shows nothing in the real app), so it never floats over the page.
  const cardPill = (
    <View style={styles.topRight}>
      <SimPillSlot />
      <Pressable accessibilityRole="button" accessibilityLabel={view === "card" ? "Back to scoring" : "Open Card"} onPress={() => { pick(); setView(view === "card" ? "scoring" : "card"); }}
      style={[styles.cardPill, view === "card" && styles.cardPillOn]}>
        <Text style={[styles.cardPillText, view === "card" && styles.cardPillTextOn]}>CARD</Text>
      </Pressable>
    </View>
  );
  const content = view === "scoring" ? (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.holeHeader}>
            <Stat label="THRU" value={String(thru)} />
            <View style={styles.holeTitle}>
              <Text style={styles.holeNumber}>Hole {hole + 1}</Text>
              {onParChange && !locked
                ? <Pressable accessibilityRole="button" accessibilityLabel={`Par ${holePar} for hole ${hole + 1}. Tap to change`} onPress={() => { tap(); onParChange(hole, nextPar(holePar)); }} style={styles.parEdit}><Text style={styles.holePar}>Par {holePar} ✎</Text></Pressable>
                : <Text style={styles.holePar}>Par {holePar}</Text>}
            </View>
            <Stat label="TO PAR" value={toPar !== null && thru ? toParText(toPar) : "—"} />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {holes.map((h) => {
              const filled = me?.strokes[h] != null;
              return (
                <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Hole ${h + 1}${holeAlert(h) ? ", game pick missing" : ""}`} accessibilityState={{ selected: h === hole }}
                  onPress={() => go(h)} style={[styles.chip, filled && styles.chipFilled, h === hole && styles.chipActive, fillStats && h !== hole && missingStats.includes(h) && styles.chipStats, holeAlert(h) && styles.chipAlert]}>
                  <Text style={[styles.chipText, filled && styles.chipTextFilled]}>{h + 1}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View {...swipe.panHandlers} style={[styles.scoreSplit, people.length === 1 && styles.scoreSplitOne]}>
            {people.map((person) => (
              <ScoreCard key={person.key} solo={people.length === 1} parDefault={parDefault} label={person.key === meKey ? myLabel(myName) : label(person.name)} strokes={person.strokes[hole]} par={holePar} disabled={locked} referencePar={referencePar}
                setPar={() => onStrokes(person.key, hole, holePar)} step={(delta) => onStrokes(person.key, hole, stepStrokes(person.strokes[hole], holePar, delta))} />
            ))}
          </View>

          {myStatsSwitch && <PillToggle small label="Stats" value={myStatsSwitch.on} onChange={myStatsSwitch.onChange} disabled={locked} />}
          {anyStat && (
            <>
              {on.putts && <View style={styles.puttsWrap}>
                <Text style={styles.smallCaps}>PUTTS</Text>
                <View style={styles.putts}>
                  {PUTT_CHOICES.map((value) => (
                    <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${puttLabel(value)} putts`} accessibilityState={{ selected: myStats.putts[hole] === value }} disabled={locked}
                      onPress={() => { pick(); setStat({ putts: myStats.putts[hole] === value ? null : value }); }} style={[styles.putt, myStats.putts[hole] === value && styles.puttOn]}>
                      <Text style={[styles.puttText, myStats.putts[hole] === value && styles.puttTextOn]}>{puttLabel(value)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>}
              {(on.fairways || on.greens || on.penalties) && <View style={styles.compassRow}>
                {on.fairways ? <Compass label="FWY" value={myStats.fairways[hole]} disabled={locked || holePar === 3} onChange={(fairway) => setStat({ fairway })} /> : <View style={styles.compassGap} />}
                {on.penalties ? <View style={styles.penColumn}>
                  <Text style={styles.smallCaps}>PEN</Text>
                  <View style={styles.penButtons}>
                    {(["fairway", "green"] as const).map((key) => (
                      <Pressable key={key} accessibilityRole="button" accessibilityLabel={`${key === "fairway" ? "FWY" : "GRN"} penalty`} accessibilityState={{ selected: pen[key] }}
                        disabled={locked || (key === "fairway" && holePar === 3)} onPress={() => { pick(); setStat({ penalty: key }); }}
                        style={[styles.penButton, pen[key] && styles.dialOn, (locked || (key === "fairway" && holePar === 3)) && styles.off]}>
                        <Text style={[styles.penText, pen[key] && styles.dialTextOn]}>{key === "fairway" ? "FWY" : "GRN"}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View> : <View style={styles.penColumn} />}
                {on.greens ? <Compass label="GIR" value={myStats.greens[hole]} disabled={locked} onChange={(green) => setStat({ green })} /> : <View style={styles.compassGap} />}
              </View>}
              {!statsOptional && !holeStatsDone({ hole, par, ...myStats, stats }) && <Text style={styles.hint}>{neededText(on, holePar)} needed on every hole to submit.</Text>}
            </>
          )}

          <HoleGame wolf={wolves?.[hole]} photos={(gamePeople ?? people).map((p) => photoOf?.(p.key))} game={game} gameFits={gameFits} sideGames={sideGames} hole={hole} range={range} par={par} names={(gamePeople ?? people).map((p) => p.name)} input={inputs[hole] ?? {}}
            onChange={(next) => onPick(hole, next)} locked={locked} />
          {holeExtra?.(hole)}

          <Pressable accessibilityRole="button" disabled={locked} onPress={() => { tap(); if (parDefault) people.forEach((p) => { if (p.strokes[hole] == null) onStrokes(p.key, hole, holePar); }); onFinish(hole); if (lastHole) setView("card"); else setHole(step(hole, 1)); }}
            style={({ pressed }) => [styles.next, locked && styles.off, pressed && styles.pressed]}>
            <Text style={styles.nextText}>{nextHoleLabel(hole, range, order)}</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: Math.max(24, insets.bottom + 12) }]}>
          <ScorecardSummary people={cardPeople ?? people} meKey={meKey} par={par} yardage={yardage} range={range} tracked={on} myStats={myStats} onHole={h => { go(h); setView("scoring"); }} />
          {cardNotice && <View style={{ backgroundColor: colors.cream, borderRadius: 12, padding: 12 }}>{cardNotice}</View>}
          {(() => {
            const note = inconsistent.length ? `Putts exceed total strokes on hole ${inconsistent.join(", ")}. Check the score and putts.` : !scoresIn ? "Enter every score before submitting." : !done && !skipStats ? "Stats required on every hole." : null;
            return note && <Text style={[styles.hint, { color: colors.cream }]}>{note}</Text>;
          })()}
          {skipStats && anyStats && <Pressable accessibilityRole="button" disabled={submitting || locked} onPress={fillRemaining}
            style={({ pressed }) => [styles.next, { backgroundColor: "transparent", borderWidth: 2, borderColor: STATS_RIM }, (submitting || locked) && styles.off, pressed && styles.pressed]}>
            <Text style={[styles.nextText, { color: STATS_RIM }]}>Fill In Remaining Stats</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" disabled={!(done || skipStats) || !canSubmit || submitting || locked} onPress={() => confirmSubmit(skipStats)}
            style={({ pressed }) => [styles.next, { backgroundColor: colors.gold }, (!(done || skipStats) || !canSubmit || submitting || locked) && styles.off, pressed && styles.pressed]}>
            <Text style={[styles.nextText, { color: colors.ink }]}>{submitting ? "Submitting…" : !skipStats ? "Submit Round" : anyStats ? "Submit Without Stats" : "Submit Round Without Stats"}</Text>
          </Pressable>
        </ScrollView>
      );

  if (page) {
    return (
      <View style={styles.page}>
        {view === "card" ? <View style={[StyleSheet.absoluteFill, { backgroundColor: tripColors.darkBackground }]} /> : <LinearGradient colors={[colors.sheetTop, colors.sheetBottom]} style={StyleSheet.absoluteFill} />}
        <View style={[styles.pageHead, { paddingTop: insets.top + 8 }, view === "card" && { backgroundColor: tripColors.boardTop }]}>
          <View style={styles.pageSide}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={() => { pick(); page.onBack(); }} style={styles.pageBack}>
              <SymbolView name="chevron.left" size={18} tintColor={view === "card" ? colors.cream : colors.sheetInk} />
            </Pressable>
          </View>
          <View style={styles.pagePill}><Text style={[styles.cardPillText, view === "card" && { color: colors.cream }]}>SCORING</Text></View>
          <View style={[styles.pageSide, styles.pageRight]}>{cardPill}</View>
        </View>
        <View style={[styles.page, { paddingBottom: view === "card" ? 0 : insets.bottom }]}>{content}</View>
      </View>
    );
  }
  return (
    <TuckSheet open={open} onOpenChange={onOpenChange} label="Scoring" darkBackground={view === "card" ? tripColors.darkBackground : undefined} cardHeaderBackground={view === "card" ? tripColors.boardTop : undefined} onOpenTap={() => { if (view !== "card") return false; pick(); setView("scoring"); return true; }} peek={parDefault ? PLAY_PEEK : 0} tuckedMeta={!parDefault && thru > 0 && toPar !== null ? `${toParText(toPar)}  •  Thru ${thru}` : null}
      topRight={cardPill}>
      {content}
    </TuckSheet>
  );
}

/** "Putts, GIR and FWY are" for the hint, from the stats this round tracks (no FWY on a par 3; penalties are never required). */
function neededText(on: TrackedStats, holePar: number): string {
  const parts = [on.putts && "Putts", on.greens && "GIR", on.fairways && holePar !== 3 && "FWY"].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0] ?? "Stats";
  return `${list} ${parts.length > 1 ? "are" : "is"}`;
}

export function Stat({ label: text, value }: { label: string; value: string }) {
  return <View style={styles.stat}><Text style={styles.statLabel}>{text}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

/** Tap the score to record par; untouched holes remain empty. */
export function ScoreCard({ label: text, strokes, par, step, setPar, disabled, solo = false, parDefault = false }: { label: string; strokes: number | null; par: number; step: (delta: number) => void; setPar: () => void; disabled: boolean; referencePar: boolean; solo?: boolean; parDefault?: boolean }) {
  return (
    <View style={[styles.scoreCard, solo && styles.scoreCardSolo]}>
      <Text style={styles.scoreLabel} numberOfLines={1}>{text}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`One less stroke for ${text}`} disabled={disabled} onPress={() => { tap(); step(-1); }} style={[styles.stepButton, disabled && styles.off]}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Set par ${par} for ${text}`} disabled={disabled} onPress={() => { tap(); setPar(); }}><Text style={[styles.strokes, strokes == null && parDefault && styles.strokesDefault]} accessibilityLiveRegion="polite">{strokes ?? (parDefault ? par : "-")}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`One more stroke for ${text}`} disabled={disabled} onPress={() => { tap(); step(1); }} style={[styles.stepButton, disabled && styles.off]}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Where the shot finished (website Compass): ✓ in the middle for a hit, arrows for long / left / right / short. */
export function Compass({ label: text, value, onChange, disabled }: { label: string; value: ShotResult | null; onChange: (value: ShotResult | null) => void; disabled: boolean }) {
  const button = (direction: ShotResult, mark: string, place: object, name: string, center = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${text} ${name}`} accessibilityState={{ selected: value === direction }} disabled={disabled}
      onPress={() => { pick(); onChange(value === direction ? null : direction); }}
      style={[center ? styles.dialCenter : styles.dialButton, place, value === direction && styles.dialOn, disabled && styles.off]}>
      <Text style={[styles.dialText, value === direction && styles.dialTextOn]}>{mark}</Text>
    </Pressable>
  );
  return (
    <View style={styles.compass}>
      <Text style={styles.smallCaps}>{text}</Text>
      <View style={styles.dial}>
        {button("up", "↑", styles.up, "long")}
        {button("left", "←", styles.left, "left")}
        {button("center", "✓", styles.center, "hit", true)}
        {button("right", "→", styles.right, "right")}
        {button("down", "↓", styles.down, "short")}
      </View>
    </View>
  );
}

export function CardRow({ head, cells, total, faint = false }: { head: string; cells: string[]; total: string; faint?: boolean }) {
  return (
    <View style={styles.cardRow}>
      <Text style={[styles.cardHead, faint && styles.faint]} numberOfLines={1}>{head}</Text>
      {cells.map((c, i) => <Text key={i} style={[styles.cell, faint && styles.faint]}>{c}</Text>)}
      <Text style={[styles.cell, styles.cellTotal, faint && styles.faint]}>{total}</Text>
    </View>
  );
}

const DIAL = 140;
/** The scoring sheet's styles (Import Round now uses ScoringSheet itself, owner 2026-12-06). */
/** The yellow rim on holes still missing stats (Fill In Remaining Stats). */
const STATS_RIM = "#facc15";

export const scoringStyles = StyleSheet.create({
  body: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  page: { flex: 1 },
  topRight: { flexDirection: "row", alignItems: "center" },
  pageHead: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 10 },
  pageSide: { flex: 1 },
  pageRight: { alignItems: "flex-end" },
  pageBack: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  pagePill: { width: 119, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  cardPill: { width: 72, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  cardPillOn: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  cardPillText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.7, color: colors.sheetInk },
  cardPillTextOn: { color: "#c49b54" },
  holeHeader: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  stat: { flex: 1, alignItems: "center" },
  statLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.7, color: colors.sheetMuted },
  statValue: { marginTop: 6, fontFamily: fonts.bold, fontSize: 20, color: colors.sheetInk },
  holeTitle: { alignItems: "center", gap: 2 },
  holeNumber: { fontFamily: fonts.bold, fontSize: 28, color: colors.sheetInk },
  holePar: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sheetMuted },
  parEdit: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1, borderColor: colors.sheetLineSoft },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { width: 42, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetTop },
  chipFilled: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  chipActive: { borderWidth: 2, borderColor: colors.gold },
  chipAlert: { borderWidth: 2, borderColor: "#ef4444" },
  chipStats: { borderWidth: 2, borderColor: STATS_RIM },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sheetInk },
  chipTextFilled: { color: colors.sheetTop },
  scoreSplit: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", rowGap: 18, columnGap: 10, alignSelf: "center", width: "100%", maxWidth: 340, paddingVertical: 4 },
  scoreSplitOne: { maxWidth: 200 },
  scoreCard: { width: "46%", alignItems: "center", gap: 10 },
  scoreCardSolo: { width: "100%" },
  scoreLabel: { maxWidth: "100%", fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.8, color: colors.sheetMuted },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  stepButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.sheetMuted, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 28, color: colors.sheetInk },
  strokes: { minWidth: 44, textAlign: "center", fontFamily: fonts.bold, fontSize: 36, color: colors.sheetInk },
  strokesDefault: { opacity: 0.4 },
  puttsWrap: { alignItems: "center", gap: 8, marginTop: 4 },
  smallCaps: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.sheetMuted },
  putts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 },
  putt: { minWidth: 44, height: 40, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  puttOn: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  puttText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sheetInk },
  puttTextOn: { color: colors.sheetTop },
  compassRow: { flexDirection: "row", justifyContent: "center", alignItems: "flex-start", gap: 2 },
  compass: { width: DIAL, alignItems: "center", gap: 6 },
  compassGap: { width: DIAL },
  dial: { width: DIAL, height: DIAL },
  dialButton: { position: "absolute", width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: "rgba(255,255,255,0.22)" },
  dialCenter: { position: "absolute", width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: "rgba(255,255,255,0.22)" },
  up: { top: 0, left: DIAL / 2 - 20 },
  down: { bottom: 0, left: DIAL / 2 - 20 },
  left: { left: 0, top: DIAL / 2 - 20 },
  right: { right: 0, top: DIAL / 2 - 20 },
  center: { left: DIAL / 2 - 24, top: DIAL / 2 - 24 },
  dialOn: { backgroundColor: colors.sheetInk, borderColor: colors.sheetInk },
  dialText: { fontFamily: fonts.bold, fontSize: 18, color: colors.sheetInk },
  dialTextOn: { color: colors.sheetTop },
  penColumn: { width: 40, alignItems: "center", gap: 6 },
  penButtons: { gap: 8, marginTop: 30 },
  penButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.sheetLine, backgroundColor: "rgba(255,255,255,0.22)" },
  penText: { fontFamily: fonts.bold, fontSize: 10, color: colors.sheetInk },
  hint: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.sheetMuted },
  next: { alignSelf: "center", width: "74%", height: 46, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: colors.sheetInk },
  nextText: { fontFamily: fonts.bold, fontSize: 14, color: colors.sheetTop },
  off: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
  card: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.sheetLineSoft, backgroundColor: colors.sheetGlass },
  cardRow: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.sheetLineSoft },
  cardHead: { width: 64, paddingVertical: 8, paddingLeft: 8, fontFamily: fonts.semibold, fontSize: 13, color: colors.sheetInk },
  cell: { width: 30, paddingVertical: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.sheetInk },
  cellTotal: { width: 40, fontFamily: fonts.bold },
  faint: { opacity: 0.6 },
});
const styles = scoringStyles;
