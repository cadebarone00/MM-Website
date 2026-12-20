import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import type { EventInvite } from "@/lib/platform/eventInvites";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * A trip waiting for me on the Trips page (owner 2026-12-19): an imported trip someone sent me, or a friend's trip
 * invite. Join takes the spot (imported rounds go onto my profile); Decline removes the card.
 */
export function TripInviteCard({ invite, onAnswered }: { invite: EventInvite; onAnswered: (tripId: string | null) => void }) {
  const [busy, setBusy] = useState<"join" | "decline" | null>(null);
  async function answer(accept: boolean) {
    if (busy) return;
    setBusy(accept ? "join" : "decline");
    const reply = await apiJson<{ eventId?: string | null }>(`/api/app/invites/trip/${encodeURIComponent(invite.inviteId)}`, { method: "POST", body: { accept, handicap: null } });
    setBusy(null);
    if (!reply.ok) { Alert.alert(accept ? "Couldn't Join" : "Couldn't Decline", reply.error || "Try again."); return; }
    onAnswered(accept ? reply.body.eventId ?? invite.eventId : null);
  }
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <SymbolView name="envelope.fill" size={18} tintColor={colors.goldBright} />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>{invite.name}</Text>
          <Text style={styles.from} numberOfLines={1}>From {invite.inviterName}</Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Decline ${invite.name}`} disabled={!!busy} onPress={() => void answer(false)} style={({ pressed }) => [styles.button, styles.decline, pressed && styles.pressed]}>
          {busy === "decline" ? <ActivityIndicator color={colors.cream} /> : <Text style={styles.declineText}>Decline</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Join ${invite.name}`} disabled={!!busy} onPress={() => void answer(true)} style={({ pressed }) => [styles.button, styles.join, pressed && styles.pressed]}>
          {busy === "join" ? <ActivityIndicator color={colors.maroon900} /> : <Text style={styles.joinText}>Join</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.goldBright, backgroundColor: "rgba(201,168,110,0.08)" },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.semibold, fontSize: 18, color: colors.cream },
  from: { fontFamily: fonts.regular, fontSize: 13, color: "rgba(251,248,241,0.7)" },
  buttons: { flexDirection: "row", gap: 10 },
  button: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  decline: { borderWidth: 1, borderColor: "rgba(251,248,241,0.35)" },
  declineText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  join: { backgroundColor: colors.goldBright },
  joinText: { fontFamily: fonts.bold, fontSize: 15, color: colors.maroon900 },
  pressed: { opacity: 0.85 },
});
