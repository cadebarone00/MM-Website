import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Button } from "~/components/Button.tsx";
import { apiRaw } from "~/lib/api.ts";
import { fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Top of Trip Home for the player the organizer asked to take over (Penalty Area, owner 2026-12-24,
 * supabase/trip_handoff.sql). Accept = they run the trip now; either answer reloads the trip.
 */
export function TripHandoffBox({ tripId, fromName, onAnswered }: { tripId: string; fromName: string; onAnswered: () => void }) {
  const colors = useTripColors();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const answer = async (accept: boolean) => {
    setBusy(true); setMessage("");
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${tripId}/handoff`, { method: "PATCH", body: { accept } });
    setBusy(false);
    // 409 = no longer open (the database cleared it): reload so the box goes away.
    if ((r.status === 200 && r.body?.ok) || r.status === 409) onAnswered();
    else setMessage(r.status === 0 ? "You're offline. Nothing changed." : r.body?.error ?? "That didn't save. Try again.");
  };
  return (
    <View style={[styles.box, { borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.08) }]} accessibilityRole="summary">
      <Text style={[styles.text, { color: colors.cream }]}>{fromName} asked you to take over this trip.</Text>
      <View style={styles.buttons}>
        <Button label="Accept" disabled={busy} onPress={() => void answer(true)} style={styles.button} />
        <Button label="Decline" variant="glass" disabled={busy} onPress={() => void answer(false)} style={styles.button} />
      </View>
      {!!message && <Text style={[styles.message, { color: colors.errorOnMaroon }]} accessibilityRole="alert">{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: gutter, marginTop: 12, padding: 16, gap: 12, borderWidth: 1, borderRadius: radius.card },
  text: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, textAlign: "center" },
  buttons: { flexDirection: "row", gap: 10 },
  button: { flex: 1 },
  message: { fontFamily: fonts.regular, fontSize: 13, textAlign: "center" },
});
