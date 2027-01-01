import { useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";
import { delayLabel, type RoundDelay } from "@/lib/platform/tripScoring";
import { apiRaw } from "~/lib/api.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { showToast } from "~/components/Toast.tsx";

/**
 * A round's settings wheel (project_specs.md "Round Moments" -> Step 5a/5b, owner 2026-12-16/17), beside the round's
 * Turn On / End button on its page in Trip Settings → Trip Control. For the organizer and co-organizers.
 * - Rain / Frost / Other delay (type a reason), or Resume Play while one is on. Tee times don't move; scores can still go in.
 * - Restart Round, once it is on (Restart the round / Delete completely, each with "Are you sure?").
 *
 * Owner 2027-01-01: starting and ending a round, a day and the trip comp are the timeline's own steps in Trip Control
 * (the server checks each one, lib/platform/tripFlow.ts), so they are not in this pop-up. "End Round Early" is gone: a
 * round ends only when every card in it is in.
 */
export function LiveRoundSettings({ tripId, round, delay, onChanged, onOpenSchedule, started = true }: {
  tripId: string; round: number; delay: RoundDelay | null; onChanged: () => void;
  /** The round has been turned on (before that only the delays are offered). */ started?: boolean;
  /** Delete completely: after the round is cleared, the ☰ Golf Schedule opens to delete it there. */ onOpenSchedule?: () => void;
}) {
  const colors = useTripColors();
  const [busy, setBusy] = useState(false);
  const post = async (route: "delay" | "round-control", body: Record<string, unknown>): Promise<boolean> => {
    setBusy(true);
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/${route}`, { method: "POST", body: { roundNumber: round, ...body } });
    setBusy(false);
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return true;
    showToast(`Couldn't save that. ${reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again."}`);
    return false;
  };
  const send = async (body: Record<string, unknown>) => { if (await post("delay", body)) onChanged(); };
  const other = () => {
    if (Platform.OS !== "ios") return void send({ kind: "other", reason: null });
    Alert.prompt("Other Delay", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Start Delay", onPress: (text?: string) => { const reason = text?.trim(); if (reason) void send({ kind: "other", reason: reason.slice(0, 80) }); } },
    ], "plain-text", "", "default");
  };
  const restart = () => Alert.alert(`Restart Round ${round}?`, "Restart the round: scores are cleared and it goes back to not live (tee times and settings stay).\n\nDelete completely: cleared, then removed from the schedule.", [
    { text: "Restart the round", onPress: () => Alert.alert("Are you sure?", `Every score in Round ${round} will be cleared. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Restart", style: "destructive", onPress: () => void (async () => { if (await post("round-control", { action: "restart" })) onChanged(); })() },
    ]) },
    ...(onOpenSchedule ? [{ text: "Delete completely", style: "destructive" as const, onPress: () => Alert.alert("Are you sure?", `Round ${round} and every score in it will be cleared, then you delete it in Golf Schedule. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Clear and delete", style: "destructive", onPress: () => void (async () => { if (await post("round-control", { action: "restart" })) { onChanged(); onOpenSchedule(); } })() },
    ]) }] : []),
    { text: "Cancel", style: "cancel" },
  ]);
  const open = () => Alert.alert(delay ? `Play Suspended: ${delayLabel(delay)}` : started ? `Live Round ${round}` : `Round ${round}`, undefined, [
    ...(delay ? [{ text: "Resume Play", onPress: () => void send({ resume: true }) }] : [
      { text: "Rain Delay", onPress: () => void send({ kind: "rain" }) },
      { text: "Frost Delay", onPress: () => void send({ kind: "frost" }) },
      { text: "Other Delay", onPress: other },
    ]),
    ...(started ? [{ text: "Restart Round", style: "destructive" as const, onPress: restart }] : []),
    { text: "Cancel", style: "cancel" as const },
  ]);

  return <Pressable accessibilityRole="button" accessibilityLabel={`Round ${round} settings`} accessibilityState={{ busy }} disabled={busy} onPress={open} hitSlop={8} style={styles.gear}>
    {busy ? <ActivityIndicator color={colors.tripGold} /> : <SymbolView name="gearshape.fill" size={20} tintColor={colors.tripGold} />}
  </Pressable>;
}

const styles = StyleSheet.create({ gear: { width: 36, height: 36, alignItems: "center", justifyContent: "center" } });
