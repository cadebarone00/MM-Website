import { useEffect, useState } from "react";
import { BackButton } from "~/components/BackButton.tsx";
import { router } from "expo-router";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { LIVE_SECTIONS, liveEventDetail, liveSection, type LiveEvent, type LiveSection } from "@/lib/platform/liveDirectory";
import { apiGet, apiRaw } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { showToast } from "~/components/Toast.tsx";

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
    <View style={styles.header}><BackButton onPress={() => router.back()} /><Text accessibilityRole="header" style={styles.title}>Balata Live</Text></View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput value={query} onChangeText={setQuery} maxLength={80} placeholder="Search trips, tournaments and leagues" placeholderTextColor={colors.wizardMuted} accessibilityLabel="Search trips, tournaments and leagues" style={styles.search} />
      {problem ? <Text accessibilityRole="alert" style={styles.text}>{problem}</Text> : !events ? <Text style={styles.text}>Loading…</Text> : !events.length ? <Text style={styles.text}>{query.trim() ? "No events match your search." : "No public events right now."}</Text> : <>
        <View style={styles.sections}>{sections.map(section => <Pressable key={section.name} accessibilityRole="tab" accessibilityState={{ selected: shown.name === section.name }} onPress={() => setPicked(section.name)} style={styles.section}><Text style={[styles.text, shown.name === section.name && styles.selected]}>{section.name} {section.events.length}</Text></Pressable>)}</View>
        {shown.events.length ? shown.events.map(event => <GoldBox key={`${event.kind}-${event.href}`} style={styles.row}><View style={styles.rowTop}><Text style={[styles.name, { flex: 1 }]}>{event.name}</Text>{event.kind === "trip" && <FollowPill code={event.href.slice(event.href.lastIndexOf("/") + 1)} />}</View><Text style={styles.text}>{liveEventDetail(event)}</Text></GoldBox>) : <Text style={styles.text}>No {shown.name.toLowerCase()} events.</Text>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}
/**
 * Follow / Following on a trip (owner 2026-12-16, project_specs.md "Balata Live — Follow"). Hidden on my own trip or before
 * it's switched on. Signed out or a failed follow shows a toast (owner 2026-12-22).
 */
type FollowState = { following: boolean; member: boolean; signedIn: boolean };
function FollowPill({ code }: { code: string }) {
  const [state, setState] = useState<FollowState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void apiRaw<{ ok: boolean } & FollowState>(`/api/watch/${code}/follow`).then(r => {
      if (!active) return;
      if (r.status === 200 && r.body?.ok) setState({ following: r.body.following, member: r.body.member, signedIn: r.body.signedIn !== false });
      // Not logged in on this phone: the pill still shows, and tapping it says to log in.
      else if (r.status === 401) setState({ following: false, member: false, signedIn: false });
    });
    return () => { active = false; };
  }, [code]);
  if (!state || state.member) return null;
  const toggle = async () => {
    if (!state.signedIn) { showToast("Log in to follow."); return; }
    setBusy(true);
    const r = await apiRaw<{ ok: boolean } & FollowState>(`/api/watch/${code}/follow`, { method: state.following ? "DELETE" : "POST" });
    setBusy(false);
    if (r.status === 200 && r.body?.ok) setState({ following: r.body.following, member: r.body.member, signedIn: true });
    else if (r.status === 401) { setState({ ...state, signedIn: false }); showToast("Log in to follow."); }
    else showToast(state.following ? "Couldn't unfollow. Try again." : "Couldn't follow. Try again.");
  };
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: state.following, busy }} disabled={busy} onPress={() => void toggle()}
    style={({ pressed }) => [styles.follow, state.following && styles.following, pressed && { opacity: 0.75 }]}>
    <Text style={[styles.followText, state.following && styles.followingText]}>{state.following ? "Following" : "Follow"}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  rowTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  follow: { minHeight: 36, paddingHorizontal: 16, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright },
  following: { backgroundColor: colors.goldBright },
  followText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  followingText: { color: colors.page },
  page: { flex: 1, backgroundColor: colors.darkBackground }, header: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, minHeight: 64 },
  back: { width: 44, height: 44, justifyContent: "center" }, backText: { color: colors.cream, fontSize: 36 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 24 },
  content: { padding: gutter, gap: 16 }, search: { minHeight: 48, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 14, color: colors.cream, fontFamily: fonts.regular },
  sections: { flexDirection: "row", gap: 16 }, section: { minHeight: 44, justifyContent: "center" }, text: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16 }, selected: { color: colors.goldBright },
  row: { padding: 16, borderColor: colors.wizardLine, borderWidth: 1, borderRadius: radius.card, gap: 4 }, name: { color: colors.cream, fontFamily: fonts.bold, fontSize: 18 },
});
