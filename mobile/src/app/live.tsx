import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { LIVE_SECTIONS, liveEventDetail, liveSection, type LiveEvent, type LiveSection } from "@/lib/platform/liveDirectory";
import { apiGet } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";

export default function Live() {
  useLightStatusBar();
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<LiveEvent[] | null>(null);
  const [problem, setProblem] = useState("");
  const [picked, setPicked] = useState<LiveSection | null>(null);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { void apiGet<{ events: LiveEvent[] }>(`/api/app/live?q=${encodeURIComponent(query.trim())}`).then(reply => {
      if (!active) return;
      if (reply.ok) { setEvents(reply.data.events); setProblem(""); }
      else { setEvents(null); setProblem(reply.error); }
    }); }, query ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);
  const today = new Date().toLocaleDateString("en-CA");
  const sections = LIVE_SECTIONS.map(name => ({ name, events: (events ?? []).filter(event => liveSection(event, today) === name) }));
  const shown = sections.find(section => section.name === picked) ?? sections.find(section => section.events.length) ?? sections[0];
  return <SafeAreaView style={styles.page} edges={["top"]}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text accessibilityRole="header" style={styles.title}>Balata Live</Text></View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput value={query} onChangeText={setQuery} maxLength={80} placeholder="Search trips, tournaments and leagues" placeholderTextColor={colors.wizardMuted} accessibilityLabel="Search trips, tournaments and leagues" style={styles.search} />
      {problem ? <Text accessibilityRole="alert" style={styles.text}>{problem}</Text> : !events ? <Text style={styles.text}>Loading…</Text> : !events.length ? <Text style={styles.text}>{query.trim() ? "No events match your search." : "No public events right now."}</Text> : <>
        <View style={styles.sections}>{sections.map(section => <Pressable key={section.name} accessibilityRole="tab" accessibilityState={{ selected: shown.name === section.name }} onPress={() => setPicked(section.name)} style={styles.section}><Text style={[styles.text, shown.name === section.name && styles.selected]}>{section.name} {section.events.length}</Text></Pressable>)}</View>
        {shown.events.length ? shown.events.map(event => <GoldBox key={`${event.kind}-${event.href}`} style={styles.row}><Text style={styles.name}>{event.name}</Text><Text style={styles.text}>{liveEventDetail(event)}</Text></GoldBox>) : <Text style={styles.text}>No {shown.name.toLowerCase()} events.</Text>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground }, header: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, minHeight: 64 },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 24 },
  content: { padding: gutter, gap: 16 }, search: { minHeight: 48, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, color: colors.cream, fontFamily: fonts.regular },
  sections: { flexDirection: "row", gap: 16 }, section: { minHeight: 44, justifyContent: "center" }, text: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, selected: { color: colors.goldBright },
  row: { padding: 16, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: 16, gap: 4 }, name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 18 },
});
