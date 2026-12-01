import { StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import type { HomeCompetitionSummary } from "@/lib/platform/homeCompetition";
import type { MomentumEvent } from "@/lib/platform/tripPush";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { CompetitionCard } from "./TripHome.tsx";
import { TripAreaScreen } from "./TripAreaScreen.tsx";
import { FadeLine } from "./GoldBox.tsx";

export function TripCompetitionInfo({ summary, note, onClose }: { summary: HomeCompetitionSummary | null; note: string; onClose: () => void }) {
  return <TripAreaScreen title="Comp Info" onClose={onClose}><ScrollView contentContainerStyle={styles.content}>
    {summary ? <CompetitionCard summary={summary} /> : <Text style={styles.muted}>{note}</Text>}
  </ScrollView></TripAreaScreen>;
}

export function TripHighlights({ events, status, onClose }: { events: MomentumEvent[]; status: "loading" | "ready" | "error"; onClose: () => void }) {
  return <TripAreaScreen title="Highlights" onClose={onClose}><ScrollView contentContainerStyle={styles.content}>
    {status === "loading" ? <Text style={styles.muted}>Loading highlights…</Text> : status === "error" ? <Text style={styles.muted}>Highlights are unavailable right now.</Text> : !events.length ? <Text style={styles.muted}>No golf highlights yet.</Text> : events.map((event) => <View key={event.id} style={styles.event}>
      <Text style={styles.label}>ROUND {event.round_number}</Text><Text style={styles.title}>{event.title}</Text><Text style={styles.detail}>{event.detail}</Text><FadeLine style={styles.divider} />
    </View>)}
  </ScrollView></TripAreaScreen>;
}
const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 48 }, muted: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 16 },
  event: { paddingTop: 8 }, label: { color: colors.tripGold, fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 1 },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 20, marginTop: 4 }, detail: { color: colors.boardInk, fontFamily: fonts.regular, fontSize: 16, marginTop: 3 }, divider: { marginVertical: 16 },
});
