import { useState } from "react";
import { router } from "expo-router";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import type { DmInviteCard } from "@/lib/platform/directMessages";
import { EVENT_KIND_LABEL } from "@/lib/platform/eventInvites";
import { appealHeading } from "@/lib/platform/roundAppeals";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, minTap, withAlpha, radius } from "~/lib/theme.ts";

/**
 * A Trip / Tourney / League invite in a chat (spec "Feature: Messages", 2026-12-01). The friend invited gets View Invite,
 * which opens the Join page (spec "Join pages", 2026-12-16: the event, who's in, Join / Decline; Net asks for a handicap).
 * A score appeal keeps Accept / Decline right here. The inviter sees "Waiting for an
 * answer". Afterwards both see "Accepted" / "Declined"; a cancelled or finished one says "No longer open"; an older card
 * for an invite that was sent again says "Resent" (spec "Invites cleanup" 2026-12-06).
 */
export function InviteCard({ card, fromMe, onAnswered }: { card: DmInviteCard; fromMe: boolean; onAnswered: () => void }) {
  const [asking, setAsking] = useState(false);
  const [handicap, setHandicap] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function answer(accept: boolean) {
    if (busy) return;
    let number: number | null = null;
    if (accept && card.needsHandicap) {
      if (!asking) { setAsking(true); return; }
      number = Number(handicap.trim());
      if (!handicap.trim() || !Number.isFinite(number) || number < -10 || number > 54) { setProblem("Enter a handicap index from -10 to 54."); return; }
    }
    setBusy(true);
    setProblem(null);
    const reply = await apiJson<{ eventId?: string | null }>(`/api/app/invites/${card.kind}/${encodeURIComponent(card.inviteId)}`, { method: "POST", body: { accept, handicap: number } });
    setBusy(false);
    if (!reply.ok) { setProblem(reply.error || "Couldn't answer. Try again."); return; }
    setAsking(false);
    onAnswered();
    const id = reply.body.eventId;
    if (!accept || !id || card.kind === "appeal") return;
    if (card.kind === "trip") router.push({ pathname: "/trips/[id]", params: { id } });
    else if (card.kind === "league") router.push({ pathname: "/leagues/[id]", params: { id } });
    else router.navigate({ pathname: "/tourneys", params: { open: id } });
  }

  const decline = () => Alert.alert(card.kind === "appeal" ? "Decline this appeal?" : "Decline this invite?", undefined, [
    { text: "Back", style: "cancel" },
    { text: "Decline", style: "destructive", onPress: () => void answer(false) },
  ]);

  const status = card.status === "accepted" ? "Accepted" : card.status === "declined" ? "Declined" : card.status === "closed" ? "No longer open" : card.status === "resent" ? "Resent" : fromMe ? "Waiting for an answer" : null;
  const appeal = card.kind === "appeal" ? card.appeal : undefined;
  return (
    <View style={styles.card} accessibilityLabel={card.kind === "appeal" ? `Score appeal: ${card.name}` : `${EVENT_KIND_LABEL[card.kind]} invite: ${card.name}`}>
      {card.kind === "appeal" ? <>
        <Text style={styles.kind}>SCORE APPEAL</Text>
        <Text style={styles.text}><Text style={styles.bold}>{card.name}</Text></Text>
        {appeal && <>
          <Text style={styles.text}>{appealHeading({ roundNumber: appeal.round, course: appeal.course, date: appeal.date, scored: appeal.scored })}</Text>
          {/* A round a scorekeeper submitted was scored, not imported. */}
          <Text style={styles.text}>{appeal.scored ? "Scored" : "Imported"} <Text style={styles.bold}>{appeal.imported}</Text> → Should Be <Text style={styles.bold}>{appeal.requested}</Text></Text>
        </>}
      </> : <>
        <Text style={styles.kind}>{EVENT_KIND_LABEL[card.kind].toUpperCase()} INVITE</Text>
        <Text style={styles.text}>{fromMe ? "You invited them to " : "Invited you to "}<Text style={styles.bold}>{card.name}</Text></Text>
      </>}
      {asking && <>
        <Text style={styles.text}>Your handicap index ({card.scoring} scoring)</Text>
        <TextInput accessibilityLabel="Handicap index" value={handicap} onChangeText={setHandicap} keyboardType="numbers-and-punctuation" placeholder="e.g. 12.3"
          placeholderTextColor={colors.searchFaint} style={styles.input} autoFocus />
      </>}
      {status ? <Text style={styles.status}>{status}</Text> : card.kind !== "appeal" ? (
        // A Trip / Tourney / League invite opens the Join page: the event, who's in, Join or Decline (spec "Join pages", 2026-12-16).
        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/join-invite", params: { kind: card.kind, id: card.inviteId } })} style={[styles.button, styles.accept]}>
            <Text style={[styles.buttonText, styles.acceptText]}>View Invite</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void answer(true)} style={[styles.button, styles.accept]}>
            <Text style={[styles.buttonText, styles.acceptText]}>{asking ? "Join" : "Accept"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={decline} style={styles.button}><Text style={styles.buttonText}>Decline</Text></Pressable>
        </View>
      )}
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: "82%", gap: 8, padding: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.goldBright, backgroundColor: withAlpha(colors.goldBright, 0.08) },
  kind: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.cream },
  bold: { fontFamily: fonts.bold },
  status: { fontFamily: fonts.semibold, fontSize: 14, color: colors.searchFaint },
  input: { color: colors.page, backgroundColor: colors.white, borderRadius: 10, paddingHorizontal: 12, minHeight: minTap - 4, fontFamily: fonts.regular, fontSize: 16 },
  buttons: { flexDirection: "row", gap: 8 },
  button: { flex: 1, minHeight: minTap - 4, borderRadius: 10, borderWidth: 1, borderColor: colors.searchFaint, alignItems: "center", justifyContent: "center" },
  accept: { backgroundColor: colors.cream, borderColor: colors.cream },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  acceptText: { color: colors.page },
  problem: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
