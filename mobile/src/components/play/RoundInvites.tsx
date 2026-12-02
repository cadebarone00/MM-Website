import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { apiJson } from "~/lib/api.ts";
import { ALREADY_IN_ROUND, clearMyRoundToJoin } from "~/lib/clearMyRound.ts";
import { inviteLine, type InviteSummary } from "~/lib/play.ts";
import { firstName } from "@/lib/platform/roundSetupForm";
import { useTabBadges } from "~/lib/tabBadges.tsx";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";

/**
 * Play home: invites to friends' rounds ("Cam invited you to play Eagle Pointe · Skins"), as on the website. Join opens
 * the round; Decline drops it. Also keeps the Play tab's red badge equal to the number waiting. Refreshes when Play is shown.
 */
const BUSY = ALREADY_IN_ROUND;

/** "My round ›": Play setup shows the open round (go to it, or delete / leave it). */
export function MyRound() {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push("/rounds/new")} style={styles.myRound}>
      <Text style={styles.myRoundText}>My Round ›</Text>
    </Pressable>
  );
}

/**
 * Play home's Invites box: how many invites are waiting (rounds + friends' trips / tourneys / leagues) (null while loading). Refreshes when Play is shown and
 * keeps the Play tab's red badge equal to it (the full list is on the Invites page).
 */
export function useRoundInviteCount(): number | null {
  const [count, setCount] = useState<number | null>(null);
  const { setPlay } = useTabBadges();
  useFocusEffect(useCallback(() => {
    let live = true;
    // Round invites + friends' Trip / Tourney / League invites (spec "Invite friends …"). The second is 0 until it loads.
    Promise.all([
      apiJson<{ invites?: InviteSummary[] }>("/api/rounds/invites"),
      apiJson<{ invites?: unknown[] }>("/api/app/invites"),
    ]).then(([rounds, events]) => {
      if (!live || !rounds.ok) return;
      const n = (Array.isArray(rounds.body.invites) ? rounds.body.invites.length : 0)
        + (events.ok && Array.isArray(events.body.invites) ? events.body.invites.length : 0);
      setCount(n);
      setPlay(n);
    });
    return () => { live = false; };
  }, [setPlay]));
  return count;
}

/** `onCount`: how many round invites are waiting (the Invites page adds them to the others for the Play tab badge). */
export function RoundInvites({ onCount }: { onCount: (n: number) => void }) {
  const [invites, setInvites] = useState<InviteSummary[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const show = useCallback((list: InviteSummary[]) => { setInvites(list); onCount(list.length); }, [onCount]);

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
    if (join) router.push({ pathname: "/rounds/[id]", params: { id: roundId } });
  }

  if (!invites.length && !error) return <Text style={styles.empty}>No round invites yet.</Text>;
  return (
    <View style={styles.list} accessibilityLabel="Round invites">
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
  joinText: { color: colors.maroon950 },
  myRound: { minHeight: minTap, justifyContent: "center" },
  myRoundText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
