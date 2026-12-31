import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Button } from "~/components/Button.tsx";
import { finishButtonLabel, finishHeadline, finishRound, finishWarning, type FinishItem } from "~/lib/finishRound.ts";
import { fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Top of Trip Home for the organizer and co-organizers (owner 2026-12-31): a round is official when THEY finish it, not
 * when the last card goes in. One box per round that is waiting: "All cards are in for Round N" and one button whose
 * label says what it finishes (Finish Round / Finish Round and Day / Finish Round, Day and Trip). Finishing locks the
 * round's results and pays out Predict. A round with a card still out shows here too when it is not the round being
 * played now (a card left open overnight): finishing it closes that card, after a warning that names who is out.
 */
export function TripFinishBox({ tripId, rounds, onFinished }: { tripId: string; rounds: FinishItem[]; onFinished: () => void }) {
  const colors = useTripColors();
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  if (!rounds.length) return null;
  const finish = async (item: FinishItem) => {
    setBusy(item.roundNumber); setMessage("");
    const problem = await finishRound(tripId, item);
    setBusy(null);
    if (problem) setMessage(problem);
    onFinished(); // either way: the list is read again, so a half-done finish shows what is left
  };
  const ask = (item: FinishItem) => Alert.alert(`${finishButtonLabel(item.step)}?`, finishWarning(item.roundNumber, item.step, item.waiting), [
    { text: "Cancel", style: "cancel" },
    { text: finishButtonLabel(item.step), style: item.waiting.length ? "destructive" : "default", onPress: () => void finish(item) },
  ]);
  return (
    <View style={[styles.box, { borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.08) }]} accessibilityRole="summary">
      {rounds.map((item) => <View key={item.roundNumber} style={styles.round}>
        <Text style={[styles.text, { color: colors.cream }]}>{finishHeadline(item.roundNumber, item.waiting)}</Text>
        <Button label={finishButtonLabel(item.step)} loading={busy === item.roundNumber} disabled={busy !== null} onPress={() => ask(item)} />
      </View>)}
      {!!message && <Text style={[styles.message, { color: colors.errorOnMaroon }]} accessibilityRole="alert">{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: gutter, marginTop: 12, padding: 16, gap: 16, borderWidth: 1, borderRadius: radius.card },
  round: { gap: 12 },
  text: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, textAlign: "center" },
  message: { fontFamily: fonts.regular, fontSize: 13, textAlign: "center" },
});
