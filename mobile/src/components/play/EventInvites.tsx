import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { EVENT_KIND_LABEL, type EventInvite } from "@/lib/platform/eventInvites";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";

/**
 * Invites page: friends' invites to a Trip, Tourney or League (project_specs.md "Invite friends …", approved 2026-12-01).
 * "{Name} invited you to {Pinehurst}" with Accept / Decline. A Net Tourney / League without a handicap asks for one first.
 * Accept opens it; Decline asks first, then drops the row. Tells the page how many are waiting (the Play tab badge).
 */
export function EventInvites({ onCount }: { onCount: (n: number) => void }) {
  const [invites, setInvites] = useState<EventInvite[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [asking, setAsking] = useState<string | null>(null); // the invite showing its handicap box
  const [handicap, setHandicap] = useState("");

  const show = useCallback((list: EventInvite[]) => { setInvites(list); onCount(list.length); }, [onCount]);
  useFocusEffect(useCallback(() => {
    let live = true;
    apiJson<{ invites?: EventInvite[] }>("/api/app/invites").then((reply) => {
      if (live && reply.ok) show(Array.isArray(reply.body.invites) ? reply.body.invites : []);
    });
    return () => { live = false; };
  }, [show]));

  async function answer(invite: EventInvite, accept: boolean) {
    let number: number | null = null;
    if (accept && invite.needsHandicap) {
      if (asking !== invite.inviteId) { setAsking(invite.inviteId); setHandicap(""); return; }
      number = Number(handicap.trim());
      if (!handicap.trim() || !Number.isFinite(number) || number < -10 || number > 54) {
        setErrors((e) => ({ ...e, [invite.inviteId]: "Enter a handicap index from -10 to 54." }));
        return;
      }
    }
    setBusy(invite.inviteId);
    setErrors(({ [invite.inviteId]: _, ...rest }) => rest);
    const reply = await apiJson<{ eventId?: string | null }>(`/api/app/invites/${invite.kind}/${encodeURIComponent(invite.inviteId)}`, { method: "POST", body: { accept, handicap: number } });
    setBusy(null);
    if (!reply.ok) { setErrors((e) => ({ ...e, [invite.inviteId]: reply.error || "Couldn't answer. Try again." })); return; }
    show(invites.filter((i) => i.inviteId !== invite.inviteId));
    setAsking(null);
    const id = reply.body.eventId;
    if (!accept || !id) return;
    if (invite.kind === "trip") router.push({ pathname: "/trips/[id]", params: { id } });
    else if (invite.kind === "league") router.push({ pathname: "/leagues/[id]", params: { id } });
    else router.navigate({ pathname: "/tourneys", params: { open: id } });
  }

  const decline = (invite: EventInvite) => Alert.alert("Decline this invite?", undefined, [
    { text: "Back", style: "cancel" },
    { text: "Decline", style: "destructive", onPress: () => void answer(invite, false) },
  ]);

  if (!invites.length) return null;
  return (
    <View style={styles.list} accessibilityLabel="Trip, tourney and league invites">
      {invites.map((invite) => (
        <GoldBox key={invite.inviteId} style={styles.invite}>
          <Text style={styles.kind}>{EVENT_KIND_LABEL[invite.kind].toUpperCase()}</Text>
          <Text style={styles.text}><Text style={styles.bold}>{invite.inviterName}</Text> invited you to <Text style={styles.bold}>{invite.name}</Text></Text>
          {asking === invite.inviteId && <>
            <Text style={styles.text}>Your handicap index ({invite.scoring} scoring)</Text>
            <TextInput accessibilityLabel="Handicap index" value={handicap} onChangeText={setHandicap} keyboardType="numbers-and-punctuation" placeholder="e.g. 12.3" placeholderTextColor={colors.searchFaint} style={styles.input} autoFocus />
          </>}
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" disabled={busy === invite.inviteId} onPress={() => void answer(invite, true)} style={[styles.button, styles.accept]}>
              <Text style={[styles.buttonText, styles.acceptText]}>{asking === invite.inviteId ? "Join" : "Accept"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy === invite.inviteId} onPress={() => decline(invite)} style={styles.button}>
              <Text style={styles.buttonText}>Decline</Text>
            </Pressable>
          </View>
          {errors[invite.inviteId] ? <Text style={styles.error} accessibilityRole="alert">{errors[invite.inviteId]}</Text> : null}
        </GoldBox>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  invite: { gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: 14, backgroundColor: colors.inviteFill },
  kind: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.homeCream },
  bold: { fontFamily: fonts.bold },
  input: { color: colors.maroon900, backgroundColor: colors.white, borderRadius: 10, paddingHorizontal: 12, minHeight: minTap - 4, fontFamily: fonts.regular, fontSize: 16 },
  buttons: { flexDirection: "row", gap: 8 },
  button: { minHeight: minTap - 2, paddingHorizontal: 18, borderWidth: 1, borderColor: colors.boardBorder, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  accept: { backgroundColor: colors.homeCream, borderColor: colors.homeCream },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.homeCream },
  acceptText: { color: colors.maroon950 },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
