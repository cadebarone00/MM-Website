import { useState } from "react";
import * as Crypto from "expo-crypto";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";
import { delayLabel, type RoundDelay } from "@/lib/platform/tripScoring";
import { apiRaw } from "~/lib/api.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";
import { finishButtonLabel, finishRound, finishWarning, type FinishItem } from "~/lib/finishRound.ts";

/**
 * Live Round settings (project_specs.md "Round Moments" -> Step 5a/5b, owner 2026-12-16/17; a gear in Home's Round box
 * since 2026-12-20): only for the organizer and co-organizers, while their round is turned on. Rain / Frost / Other delay
 * (type a reason), or Resume Play while one is on; Finish Round (owner 2026-12-31: it took End Round Early's place. The
 * round becomes official, any card still out closes as it stands; or Don't count it / Cancel) and Restart
 * round (Restart the round / Delete completely, each with "Are you sure?"). Tee times don't move; scores can still go in.
 */
export function LiveRoundSettings({ tripId, round, delay, onChanged, slotKey = null, onOpenSchedule, started = true, turnOnNext = null, finish = null }: {
  tripId: string; round: number; delay: RoundDelay | null; onChanged: () => void;
  /** This round as it waits for the organizer's Finish Round: what finishing it finishes and whose card is still out. Null = not known yet (the old End Round Early is offered). */ finish?: FinishItem | null;
  /** Two rounds in one day (owner 2026-12-24): today's next round, not turned on yet. The organizer can turn it on while
   *  still playing this one; players get it once their own card for this round is in. Null = none. */ turnOnNext?: number | null;
  /** The round has been started (owner 2026-12-21: the gear shows all round day; before the start only the delays). */ started?: boolean;
  /** The round's slot in Trip Settings (compRounds / endedEarly are saved by it); null = unknown (those two are hidden). */ slotKey?: string | null;
  /** Delete completely: after the round is cleared, the ☰ Golf Schedule opens to delete it there. */ onOpenSchedule?: () => void;
}) {
  const colors = useTripColors();
  const [busy, setBusy] = useState<string | null>(null);
  const send = async (body: Record<string, unknown>) => {
    setBusy("delay");
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/delay`, { method: "POST", body: { roundNumber: round, ...body } });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) onChanged();
    else showToast(`Couldn't save that. ${reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again."}`);
  };
  const other = () => {
    if (Platform.OS !== "ios") return void send({ kind: "other", reason: null });
    Alert.prompt("Other Delay", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Start Delay", onPress: (text?: string) => { const reason = text?.trim(); if (reason) void send({ kind: "other", reason: reason.slice(0, 80) }); } },
    ], "plain-text", "", "default");
  };

  const control = async (key: string, action: "restart" | "endEarly"): Promise<boolean> => {
    setBusy(key);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber: round, action } });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return true;
    showToast(`Couldn't save that. ${reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again."}`);
    return false;
  };
  /** One Trip Settings record entry for this round (compRounds / endedEarly), saved on the latest settings. */
  const setFlag = async (field: "compRounds" | "endedEarly", on: boolean): Promise<boolean> => {
    if (!slotKey) return false;
    const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
    const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
    if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) { showToast("Couldn't save that. Try again."); return false; }
    const values = { ...latest.body.values, [field]: { ...((latest.body.values[field] as Record<string, boolean> | undefined) ?? {}), [slotKey]: on } };
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
    if (reply.status === 200 && reply.body?.ok) return true;
    showToast(`Couldn't save that. ${reply.body?.error || "Try again."}`);
    return false;
  };
  const endEarly = () => Alert.alert(`End Round ${round} early?`, "Count it as is: every card closes as it stands; whoever is ahead wins each match, level = halved.\n\nDon't count it: the round leaves the competition; scores stay for stats.", [
    { text: "Count it as is", onPress: () => void (async () => { if (await setFlag("endedEarly", true) && await control("end", "endEarly")) onChanged(); })() },
    { text: "Don't count it", style: "destructive", onPress: () => void (async () => { setBusy("end"); const ok = await setFlag("compRounds", false); setBusy(null); if (ok) onChanged(); })() },
    { text: "Cancel", style: "cancel" },
  ]);
  /** Finish Round (owner 2026-12-31): official from here; a card still out closes as it stands, after a warning naming who. */
  const finishNow = (item: FinishItem) => Alert.alert(`${finishButtonLabel(item.step)}?`, `${finishWarning(round, item.step, item.waiting)}

Don't count it: the round leaves the competition; scores stay for stats.`, [
    { text: finishButtonLabel(item.step), onPress: () => void (async () => { setBusy("end"); const problem = await finishRound(tripId, item); setBusy(null); if (problem) showToast(problem); onChanged(); })() },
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

  const turnOn = async (next: number) => {
    setBusy("turnOn");
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/start`, { method: "POST", body: { roundNumber: next, turnOn: true } });
    setBusy(null);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) { showToast(`Round ${next} is on`); onChanged(); }
    else showToast(`Couldn't turn on Round ${next}. ${reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again."}`);
  };

  const open = () => Alert.alert(delay ? `Play Suspended: ${delayLabel(delay)}` : started ? `Live Round ${round}` : `Round ${round}`, undefined, [
    ...(delay ? [{ text: "Resume Play", onPress: () => void send({ resume: true }) }] : [
      { text: "Rain Delay", onPress: () => void send({ kind: "rain" }) },
      { text: "Frost Delay", onPress: () => void send({ kind: "frost" }) },
      { text: "Other Delay", onPress: other },
    ]),
    ...(turnOnNext ? [{ text: `Turn On Round ${turnOnNext}`, onPress: () => void turnOn(turnOnNext) }] : []),
    ...(started && finish ? [{ text: finishButtonLabel(finish.step), onPress: () => finishNow(finish) }] : started && slotKey ? [{ text: "End Round Early", onPress: endEarly }] : []),
    ...(started ? [{ text: "Restart Round", style: "destructive" as const, onPress: restart }] : []),
    { text: "Cancel", style: "cancel" as const },
  ]);

  return <Pressable accessibilityRole="button" accessibilityLabel={`Round ${round} settings`} accessibilityState={{ busy: !!busy }} disabled={!!busy} onPress={open} hitSlop={8} style={styles.gear}>
    {busy ? <ActivityIndicator color={colors.tripGold} /> : <SymbolView name="gearshape.fill" size={20} tintColor={colors.tripGold} />}
  </Pressable>;
}

const styles = StyleSheet.create({ gear: { width: 36, height: 36, alignItems: "center", justifyContent: "center" } });
