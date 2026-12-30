import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors, fonts } from "~/lib/theme.ts";

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/**
 * Under a side's one shared score (Alternate Shot, Scramble, Chapman; owner 2026-12-30): who is keeping it, and Hand Over.
 * Only one player enters it. The others can take it over (a dead phone can't hand anything over).
 */
export function SideKeeper({ players, editorId, me, canChange, onPick }: {
  players: { id: string; name: string }[]; editorId: string; me: string;
  /** False once the card is in, or when a group scorekeeper enters everything. */ canChange: boolean; onPick: (playerId: string) => void;
}) {
  const mine = editorId === me, onSide = players.some((p) => p.id === me);
  const editor = first(players.find((p) => p.id === editorId)?.name ?? "Your scorekeeper");
  const choices = players.filter((p) => p.id !== editorId);
  const handOver = () => Alert.alert("Hand Over Scoring?", "They'll enter the score from here, and you'll be able to see it. Scores already in stay.",
    [...choices.map((p) => ({ text: first(p.name), onPress: () => onPick(p.id) })), { text: "Cancel", style: "cancel" as const }]);
  const takeOver = () => Alert.alert("Take Over Scoring?", `You'll enter your side's score instead of ${editor}. Scores already in stay.`,
    [{ text: "Take Over", onPress: () => onPick(me) }, { text: "Cancel", style: "cancel" }]);
  const button = canChange && choices.length > 0 && (mine || onSide);
  return <View style={styles.row}>
    <Text style={styles.text}>{mine ? "You're keeping your side's score." : `${editor} is keeping your side's score.`}</Text>
    {button && <Pressable accessibilityRole="button" hitSlop={8} onPress={mine ? handOver : takeOver}><Text style={styles.action}>{mine ? "Hand Over" : "Take Over"}</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  text: { flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.sheetInk },
  action: { fontFamily: fonts.semibold, fontSize: 15, color: colors.raised, paddingVertical: 10 },
});
