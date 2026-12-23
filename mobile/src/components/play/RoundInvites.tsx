import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { apiJson } from "~/lib/api.ts";
import { ALREADY_IN_ROUND, clearMyRoundToJoin } from "~/lib/clearMyRound.ts";
import { inviteLine, type InviteSummary } from "~/lib/play.ts";
import { firstName } from "@/lib/platform/roundSetupForm";
import { useTabBadges } from "~/lib/tabBadges.tsx";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { personalChannelFrom, useLiveSignal } from "~/lib/liveSignal.ts";
import { checkEveryMs } from "@/lib/platform/liveSignals";

/**
 * Play home: invites to friends' rounds ("Cam invited you to play Eagle Pointe · Skins"), as on the website. Join opens
 * the round; Decline drops it. Also keeps the Play tab's red badge equal to the number waiting. Refreshes when Play is shown.
 */
const BUSY = ALREADY_IN_ROUND;
type LobbyInvite = { id: string; hostName: string; status: "invited" | "joined"; roundStatus: "open" | "started"; roundId: string | null; scheduledAt?: string | null; course?: string | null };

/** "My round ›": Play setup shows the open round (go to it, or delete / leave it). */
export function MyRound() {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push("/rounds/new")} style={styles.myRound}>
      <Text style={styles.myRoundText}>My Round ›</Text>
    </Pressable>
  );
}

/**
 * Play home's Invites box: how many round invites are waiting (null while loading). Refreshes when Play is shown and
 * keeps the Play tab's red badge equal to it (the full list is on the Invites page).
 */
export function useRoundInviteCount(): number | null {
  const [count, setCount] = useState<number | null>(null);
  const { setPlay } = useTabBadges();
  // New invites arrive as "invites" on my secret channel (docs/architecture/scaling.md); the timer is the backup.
  const [channel, setChannel] = useState<string | null>(null);
  const again = useRef<(() => void) | null>(null);
  const every = checkEveryMs(useLiveSignal(useMemo(() => channel ? { channel, event: "invites" as const } : null, [channel]), () => again.current?.()), 30_000);
  useFocusEffect(useCallback(() => {
    let live = true;
    // Round invites only: Trip / Tourney / League invites arrive in Messages (spec "Feature: Messages", 2026-12-01).
    const refresh = () => Promise.all([apiJson<{ invites?: InviteSummary[]; signalChannel?: unknown }>("/api/rounds/invites"), apiJson<{ invitations?: LobbyInvite[] }>("/api/app/play-lobby")]).then(([reply, lobby]) => {
      if (!live || !reply.ok) return;
      setChannel(personalChannelFrom(reply.body.signalChannel));
      const n = (Array.isArray(reply.body.invites) ? reply.body.invites.length : 0) + (lobby.ok ? (lobby.body.invitations ?? []).filter(i => i.status === "invited").length : 0);
      setCount(n);
      setPlay(n);
    });
    again.current = () => void refresh();
    void refresh();
    const timer = setInterval(() => void refresh(), every);
    return () => { live = false; again.current = null; clearInterval(timer); };
  }, [setPlay, every]));
  return count;
}

/** `onCount`: how many round invites are waiting (the Invites page keeps the Play tab badge equal to it). */
export function RoundInvites({ onCount, onJoined }: { onCount: (n: number) => void;
  /** Instead of opening the round (the two-player simulator stays on its own screen). */ onJoined?: (roundId: string) => void }) {
  const [invites, setInvites] = useState<InviteSummary[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lobbies, setLobbies] = useState<LobbyInvite[]>([]);

  const show = useCallback((list: InviteSummary[]) => { setInvites(list); }, []);
  useEffect(() => { onCount(invites.length + lobbies.filter(i => i.status === "invited").length); }, [invites, lobbies, onCount]);

  const [channel, setChannel] = useState<string | null>(null);
  const again = useRef<(() => void) | null>(null);
  const every = checkEveryMs(useLiveSignal(useMemo(() => channel ? { channel, event: "invites" as const } : null, [channel]), () => again.current?.()), 30_000);
  useFocusEffect(useCallback(() => {
    let active = true;
    const refresh = async () => { const [reply, live] = await Promise.all([apiJson<{ invitations?: LobbyInvite[]; signalChannel?: unknown }>("/api/app/play-lobby"), apiJson<{ invites?: InviteSummary[] }>("/api/rounds/invites")]); if (active && reply.ok) { setLobbies(reply.body.invitations ?? []); setChannel(personalChannelFrom(reply.body.signalChannel)); } if (active && live.ok) setInvites(live.body.invites ?? []); };
    again.current = () => void refresh();
    void refresh();
    const timer = setInterval(() => void refresh(), every);
    return () => { active = false; again.current = null; clearInterval(timer); };
  }, [every]));

  async function answerLobby(id: string, join: boolean) {
    setBusy(id); setError(null);
    const reply = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "answer", id, join } });
    setBusy(null);
    if (!reply.ok) { setError(reply.error); return; }
    setLobbies(current => join ? current.map(item => item.id === id ? { ...item, status: "joined" } : item) : current.filter(item => item.id !== id));
  }
  async function leaveLobby(id: string) {
    setBusy(id); setError(null);
    const reply = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "leave", id } });
    setBusy(null);
    if (!reply.ok) { setError(reply.error); return; }
    setLobbies(current => current.filter(item => item.id !== id));
  }

  useFocusEffect(useCallback(() => {
    let live = true;
    apiJson<{ invites?: InviteSummary[] }>("/api/rounds/invites").then((reply) => {
      if (live && reply.ok) show(Array.isArray(reply.body.invites) ? reply.body.invites : []);
    });
    return () => { live = false; };
  }, [show]));

  async function answer(roundId: string, join: boolean) {
    setBusy(roundId);
    setError(null);
    const send = () => apiJson(`/api/rounds/shared/${encodeURIComponent(roundId)}`, { method: "POST", body: { action: join ? "join" : "decline" } });
    let reply = await send();
    // Already in a round: offer to delete / leave it right here, then join (owner 2026-11-30).
    if (join && !reply.ok && BUSY.test(reply.error) && await clearMyRoundToJoin()) reply = await send();
    setBusy(null);
    const rest = invites.filter((invite) => invite.roundId !== roundId);
    // Already in a live round (one open round at a time): say so and keep the invite.
    if (!reply.ok && BUSY.test(reply.error)) { setError(reply.error); return; }
    if (!reply.ok) { setError("That invite is no longer open."); show(rest); return; }
    show(rest);
    if (join) { if (onJoined) onJoined(roundId); else router.push({ pathname: "/rounds/[id]", params: { id: roundId } }); }
  }

  if (!invites.length && !lobbies.length && !error) return <Text style={styles.empty}>No round invites yet.</Text>;
  return (
    <View style={styles.list} accessibilityLabel="Round invites">
      {lobbies.map(invite => <GoldBox key={invite.id} style={styles.invite}>
        <Text style={styles.text}><Text style={styles.bold}>{firstName(invite.hostName)}</Text> {invite.status === "invited" ? "has invited you to play a round" : invite.roundStatus === "started" ? "started the round" : "is setting up the round"}</Text>
        {invite.scheduledAt && <Text style={styles.text}>{[courseDisplayName(invite.course), new Date(invite.scheduledAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })].filter(Boolean).join(" · ")}</Text>}
        {invite.status === "invited" ? <View style={styles.buttons}>
          <Pressable accessibilityRole="button" disabled={busy === invite.id} onPress={() => void answerLobby(invite.id, true)} style={[styles.button, styles.join]}><Text style={[styles.buttonText, styles.joinText]}>Accept</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy === invite.id} onPress={() => void answerLobby(invite.id, false)} style={styles.button}><Text style={styles.buttonText}>Decline</Text></Pressable>
        </View> : invite.roundStatus === "started" && invite.roundId ? <Pressable accessibilityRole="button" style={[styles.button, styles.join]} onPress={() => router.push({ pathname: "/rounds/[id]", params: { id: invite.roundId! } })}><Text style={[styles.buttonText, styles.joinText]}>Open Round</Text></Pressable> : <View style={styles.buttons}><Text style={styles.text}>Joined · Waiting for the host to start</Text><Pressable accessibilityRole="button" disabled={busy === invite.id} onPress={() => void leaveLobby(invite.id)} style={styles.button}><Text style={styles.buttonText}>Leave</Text></Pressable></View>}
      </GoldBox>)}
      {invites.map((invite) => {
        const line = inviteLine(invite);
        return (
          <GoldBox key={invite.roundId} style={styles.invite}>
            <Text style={styles.text}>
              {/* Short on purpose (owner 2026-11-29): "Cade has invited you to play a round". */}
              <Text style={styles.bold}>{firstName(line.host)}</Text> has invited you to play a round
            </Text>
            <View style={styles.buttons}>
              <Pressable accessibilityRole="button" disabled={busy === invite.roundId} onPress={() => answer(invite.roundId, true)} style={[styles.button, styles.join]}>
                <Text style={[styles.buttonText, styles.joinText]}>Join</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy === invite.roundId} onPress={() => answer(invite.roundId, false)} style={styles.button}>
                <Text style={styles.buttonText}>Decline</Text>
              </Pressable>
            </View>
          </GoldBox>
        );
      })}
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {error && BUSY.test(error) && <MyRound />}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  list: { gap: 10 },
  invite: { gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: 14, backgroundColor: colors.inviteFill },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.homeCream },
  bold: { fontFamily: fonts.bold },
  buttons: { flexDirection: "row", gap: 8 },
  button: { minHeight: minTap - 2, paddingHorizontal: 18, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  join: { backgroundColor: colors.homeCream, borderColor: colors.homeCream },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.homeCream },
  joinText: { color: colors.page },
  myRound: { minHeight: minTap, justifyContent: "center" },
  myRoundText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
