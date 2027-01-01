import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Button } from "~/components/Button.tsx";
import { fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Top of Trip Home for the organizer and co-organizers (owner 2026-12-31): a round is official when THEY end it, not when
 * the last card goes in. So when every card of a round is in, this says so.
 *
 * Owner 2027-01-01: it only points the way. Ending a round, a day and the trip comp all happen in Trip Settings → Trip
 * Control, in order (the server checks each step), so the one button here opens Trip Control.
 */
export function TripFinishBox({ rounds, onOpen }: { /** Round numbers whose cards are all in and that the organizer has not ended. */ rounds: number[]; onOpen: () => void }) {
  const colors = useTripColors();
  if (!rounds.length) return null;
  const text = rounds.length === 1 ? `All cards are in for Round ${rounds[0]}` : `All cards are in for Rounds ${rounds.slice(0, -1).join(", ")} and ${rounds[rounds.length - 1]}`;
  return (
    <View style={[styles.box, { borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.08) }]} accessibilityRole="summary">
      <Text style={[styles.text, { color: colors.cream }]}>{text}</Text>
      <Button label="Open Trip Control" onPress={onOpen} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: gutter, marginTop: 12, padding: 16, gap: 12, borderWidth: 1, borderRadius: radius.card },
  text: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, textAlign: "center" },
});
