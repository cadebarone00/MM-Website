import { useCallback, useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiRaw } from "~/lib/api.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { isMatchRound, sameKindFormats, type ImportedTrip } from "@/lib/platform/pastTripModel";
import type { MatchWinner } from "@/lib/platform/pastMatchPlay";
import { editChanges, editStart, missingNassau, type MatchEdit, type RoundEdit } from "~/lib/importedResultsEdit.ts";

type Loaded = { trip: ImportedTrip; revision: number; canEdit: boolean };
const PARTS = ["Front 9", "Back 9", "Overall"] as const;

/** 1.5 → "1½", 0.5 → "½", 2 → "2". */
const halves = (n: number) => { const whole = Math.floor(n), half = n - whole >= 0.5; return `${whole || !half ? whole : ""}${half ? "½" : ""}`; };
const sameSplit = (a: readonly number[], b: readonly number[]) => a.every((x, i) => x === b[i]);

/**
 * Imported trip → Edit results (owner 2026-12-24, docs/superpowers/specs/2026-12-24-imported-trip-round-settings-design.md):
 * the person who imported the trip changes each round's format (only within the same kind), points per match, Nassau
 * on/off with its Front / Back / Overall points, and who won each match. The server works the totals out again and
 * checks every rule; scores and hole pars are still fixed on the website.
 */
export default function EditResults() {
  useLightStatusBar();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rounds, setRounds] = useState<Record<number, RoundEdit>>({});
  const [matches, setMatches] = useState<MatchEdit[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setError(null);
    const r = await apiRaw<{ ok?: boolean; error?: string; trip: ImportedTrip; revision: number; canEdit: boolean }>(`/api/golf-trips/${id}/imported-results`);
    if (r.status !== 200 || !r.body?.ok) { setError(r.status === 0 ? "You're offline. Try again when you're back online." : r.body?.error ?? "Couldn't load the results."); return; }
    const { trip, revision, canEdit } = r.body;
    setLoaded({ trip, revision, canEdit });
    const start = editStart(trip);
    setRounds(start.rounds);
    setMatches(start.matches);
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const backToTrip = () => router.replace({ pathname: "/trips/[id]", params: { id, ...(name ? { name } : {}) } });

  const changes = useMemo(() => loaded ? editChanges(loaded.trip, rounds, matches) : null, [loaded, rounds, matches]);
  const dirty = !!changes && (changes.matches.length > 0 || (changes.rounds?.length ?? 0) > 0);

  async function save() {
    if (!loaded || !changes || !dirty) return;
    // Nassau on: every match in that round needs its Front, Back and Overall (a hole-by-hole trip works them out).
    const missing = missingNassau(loaded.trip, rounds, matches);
    if (missing !== null) { setMessage(`Pick Front 9, Back 9 and Overall for every match in Round ${missing}.`); return; }
    setSaving(true); setMessage("");
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${id}/imported-results`, { method: "PATCH", body: { revision: loaded.revision, changes } });
    setSaving(false);
    if (r.status === 200 && r.body?.ok) { showToast("Results saved."); backToTrip(); return; }
    setMessage(r.status === 0 ? "You're offline. Nothing was saved." : r.body?.error ?? "Couldn't save. Try again.");
  }

  const nameOf = (pid: string) => loaded?.trip.players.find((p) => p.id === pid)?.name ?? "Player";
  const sideName = (ids: string[]) => ids.length ? ids.map(nameOf).join(" & ") : "Open spot";
  const setRound = (n: number, change: Partial<RoundEdit>) => setRounds((all) => ({ ...all, [n]: { ...all[n], ...change } }));
  const setMatch = (i: number, change: Partial<MatchEdit>) => setMatches((all) => all.map((m, j) => j === i ? { ...m, ...change } : m));

  const trip = loaded?.trip;
  const blocked = !trip ? null : !loaded!.canEdit ? "Only the person who imported this trip can edit its results."
    : trip.remember === "winner" ? "This trip only saved who won, so there are no rounds to edit." : null;

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <BackButton onPress={backToTrip} label="Cancel" />
        <Text style={styles.headerTitle} accessibilityRole="header">Edit Results</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!loaded && !error && <ActivityIndicator color={colors.cream} style={{ marginTop: 40 }} />}
        {error && <GoldBox style={styles.card}><Text style={styles.muted}>{error}</Text>
          <Pressable hitSlop={5} accessibilityRole="button" onPress={() => void load()} style={styles.pill}><Text style={styles.pillText}>Try Again</Text></Pressable></GoldBox>}
        {blocked && <GoldBox style={styles.card}><Text style={styles.muted}>{blocked}</Text></GoldBox>}
        {trip && !blocked && [...trip.rounds].sort((a, b) => a.number - b.number).map((r) => {
          const edit = rounds[r.number];
          if (!edit) return null;
          const formats = sameKindFormats(r.format), matchRound = isMatchRound(trip.kind, edit.format);
          const fromHoles = trip.remember === "holes";
          return <GoldBox key={r.number} style={styles.card}>
            <Text style={styles.title}>Round {r.number}</Text>
            {!!r.course && <Text style={styles.muted} numberOfLines={1}>{r.course}</Text>}
            <Text style={styles.label}>Format</Text>
            {formats.length > 1 ? <View style={styles.chips}>{formats.map((f) => <Pressable key={f} accessibilityRole="button" accessibilityState={{ selected: edit.format === f }}
              onPress={() => setRound(r.number, { format: f })} style={[styles.chip, edit.format === f && styles.chipOn]}>
              <Text style={[styles.chipText, edit.format === f && styles.chipTextOn]}>{f}</Text></Pressable>)}</View>
              : <Text style={styles.value}>{edit.format}</Text>}
            {matchRound && <>
              <Stepper label="Points per match" value={edit.perMatch} min={0.5} onChange={(v) => setRound(r.number, { perMatch: v, ...(Number.isInteger(v) && sameSplit(edit.split, [edit.perMatch / 2, edit.perMatch / 2, edit.perMatch]) ? { split: [v / 2, v / 2, v] } : {}) })} />
              {r.holes !== 9 && <View style={styles.row}>
                <Text style={styles.rowLabel}>Nassau</Text>
                <Switch value={edit.nassau} trackColor={{ true: colors.goldBright }} accessibilityLabel={`Round ${r.number} Nassau`}
                  onValueChange={(on) => setRound(r.number, { nassau: on })} />
              </View>}
              {edit.nassau && PARTS.map((part, k) => <Stepper key={part} label={`${part} points`} value={edit.split[k]} min={0}
                onChange={(v) => setRound(r.number, { split: edit.split.map((x, j) => j === k ? v : x) as [number, number, number] })} />)}
              <Text style={styles.label}>Matches</Text>
              {trip.matches.map((m, i) => ({ m, i })).filter(({ m }) => m.round === r.number).map(({ m, i }) => {
                const names: [string, string] = [sideName(m.sides[0]), sideName(m.sides[1])];
                const now = matches[i];
                return <View key={i} style={styles.match}>
                  <Text style={styles.value}>{names[0]} vs {names[1]}</Text>
                  {m.result === "Forfeit" ? <Text style={styles.muted}>Forfeit, won by {names[m.winner === 1 ? 1 : 0]}</Text>
                    : fromHoles ? <Text style={styles.muted}>Worked out from the hole scores{m.result ? `: ${m.result}` : ""}</Text>
                    : edit.nassau ? PARTS.map((part, k) => <Picks key={part} title={part} names={names} value={now?.parts[k] ?? null}
                      onPick={(w) => setMatch(i, { parts: now.parts.map((x, j) => j === k ? w : x) })} />)
                    : <Picks title="Winner" names={names} value={now?.winner ?? null} onPick={(w) => setMatch(i, { winner: w })} />}
                </View>;
              })}
            </>}
            {!matchRound && <Text style={styles.muted}>{edit.format === "Counting Scores" ? "Counting Scores rounds are always worth 1 point." : `${edit.format} has no match points.`}</Text>}
          </GoldBox>;
        })}
        {!!message && <Text style={styles.bad} accessibilityRole="alert">{message}</Text>}
      </ScrollView>
      {trip && !blocked && <View style={styles.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !dirty || saving }} disabled={!dirty || saving} onPress={() => void save()}
          style={({ pressed }) => [styles.save, (!dirty || saving) && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}>
          {saving ? <ActivityIndicator color={colors.darkBackground} /> : <Text style={styles.pillText}>Save</Text>}
        </Pressable>
      </View>}
    </SafeAreaView>
  );
}

/** − value + in half steps, 0 or 0.5 up to 10 (the server's limits). */
function Stepper({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  const step = (d: number) => onChange(Math.min(10, Math.max(min, value + d)));
  return <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`Less ${label}`} disabled={value <= min} onPress={() => step(-0.5)} style={[styles.stepButton, value <= min && { opacity: 0.35 }]}><Text style={styles.stepText}>−</Text></Pressable>
    <Text style={styles.stepValue} accessibilityLabel={`${label} ${value}`}>{halves(value)}</Text>
    <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`More ${label}`} disabled={value >= 10} onPress={() => step(0.5)} style={[styles.stepButton, value >= 10 && { opacity: 0.35 }]}><Text style={styles.stepText}>+</Text></Pressable>
  </View>;
}

/** Who won: either side, or halved. */
function Picks({ title, names, value, onPick }: { title: string; names: [string, string]; value: MatchWinner | null; onPick: (w: MatchWinner) => void }) {
  const options: [MatchWinner, string][] = [[0, names[0]], ["halved", "Halved"], [1, names[1]]];
  return <View style={{ gap: 6 }}>
    <Text style={styles.small}>{title}</Text>
    <View style={styles.chips}>{options.map(([w, text]) => <Pressable key={String(w)} accessibilityRole="button" accessibilityLabel={`${title}: ${text}`} accessibilityState={{ selected: value === w }}
      onPress={() => onPick(w)} style={[styles.chip, styles.pick, value === w && styles.chipOn]}>
      <Text style={[styles.chipText, value === w && styles.chipTextOn]} numberOfLines={2}>{text}</Text></Pressable>)}</View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 32, gap: 16 },
  card: { padding: 16, gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  label: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted, textTransform: "uppercase", marginTop: 6 },
  value: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  small: { fontFamily: fonts.semibold, fontSize: 13, color: colors.wizardMuted },
  bad: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, alignItems: "center", justifyContent: "center" },
  pick: { flex: 1, minWidth: 90 },
  chipOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, textAlign: "center" },
  chipTextOn: { color: colors.darkBackground },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: minTap },
  rowLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  stepButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  stepText: { fontFamily: fonts.bold, fontSize: 20, color: colors.goldBright },
  stepValue: { minWidth: 36, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  match: { gap: 8, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft },
  pill: { alignSelf: "flex-start", height: 34, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  pillText: { fontFamily: fonts.bold, fontSize: 16, color: colors.darkBackground },
  footer: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft },
  save: { height: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
});
