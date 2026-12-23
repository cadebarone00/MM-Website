import { useEffect, useState } from "react";
import { BackButton } from "~/components/BackButton.tsx";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { LIVE_SECTIONS, liveEventDetail, liveSection, type LiveEvent, type LiveSection } from "@/lib/platform/liveDirectory";
import { apiGet } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { FollowPill } from "~/components/live/FollowPill.tsx";

/** The watch code at the end of an event's Balata Live link ("/balata-live/WABC12" → "WABC12"). */
const codeOf = (event: LiveEvent) => event.href.slice(event.href.lastIndexOf("/") + 1);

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
  // Tap a row (owner 2026-12-22): the event opens inside the app, read only (app/live/[code].tsx).
  const open = (event: LiveEvent) => router.push({ pathname: "/live/[code]", params: { code: codeOf(event), name: event.name } });
  return <SafeAreaView style={styles.page} edges={["top"]}>
    <View style={styles.header}><BackButton onPress={() => router.back()} /><Text accessibilityRole="header" style={styles.title}>Balata Live</Text></View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput value={query} onChangeText={setQuery} maxLength={80} placeholder="Search trips, tournaments and leagues" placeholderTextColor={colors.wizardMuted} accessibilityLabel="Search trips, tournaments and leagues" style={styles.search} />
      {problem ? <Text accessibilityRole="alert" style={styles.text}>{problem}</Text> : !events ? <Text style={styles.text}>Loading…</Text> : !events.length ? <Text style={styles.text}>{query.trim() ? "No events match your search." : "No public events right now."}</Text> : <>
        <View style={styles.sections}>{sections.map(section => <Pressable key={section.name} accessibilityRole="tab" accessibilityState={{ selected: shown.name === section.name }} onPress={() => setPicked(section.name)} style={styles.section}><Text style={[styles.text, shown.name === section.name && styles.selected]}>{section.name} {section.events.length}</Text></Pressable>)}</View>
        {shown.events.length ? shown.events.map(event => <Pressable key={`${event.kind}-${event.href}`} accessibilityRole="button" accessibilityLabel={`${event.name}. ${liveEventDetail(event)}`} accessibilityHint="Opens the event" onPress={() => open(event)}>
          {({ pressed }) => <GoldBox style={[styles.row, pressed && styles.rowPressed]}>
            <View style={styles.rowTop}>
              <View style={styles.rowWords}><Text style={styles.name}>{event.name}</Text><Text style={styles.text}>{liveEventDetail(event)}</Text></View>
              {event.kind === "trip" && <FollowPill code={codeOf(event)} />}
              <SymbolView name="chevron.right" size={15} weight="semibold" tintColor={withAlpha(colors.cream, 0.6)} />
            </View>
          </GoldBox>}
        </Pressable>) : <Text style={styles.text}>No {shown.name.toLowerCase()} events.</Text>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  rowTop: { flexDirection: "row", alignItems: "center", gap: 12 }, rowWords: { flex: 1, gap: 4 },
  page: { flex: 1, backgroundColor: colors.darkBackground }, header: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, minHeight: 64 },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 24 },
  content: { padding: gutter, gap: 16 }, search: { minHeight: 48, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 14, color: colors.cream, fontFamily: fonts.regular },
  sections: { flexDirection: "row", gap: 16 }, section: { minHeight: 44, justifyContent: "center" }, text: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, selected: { color: colors.goldBright },
  row: { padding: 16, minHeight: 64, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: radius.card, justifyContent: "center" }, rowPressed: { opacity: 0.75 },
  name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 18 },
});
