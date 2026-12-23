import { useCallback, useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "~/components/BackButton.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiJson, apiRaw, shareUrl } from "~/lib/api.ts";
import { shareLink } from "~/lib/shareLink.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";

type Player = { id: string; name: string; status: "me" | "joined" | "sent" | "open"; account: string | null; hasAccount: boolean };
type Lobby = { name: string; year: number; code: string; me: string; players: Player[] };

/**
 * Import a trip → Lobby (owner 2026-12-14, project_specs.md "Import a trip: Lobby + claim invites"): everyone on the
 * past trip. Players with an account get Send (their invite: "{me} invited you to {Trip} from {Year}"); players without
 * one get Text, which opens the share sheet with the claim message and the trip code. Done → the trip.
 */
export default function TripLobby() {
  useLightStatusBar();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiJson<{ ok?: boolean; name: string; year: number; code: string; me: string; players: Player[] }>(`/api/golf-trips/${id}/lobby`);
    if (r.ok && r.body.ok) { setLobby({ name: r.body.name, year: r.body.year, code: r.body.code, me: r.body.me, players: r.body.players }); setError(null); }
    else setError(r.ok ? "Couldn't open the lobby." : r.error);
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const done = () => router.replace({ pathname: "/trips/[id]", params: { id, ...(name ? { name } : {}) } });

  async function send(p: Player) {
    setBusy(p.id);
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${id}/lobby`, { method: "POST", body: { memberId: p.id } });
    setBusy(null);
    if (r.body?.ok) setLobby((l) => l && { ...l, players: l.players.map((x) => x.id === p.id ? { ...x, status: "sent" } : x) });
    else showToast(`Couldn't send. ${r.body?.error ?? "Try again."}`);
  }

  async function text(p: Player) {
    if (!lobby) return;
    const message = `${lobby.me} has invited you to claim ${lobby.name} (${lobby.year}) using the Balata app. Claim it now to be added to the trip: get the app, tap Join on Trips and enter code ${lobby.code}.`;
    const ok = await shareLink({ url: shareUrl("/"), text: message });
    if (!ok) showToast(`Couldn't open sharing. Send ${p.name.split(" ")[0]} the code ${lobby.code}.`);
  }

  const label = { me: "You", joined: "Joined" } as const;

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}>
        <BackButton onPress={done} label="Done" />
        <Text style={styles.headerTitle} accessibilityRole="header">Lobby</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {!lobby && !error && <ActivityIndicator color={colors.cream} style={{ marginTop: 40 }} />}
        {error && <GoldBox style={styles.card}><Text style={styles.muted}>{error}</Text>
          <Pressable hitSlop={5} accessibilityRole="button" onPress={() => void load()} style={styles.button}><Text style={styles.buttonText}>Try Again</Text></Pressable></GoldBox>}
        {lobby && <>
          <GoldBox style={styles.card}>
            <Text style={styles.title}>{lobby.name}</Text>
            <Text style={styles.muted}>{lobby.year}</Text>
            <View style={styles.codeRow}>
              <Text style={styles.codeLabel}>TRIP CODE</Text>
              <Text selectable style={styles.code}>{lobby.code}</Text>
            </View>
          </GoldBox>
          <GoldBox style={styles.card}>
            {lobby.players.map((p) => <View key={p.id} style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
              {p.status === "me" || p.status === "joined"
                ? <Text style={styles.tag}>{label[p.status]}</Text>
                : p.hasAccount
                  ? <Pressable hitSlop={5} accessibilityRole="button" accessibilityLabel={`Send ${p.name} this trip`} disabled={busy === p.id || p.status === "sent"} onPress={() => void send(p)}
                      style={[styles.button, p.status === "sent" && styles.sent]}>
                      {busy === p.id ? <ActivityIndicator color={colors.darkBackground} /> : <Text style={[styles.buttonText, p.status === "sent" && { color: colors.goldBright }]}>{p.status === "sent" ? "Sent" : "Send"}</Text>}
                    </Pressable>
                  : <Pressable hitSlop={5} accessibilityRole="button" accessibilityLabel={`Text ${p.name} the invite`} onPress={() => void text(p)} style={[styles.button, styles.textButton]}>
                      <Text style={[styles.buttonText, { color: colors.goldBright }]}>Text</Text>
                    </Pressable>}
            </View>)}
          </GoldBox>
          <Pressable accessibilityRole="button" onPress={done} style={styles.done}><Text style={styles.buttonText}>Done</Text></Pressable>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 16 },
  card: { padding: 16, gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  codeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  codeLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted },
  code: { fontFamily: fonts.bold, fontSize: 26, letterSpacing: 4, color: colors.goldBright },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  name: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  tag: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted, textTransform: "uppercase" },
  button: { minWidth: 76, height: 34, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  sent: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.goldBright },
  textButton: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.goldBright },
  buttonText: { fontFamily: fonts.bold, fontSize: 15, color: colors.darkBackground },
  done: { height: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
});
