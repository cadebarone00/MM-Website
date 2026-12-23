import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import type { RoundPlayer } from "@/lib/platform/personalRound";
import { Avatar } from "~/components/Avatar.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { FriendListItem } from "~/lib/friends.ts";
import { guestName } from "~/lib/setupHelpers.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

type Person = { id: string; name: string; username: string | null; photoUrl?: string | null };

/** Friend-first selection for a Play lobby; sending remains the host's existing invitation action. */
export function InvitePicker({ taken, onClose, onInvite, onGuest, searchOnly = false }: { searchOnly?: boolean; taken: string[]; onClose: () => void; onInvite: (player: RoundPlayer, photo?: string | null) => Promise<boolean>; onGuest: (name: string) => void }) {
  const [mode, setMode] = useState<"friends" | "search">(searchOnly ? "search" : "friends");
  const [query, setQuery] = useState("");
  const [friends, setFriends] = useState<FriendListItem[] | null>(null);
  const [results, setResults] = useState<Person[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [selected, setSelected] = useState<Person | null>(null);
  const [busy, setBusy] = useState(false);
  const words = query.trim();
  useEffect(() => {
    let active = true;
    void apiGet<{ status: string; friends?: FriendListItem[] }>("/api/app/profile?view=friends").then(reply => {
      if (!active) return;
      if (!reply.ok) { setProblem(reply.error); setFriends([]); }
      else if (reply.data.status !== "ok") { setProblem("Could not load friends."); setFriends([]); }
      else setFriends(reply.data.friends ?? []);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (mode !== "search" || words.length < 2) { setResults(null); return; }
    setResults(null);
    const controller = new AbortController();
    const timer = setTimeout(() => { void apiJson<{ accounts?: Person[] }>(`/api/account/search?q=${encodeURIComponent(words)}`, { signal: controller.signal }).then(reply => {
      if (!reply.ok) { if (reply.code !== "aborted") setProblem(reply.error); return; }
      setProblem(null); setResults(reply.body.accounts ?? []);
    }); }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [mode, words]);
  const switchMode = (next: "friends" | "search") => { setMode(next); setQuery(""); setSelected(null); setProblem(null); Keyboard.dismiss(); };
  const people: Person[] = mode === "friends" ? (friends ?? []).filter(f => !words || `${f.name} ${f.username ?? ""}`.toLowerCase().includes(words.toLowerCase())) : (results ?? []);
  const available = people.filter(person => !taken.includes(person.id));
  const guest = mode === "search" ? guestName(query) : null;
  return <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
    <PageHeader title={mode === "friends" ? "Friends" : "Search Players"} back tone="dark" onBack={() => mode === "search" && !searchOnly ? switchMode("friends") : onClose()} />
    <View style={styles.body}>
      {!searchOnly && <Pressable accessibilityRole="button" onPress={() => switchMode(mode === "friends" ? "search" : "friends")} style={styles.switch}><Text style={styles.switchText}>{mode === "friends" ? "Search Players" : "Friends"}</Text></Pressable>}
      <SearchBar value={query} onChange={value => { setQuery(value); setSelected(null); }} placeholder={mode === "friends" ? "Search friends" : "Search players"} />
      {problem && <SearchProblem>{problem}</SearchProblem>}
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {mode === "friends" && friends === null ? <SearchNote>Loading friends…</SearchNote> : mode === "search" && words.length < 2 ? <SearchNote>Enter at least two letters to search players.</SearchNote> : mode === "search" && results === null && !problem ? <SearchNote>Searching…</SearchNote> : !available.length && !problem ? <SearchNote>{mode === "friends" ? "No available friends found. Search players to invite someone else." : "No available players found."}</SearchNote> : null}
        {available.map(person => <SearchRow key={person.id} title={person.name} subtitle={person.username ? `@${person.username}` : undefined} goldSubtitle person={{ name: person.name, photoUrl: person.photoUrl }} onPress={() => { Keyboard.dismiss(); setSelected(person); }} end={selected?.id === person.id ? <SymbolView name="checkmark.circle.fill" size={22} tintColor={colors.goldBright} /> : undefined} />)}
        {guest && <Pressable accessibilityRole="button" onPress={() => onGuest(guest)} style={styles.guest}><Avatar name={guest} size={32} /><Text style={styles.guestText}>{`Add “${guest}” as guest`}</Text></Pressable>}
      </ScrollView>
      {selected && <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy} style={[styles.invite, busy && { opacity: 0.6 }]} onPress={() => { setBusy(true); void onInvite({ name: selected.name, profileId: selected.id, handicap: null }, selected.photoUrl).finally(() => setBusy(false)); }}><Text style={styles.inviteText}>{busy ? "Sending…" : `Invite ${selected.name}`}</Text></Pressable>}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  body: { flex: 1, paddingHorizontal: gutter },
  list: { flex: 1 },
  switch: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 14, marginBottom: 8, borderRadius: 22, borderWidth: 1, borderColor: colors.avatarGold },
  switchText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  invite: { minHeight: 50, alignItems: "center", justifyContent: "center", backgroundColor: colors.goldBright, borderRadius: radius.control, marginVertical: 12 },
  inviteText: { fontFamily: fonts.bold, fontSize: 17, color: colors.page },
  guest: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  guestText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
});
