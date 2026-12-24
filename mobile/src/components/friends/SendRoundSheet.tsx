import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { Text } from "~/components/Text.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchRow } from "~/components/Search.tsx";
import { showToast } from "~/components/Toast.tsx";
import { SEND_MAX } from "@/lib/platform/roundSend";
import type { DmSummary } from "@/lib/platform/directMessages";
import { matchesFriend } from "~/lib/friendsUi.ts";
import { apiGet, apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

/**
 * Send a round in Messages, the paper plane (docs/superpowers/specs/2026-12-24-send-round-in-app-design.md, owner 2026-12-24):
 * search on top, Recent (my chats, newest first), then Friends not already in Recent. Pick up to 20, then Send.
 * Opened inside the round sheet (iOS shows one pop-up at a time).
 */
type Person = { id: string; name: string; username: string | null; photoUrl: string | null };

export function SendRoundSheet({ onSend, onClose }: { onSend: (to: string[]) => Promise<boolean>; onClose: () => void }) {
  const [recent, setRecent] = useState<Person[] | null>(null);
  const [friends, setFriends] = useState<Person[] | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void apiJson<{ threads?: DmSummary[] }>("/api/app/messages?box=inbox").then((r) => {
      if (active) setRecent(r.ok ? (r.body.threads ?? []).map((t: DmSummary) => t.other) : []);
    });
    void apiGet<{ status: string; friends?: Person[] }>("/api/app/profile?view=friends").then((r) => {
      if (active) setFriends(r.ok && r.data.status === "ok" ? (r.data.friends ?? []).map((f) => ({ id: f.id, name: f.name, username: f.username ?? null, photoUrl: f.photoUrl ?? null })) : []);
    });
    return () => { active = false; };
  }, []);

  const words = query.trim();
  const sections = useMemo(() => {
    const inRecent = new Set((recent ?? []).map((p) => p.id));
    const keep = (p: Person) => !words || matchesFriend(p, words);
    return { recent: (recent ?? []).filter(keep), friends: (friends ?? []).filter((p) => !inRecent.has(p.id)).filter(keep) };
  }, [recent, friends, words]);
  const loading = recent === null || friends === null;

  const toggle = (id: string) => setPicked((now) => {
    if (now.includes(id)) return now.filter((p) => p !== id);
    if (now.length >= SEND_MAX) { showToast(`Up to ${SEND_MAX} at a time`); return now; }
    return [...now, id];
  });
  const send = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    const ok = await onSend(picked);
    setBusy(false);
    if (ok) onClose();
  };

  const row = (p: Person) => {
    const on = picked.includes(p.id);
    return <SearchRow key={p.id} title={p.name} subtitle={p.username ? `@${p.username}` : undefined} goldSubtitle person={{ name: p.name, photoUrl: p.photoUrl }}
      onPress={() => toggle(p.id)}
      end={<SymbolView name={on ? "checkmark.circle.fill" : "circle"} size={24} tintColor={on ? colors.goldBright : colors.searchFaint} />} />;
  };

  return (
    <SlideUp onClose={onClose}>
      <Text style={styles.title} accessibilityRole="header">Send to</Text>
      <View style={styles.search}><SearchBar value={query} onChange={setQuery} onCancel={query ? () => setQuery("") : undefined} placeholder="Search" /></View>
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {loading ? null : <>
          {sections.recent.length > 0 && <Text style={styles.section}>Recent</Text>}
          {sections.recent.map(row)}
          {sections.friends.length > 0 && <Text style={styles.section}>Friends</Text>}
          {sections.friends.map(row)}
          {!sections.recent.length && !sections.friends.length && <SearchNote>{words ? "No one by that name." : "No chats or friends yet."}</SearchNote>}
        </>}
      </ScrollView>
      <View style={styles.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !picked.length || busy, busy }} disabled={!picked.length || busy} onPress={() => void send()}
          style={({ pressed }) => [styles.send, (!picked.length || busy) && styles.sendOff, pressed && { opacity: 0.8 }]}>
          <Text style={styles.sendText}>{busy ? "Sending" : picked.length > 1 ? `Send to ${picked.length}` : "Send"}</Text>
        </Pressable>
      </View>
    </SlideUp>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: gutter, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  search: { paddingHorizontal: gutter, paddingTop: 10 },
  list: { paddingTop: 8, paddingBottom: 120 },
  section: { paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 4, fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  footer: { position: "absolute", left: gutter, right: gutter, bottom: 24 },
  send: { minHeight: minTap + 4, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.goldBright },
  sendOff: { opacity: 0.4 },
  sendText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
});
