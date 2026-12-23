import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { HomeCompetitionSummary } from "@/lib/platform/homeCompetition";
import type { MomentumEvent } from "@/lib/platform/tripPush";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { CompetitionCard } from "./TripHome.tsx";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { FadeLine } from "./GoldBox.tsx";

export function TripCompetitionInfo({ summary, note, onClose }: { summary: HomeCompetitionSummary | null; note: string; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <TripAreaScreen title="Comp Info" onClose={onClose}><ScrollView contentContainerStyle={styles.content}>
    {summary ? <CompetitionCard summary={summary} /> : <Text style={styles.muted}>{note}</Text>}
  </ScrollView></TripAreaScreen>;
}

export function TripHighlights({ events, status, onClose }: { events: MomentumEvent[]; status: "loading" | "ready" | "error"; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <TripAreaScreen title="Highlights" onClose={onClose}><ScrollView contentContainerStyle={styles.content}>
    {status === "loading" ? <Text style={styles.muted}>Loading highlights…</Text> : status === "error" ? <Text style={styles.muted}>Highlights are unavailable right now.</Text> : !events.length ? <Text style={styles.muted}>No golf highlights yet.</Text> : events.map((event) => <View key={event.id} style={styles.event}>
      <Text style={styles.label}>ROUND {event.round_number}</Text><Text style={styles.title}>{event.title}</Text><Text style={styles.detail}>{event.detail}</Text><FadeLine style={styles.divider} />
    </View>)}
  </ScrollView></TripAreaScreen>;
}
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 48 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 16 },
  event: { paddingTop: 8 }, label: { color: colors.tripGold, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1 },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 20, marginTop: 4 }, detail: { color: colors.boardInk, fontFamily: fonts.regular, fontSize: 16, marginTop: 3 }, divider: { marginVertical: 16 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
