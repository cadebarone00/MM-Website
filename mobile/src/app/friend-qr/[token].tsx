import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { apiJson } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

type Golfer = { id: string; name: string; username: string | null; photoUrl: string | null };
type State = { kind: "loading" } | { kind: "ready"; golfer: Golfer; friends: boolean } | { kind: "problem"; message: string };

/**
 * After scanning someone's friend QR (spec "QR Invites" 2026-12-08): who it is + Add friend. One tap = friends right
 * away (showing the code is their yes). Expired / fake / own / blocked codes say why.
 */
export default function FriendQrPage() {
  useLightStatusBar();
  const { token } = useLocalSearchParams<{ token: string }>();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiJson<{ golfer: Golfer; relation: string }>(`/api/app/qr/friend?token=${encodeURIComponent(token ?? "")}`).then((r) =>
      setState(r.ok ? { kind: "ready", golfer: r.body.golfer, friends: r.body.relation === "friends" } : { kind: "problem", message: r.error }));
  }, [token]);

  const add = async () => {
    if (state.kind !== "ready") return;
    setBusy(true); setError(null);
    const r = await apiJson("/api/app/qr/friend", { method: "POST", body: { token } });
    setBusy(false);
    if (r.ok) setState({ ...state, friends: true }); else setError(r.error);
  };

  return (
    <FairwayBackground>
      <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title="Add friend" back tone="dark" /></SafeAreaView>
      <View style={styles.card}>
        {state.kind === "loading" ? <Text style={styles.body}>Checking the code…</Text>
          : state.kind === "problem" ? <Text style={styles.title}>{state.message}</Text>
          : (
            <>
              <Avatar name={state.golfer.name} photoUrl={state.golfer.photoUrl} size={96} />
              <Text style={styles.title}>{state.golfer.name}</Text>
              {state.golfer.username ? <Text style={styles.username}>@{state.golfer.username}</Text> : null}
              {state.friends ? (
                <>
                  <Text style={styles.body}>You&apos;re friends.</Text>
                  <Pressable accessibilityRole="button" onPress={() => router.replace(state.golfer.username ? `/profile/${state.golfer.username}` as never : "/profile/friends")} style={styles.button}>
                    <Text style={styles.buttonText}>Open profile</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable accessibilityRole="button" disabled={busy} onPress={() => void add()} style={[styles.button, busy && styles.busy]}>
                  <Text style={styles.buttonText}>{busy ? "Adding…" : "Add friend"}</Text>
                </Pressable>
              )}
              {error ? <Text style={styles.error}>{error}</Text> : null}
            </>
          )}
      </View>
    </FairwayBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: gutter },
  card: { marginHorizontal: 24, marginTop: 40, padding: 24, alignItems: "center", gap: 10, borderRadius: radius.card, backgroundColor: "rgba(18,60,45,0.88)", borderWidth: 1, borderColor: colors.tripBorder, minHeight: 300, justifyContent: "center" },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.searchInk, textAlign: "center" },
  username: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.searchInk, textAlign: "center" },
  button: { marginTop: 8, minHeight: 44, paddingHorizontal: 26, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.goldBright },
  busy: { opacity: 0.6 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.liveRed, textAlign: "center" },
});
