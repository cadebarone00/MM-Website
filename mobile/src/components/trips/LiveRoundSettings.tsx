import { useState } from "react";
import * as Crypto from "expo-crypto";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { delayLabel, type RoundDelay } from "@/lib/platform/tripScoring";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { MATCH_GLASS_CORNER } from "~/components/trips/TripGolf.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Live Round settings (project_specs.md "Round Moments" -> Step 5a, owner 2026-12-16/17): a second, smaller glass box
 * under the Home golf box, only for the organizer and co-organizers, while their round is turned on. Rain / Frost /
 * Other delay (type a reason), then Resume play while one is on. Tee times don't move; scores can still be entered.
 * Step 5b: End round early (Count it as is / Don't count it / Cancel) and Restart round (Restart the round / Delete
 * completely, each with "Are you sure?").
 */
export function LiveRoundSettings({ tripId, round, delay, onChanged, slotKey = null, onOpenSchedule }: {
  tripId: string; round: number; delay: RoundDelay | null; onChanged: () => void;
  /** The round's slot in Trip Settings (compRounds / endedEarly are saved by it); null = unknown (those two are hidden). */ slotKey?: string | null;
  /** Delete completely: after the round is cleared, the ☰ Golf Schedule opens to delete it there. */ onOpenSchedule?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [busy, setBusy] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [reason, setReason] = useState("");

  const send = async (key: string, body: Record<string, unknown>) => {
    setBusy(key);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/delay`, { method: "POST", body: { roundNumber: round, ...body } });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) { setTyping(false); setReason(""); onChanged(); }
    else Alert.alert("Couldn't save that", reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again.");
  };
  const control = async (key: string, action: "restart" | "endEarly"): Promise<boolean> => {
    setBusy(key);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber: round, action } });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return true;
    Alert.alert("Couldn't save that", reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again.");
    return false;
  };
  /** One Trip Settings record entry for this round (compRounds / endedEarly), saved on the latest settings. */
  const setFlag = async (field: "compRounds" | "endedEarly", on: boolean): Promise<boolean> => {
    if (!slotKey) return false;
    const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
    const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
    if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) { Alert.alert("Couldn't save that", "Try again."); return false; }
    const values = { ...latest.body.values, [field]: { ...((latest.body.values[field] as Record<string, boolean> | undefined) ?? {}), [slotKey]: on } };
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
    if (reply.status === 200 && reply.body?.ok) return true;
    Alert.alert("Couldn't save that", reply.body?.error || "Try again.");
    return false;
  };
  const endEarly = () => Alert.alert(`End Round ${round} early?`, "Count it as is: every card closes as it stands; whoever is ahead wins each match, level = halved.\n\nDon't count it: the round leaves the competition; scores stay for stats.", [
    { text: "Count it as is", onPress: () => void (async () => { if (await setFlag("endedEarly", true) && await control("end", "endEarly")) onChanged(); })() },
    { text: "Don't count it", style: "destructive", onPress: () => void (async () => { setBusy("end"); const ok = await setFlag("compRounds", false); setBusy(null); if (ok) onChanged(); })() },
    { text: "Cancel", style: "cancel" },
  ]);
  const restart = () => Alert.alert(`Restart Round ${round}?`, "Restart the round: scores are cleared and it goes back to not live (tee times and settings stay).\n\nDelete completely: cleared, then removed from the schedule.", [
    { text: "Restart the round", onPress: () => Alert.alert("Are you sure?", `Every score in Round ${round} will be cleared. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Restart", style: "destructive", onPress: () => void (async () => { if (await control("restart", "restart")) onChanged(); })() },
    ]) },
    ...(onOpenSchedule ? [{ text: "Delete completely", style: "destructive" as const, onPress: () => Alert.alert("Are you sure?", `Round ${round} and every score in it will be cleared, then you delete it in Golf Schedule. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Clear and delete", style: "destructive", onPress: () => void (async () => { if (await control("restart", "restart")) { onChanged(); onOpenSchedule(); } })() },
    ]) }] : []),
    { text: "Cancel", style: "cancel" },
  ]);
  const since = delay ? new Date(delay.since).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";

  return <LiftedBox glass corner={MATCH_GLASS_CORNER} contentStyle={styles.inside}>
    <Text style={styles.label}>{`LIVE ROUND ${round} SETTINGS`}</Text>
    {delay ? <>
      <Text style={styles.state} accessibilityLiveRegion="polite">{`Play suspended: ${delayLabel(delay)}`}</Text>
      <Text style={styles.note}>{`Since ${since}. Tee times stay the same; scores can still go in.`}</Text>
      <Chip label="Resume play" strong busy={busy === "resume"} onPress={() => void send("resume", { resume: true })} />
    </> : typing ? <>
      <TextInput value={reason} onChangeText={setReason} placeholder="Reason, e.g. course backed up" placeholderTextColor={colors.tripLabel}
        maxLength={80} autoFocus style={styles.input} accessibilityLabel="Reason for the delay" returnKeyType="done"
        onSubmitEditing={() => { if (reason.trim()) void send("other", { kind: "other", reason: reason.trim() }); }} />
      <View style={styles.row}>
        <Chip label="Cancel" onPress={() => { setTyping(false); setReason(""); }} />
        <Chip label="Start delay" strong busy={busy === "other"} disabled={!reason.trim()} onPress={() => void send("other", { kind: "other", reason: reason.trim() })} />
      </View>
    </> : <>
      <Text style={styles.note}>Put the round on hold. Everyone sees "Play suspended" and gets one notification.</Text>
      <View style={styles.row}>
        <Chip label="Rain delay" busy={busy === "rain"} onPress={() => void send("rain", { kind: "rain" })} />
        <Chip label="Frost delay" busy={busy === "frost"} onPress={() => void send("frost", { kind: "frost" })} />
        <Chip label="Other delay" onPress={() => setTyping(true)} />
      </View>
    </>}
    {!typing && <View style={styles.row}>
      {slotKey && <Chip label="End round early" busy={busy === "end"} onPress={endEarly} />}
      <Chip label="Restart round" busy={busy === "restart"} onPress={restart} />
    </View>}
  </LiftedBox>;
}

function Chip({ label, onPress, strong = false, busy = false, disabled = false }: { label: string; onPress: () => void; strong?: boolean; busy?: boolean; disabled?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled }} disabled={busy || disabled} onPress={onPress}
    style={({ pressed }) => [styles.chip, strong && styles.chipStrong, (pressed || disabled) && { opacity: 0.6 }]}>
    {busy ? <ActivityIndicator color={strong ? colors.maroon900 : colors.tripGold} /> : <Text style={[styles.chipText, strong && styles.chipTextStrong]}>{label}</Text>}
  </Pressable>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  inside: { paddingHorizontal: 16, paddingVertical: 14, gap: 10 },
  label: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: colors.tripGold },
  state: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripLabel },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: minTap, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripBorder, alignItems: "center", justifyContent: "center", flexGrow: 1 },
  chipStrong: { backgroundColor: colors.tripGold, borderColor: colors.tripGold },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  chipTextStrong: { fontFamily: fonts.bold, color: colors.maroon900 },
  input: { minHeight: minTap, borderRadius: 12, borderWidth: 1, borderColor: colors.tripBorder, paddingHorizontal: 12, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
