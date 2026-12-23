import { useCallback, useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { RowFriendButton } from "~/components/profile/FriendButtons.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { apiJson } from "~/lib/api.ts";
import { answerRequest, befriend, type FriendRequest, type GolferResult, type Relation } from "~/lib/friends.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { useRecents } from "~/lib/useRecents.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

type Recent = { id: string; name: string; username: string | null; photoUrl: string | null; isPrivate: boolean };
const isRecent = (v: unknown): v is Recent => typeof (v as Recent | null)?.id === "string" && typeof (v as Recent | null)?.name === "string";

/**
 * Search golfers (website ProfileSearch, Instagram-style; project_specs.md "Expo app Step 3", part 3c). Search only since
 * 2026-12-06: friend requests and Recent, then results after 2+ letters. My Friends and Suggested moved to their own
 * page (/profile/friends, spec 2026-12-06 friends live rounds); old ?tab=friends|suggested links go there.
 */
export default function ProfileSearch() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GolferResult[] | null>(null);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { recents, remember, forget } = useRecents("maroon-search-recent-v1", isRecent);
  const words = query.trim();
  const typing = words.length >= 2;

  useEffect(() => {
    if (params.tab === "friends" || params.tab === "suggested") router.replace({ pathname: "/profile/friends", params: { tab: params.tab } });
  }, [params.tab]);

  useEffect(() => {
    apiJson<{ incoming?: FriendRequest[] }>("/api/profile/friends?requests=1").then((r) => { if (r.ok) setIncoming(r.body.incoming ?? []); });
  }, []);

  useEffect(() => {
    if (!typing) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const reply = await apiJson<{ golfers?: GolferResult[] }>(`/api/profile/search?q=${encodeURIComponent(words)}`, { signal: controller.signal });
      if (!reply.ok && reply.code === "aborted") return;
      if (reply.ok) { setResults(reply.body.golfers ?? []); setProblem(null); } else setProblem(reply.error);
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [words, typing]);

  const setRelation = useCallback((id: string, relation: Relation) => {
    setResults((list) => list && list.map((g) => g.id === id ? { ...g, relation } : g));
  }, []);

  async function add(golfer: GolferResult) {
    setBusy(golfer.id); setProblem(null);
    const reply = await befriend(golfer.id);
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error); return; }
    setRelation(golfer.id, reply.relation);
    if (reply.relation === "friends") setIncoming((list) => list.filter((r) => r.profileId !== golfer.id));
  }
  async function answer(request: FriendRequest, accept: boolean) {
    setBusy(request.id); setProblem(null);
    const reply = await answerRequest(request.id, accept);
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error ?? null); return; }
    setIncoming((list) => list.filter((r) => r.id !== request.id));
    setRelation(request.profileId, accept ? "friends" : "none");
  }
  const open = (g: Recent) => {
    remember({ id: g.id, name: g.name, username: g.username, photoUrl: g.photoUrl, isPrivate: g.isPrivate });
    if (g.username) router.push({ pathname: "/profile/[username]", params: { username: g.username } });
  };
  const row = (g: Recent, note?: string, end?: React.ReactNode) => (
    // Name on top (white), @username under it in gold (owner 2026-12-01).
    <SearchRow key={g.id} title={g.name} subtitle={[g.username ? `@${g.username}` : null, note].filter(Boolean).join(" · ") || undefined} goldSubtitle
      person={{ name: g.name, photoUrl: g.photoUrl }} onPress={() => open(g)} end={end} />
  );

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.top}>
        <SearchBar value={query} onChange={setQuery} onBack={() => router.back()} onCancel={query ? () => setQuery("") : undefined} placeholder="Search" />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {problem && <SearchProblem>{problem}</SearchProblem>}
        {typing ? (
          results === null ? <SearchNote>Searching…</SearchNote>
            : !results.length ? <SearchNote>{`No golfers match “${words}”.`}</SearchNote>
            : results.map((g) => row(g, undefined, <RowFriendButton relation={g.relation} busy={busy === g.id} onAdd={() => void add(g)} />))
        ) : (
          <>
            {incoming.length > 0 && (
              <>
                <Text style={styles.heading}>Friend requests</Text>
                {incoming.map((r) => row({ id: r.profileId, name: r.name, username: r.username, photoUrl: r.photoUrl, isPrivate: false }, undefined, (
                  <View style={styles.answers}>
                    <Pressable accessibilityRole="button" disabled={busy === r.id} onPress={() => void answer(r, true)} style={styles.accept}><Text style={styles.acceptText}>Accept</Text></Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${r.name}`} disabled={busy === r.id} onPress={() => void answer(r, false)} style={styles.decline}>
                      <SymbolView name="xmark" size={13} tintColor={colors.searchMuted} />
                    </Pressable>
                  </View>
                )))}
              </>
            )}
            {recents.length > 0 ? (
              <>
                <View style={styles.headingRow}>
                  <Text style={styles.heading}>Recent</Text>
                  <Pressable accessibilityRole="button" onPress={() => forget(null)} style={styles.clear}><Text style={styles.clearText}>Clear all</Text></Pressable>
                </View>
                {recents.map((g) => row(g, undefined, (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${g.name} from recent`} onPress={() => forget(g.id)} style={styles.decline}>
                    <SymbolView name="xmark" size={13} tintColor={colors.searchMuted} />
                  </Pressable>
                )))}
              </>
            ) : !incoming.length ? <SearchNote>Search golfers by name or @username.</SearchNote> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  top: { paddingHorizontal: gutter },
  content: { paddingHorizontal: gutter, paddingBottom: 140 },
  heading: { marginTop: 18, marginBottom: 6, fontFamily: fonts.bold, fontSize: 16, color: colors.searchInk },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  clear: { minHeight: minTap, justifyContent: "center" },
  clearText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  answers: { flexDirection: "row", alignItems: "center", gap: 6 },
  accept: { minHeight: 32, paddingHorizontal: 14, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.goldBright },
  acceptText: { fontFamily: fonts.bold, fontSize: 13, color: colors.page },
  decline: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
