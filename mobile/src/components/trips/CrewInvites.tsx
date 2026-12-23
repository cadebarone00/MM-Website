import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import type { FriendInviteList } from "@/lib/platform/eventInvites";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchRow } from "~/components/Search.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { colors, fonts, lift } from "~/lib/theme.ts";

export type InvitePick = { id: string; name: string; username: string | null; photoUrl?: string | null };
type Person = { id: string; name: string; username: string | null; photoUrl?: string | null };
type State = "none" | "sending" | "invited" | "joined";

/**
 * Invite your friends in the app (owner 2026-12-15): under the trip link, a search bar (friends or any @username) and
 * Suggested = my friends, each row like the Friends list with an Invite button. Sends the normal trip invite (Messages card, Activity, notification).
 * Trip builder (owner 2026-12-20): there's no trip yet, so `picks` / `onPicks` hold who to invite; Create Trip sends them.
 */
export function CrewInvites({ tripId, picks, onPicks }: { tripId: string; picks?: undefined; onPicks?: undefined } | { tripId?: undefined; picks: InvitePick[]; onPicks: (picks: InvitePick[]) => void }) {
  const [friends, setFriends] = useState<Person[] | null>(null);
  const [state, setState] = useState<Record<string, State>>({});
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tripId) {
      void apiGet<{ friends?: Person[] }>("/api/app/profile?view=friends").then((reply) =>
        setFriends(reply.ok ? (reply.data.friends ?? []).map(({ id, name, username, photoUrl }) => ({ id, name, username, photoUrl })) : []));
      return;
    }
    void apiJson<{ list?: FriendInviteList }>(`/api/app/invites/friends?kind=trip&id=${encodeURIComponent(tripId)}`).then((reply) => {
      const list = reply.ok ? reply.body.list?.friends ?? [] : [];
      setFriends(list);
      setState((s) => ({ ...Object.fromEntries(list.filter((f) => f.status !== "none").map((f) => [f.id, f.status as State])), ...s }));
    });
  }, [tripId]);

  const words = query.trim();
  useEffect(() => {
    if (words.replace(/^@/, "").length < 2) { setFound(null); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiJson<{ accounts?: Person[] }>(`/api/account/search?q=${encodeURIComponent(words.replace(/^@/, ""))}`, { signal: controller.signal })
        .then((reply) => { if (!controller.signal.aborted) setFound(reply.ok ? reply.body.accounts ?? [] : []); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words]);

  async function invite(person: Person) {
    if (picks) {
      Haptics.selectionAsync().catch(() => {});
      onPicks(picks.some((p) => p.id === person.id) ? picks.filter((p) => p.id !== person.id) : [...picks, { id: person.id, name: person.name, username: person.username, photoUrl: person.photoUrl }]);
      return;
    }
    if (state[person.id] && state[person.id] !== "none") return;
    Haptics.selectionAsync().catch(() => {});
    setError(null);
    setState((s) => ({ ...s, [person.id]: "sending" }));
    // The normal trip invite: Messages card + Activity invite + notification (invite_friend; trips allow any player).
    const reply = await apiJson("/api/app/invites/friends", { method: "POST", body: { kind: "trip", id: tripId, friend: person.id } });
    const already = !reply.ok && /already/i.test(reply.error ?? "");
    setState((s) => ({ ...s, [person.id]: reply.ok || already ? "invited" : "none" }));
    if (!reply.ok && !already) setError(reply.error || "Couldn't send. Try again.");
  }

  const match = (p: Person) => {
    const w = words.replace(/^@/, "").toLowerCase();
    return !w || p.name.toLowerCase().includes(w) || (p.username ?? "").toLowerCase().includes(w);
  };
  // Someone picked who isn't a friend stays in the list, so they can be taken off again.
  const known = [...(picks ?? []).filter((p) => !(friends ?? []).some((f) => f.id === p.id)), ...(friends ?? [])];
  const shownFriends = known.filter(match);
  const friendIds = new Set(known.map((f) => f.id));
  const others = (found ?? []).filter((p) => !friendIds.has(p.id));

  const row = (p: Person) => {
    const picked = !!picks?.some((x) => x.id === p.id);
    const s = state[p.id] ?? "none";
    return <LiftedBox key={p.id} style={styles.card} contentStyle={styles.cardContent}>
      <SearchRow compact goldSubtitle title={p.name} subtitle={p.username ? `@${p.username}` : undefined} person={{ name: p.name, photoUrl: p.photoUrl }}
        end={picked ? <Pressable accessibilityRole="button" accessibilityLabel={`Don't invite ${p.name}`} onPress={() => void invite(p)} hitSlop={6}><Text style={styles.done}>Invited</Text></Pressable>
          : s === "none" ? <Pressable accessibilityRole="button" accessibilityLabel={`Invite ${p.name}`} onPress={() => void invite(p)} hitSlop={6} style={styles.invite}>
          <LinearGradient pointerEvents="none" colors={[colors.control, colors.raised]} style={StyleSheet.absoluteFill} />
          <Text style={styles.inviteText}>Invite</Text>
        </Pressable>
          : s === "sending" ? <View style={styles.invite}><ActivityIndicator size="small" color={colors.cream} /></View>
          : <Text style={styles.done}>{s === "joined" ? "Joined" : "Invited"}</Text>} />
    </LiftedBox>;
  };

  return <View style={styles.wrap}>
    <SearchBar value={query} onChange={setQuery} onCancel={query ? () => setQuery("") : undefined} placeholder="Search friends or @username" />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <ScrollView style={styles.list} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {!words && <Text style={styles.heading}>Suggested</Text>}
      {friends === null ? <SearchNote>Loading your friends…</SearchNote> : shownFriends.map(row)}
      {friends !== null && !words && !known.length && <SearchNote>No friends yet. Search by @username.</SearchNote>}
      {words && others.length > 0 && <Text style={styles.heading}>Players</Text>}
      {others.map(row)}
      {words && found !== null && !shownFriends.length && !others.length && <SearchNote>{`No golfers match “${words}”.`}</SearchNote>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignSelf: "stretch", gap: 10 },
  list: { flex: 1 },
  content: { gap: 8, paddingBottom: 12 },
  heading: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.6, textTransform: "uppercase", color: colors.goldBright, marginTop: 4 },
  card: { alignSelf: "stretch" },
  cardContent: { paddingHorizontal: 12 },
  invite: { minWidth: 72, height: 32, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, backgroundColor: colors.control, ...lift.tightShadow },
  inviteText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  done: { minWidth: 72, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: colors.searchMuted },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.errorOnMaroon },
});
