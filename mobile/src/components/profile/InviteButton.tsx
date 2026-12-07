import { useState } from "react";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text } from "react-native";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts } from "~/lib/theme.ts";

type Person = { profileId: string; name: string; handicap: number | null };

/** A menu: iPhone's action sheet, or an Alert list elsewhere. Resolves to the picked index, or null for Cancel. */
function pick(title: string, options: string[]): Promise<number | null> {
  return new Promise((done) => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions({ title, options: [...options, "Cancel"], cancelButtonIndex: options.length }, (i) => done(i < options.length ? i : null));
    } else {
      Alert.alert(title, undefined, [...options.map((text, i) => ({ text, onPress: () => done(i) })), { text: "Cancel", style: "cancel" as const, onPress: () => done(null) }]);
    }
  });
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Invite pill on someone's profile (owner 2026-11-30): Play round or Golf trip.
 * Play round: my open round → they're invited into it; no open round → Play setup with them already in Who's playing.
 * Golf trip: the upcoming trips I organize → pick one → they get the trip invite (Accept / Decline).
 */
export function InviteButton({ person, compact = false }: { person: Person; /** Small, in the top row of a profile. */ compact?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function invite() {
    Haptics.selectionAsync().catch(() => {});
    setBusy(true);
    const [mine, trips] = await Promise.all([
      apiJson<{ id?: string | null }>("/api/rounds/shared"),
      apiJson<{ trips?: GolfTripSummary[] }>("/api/golf-trips"),
    ]);
    setBusy(false);
    const openRound = mine.ok ? mine.body.id ?? null : null;
    const myTrips = trips.ok ? (trips.body.trips ?? []).filter((t) => t.role === "organizer" && t.endDate >= today()) : [];
    const choices = ["Play round", ...(myTrips.length ? ["Golf trip"] : [])];
    const choice = await pick(`Invite ${person.name}`, choices);
    if (choice === 0) await toRound(openRound);
    if (choice === 1) await toTrip(myTrips);
  }

  async function toRound(openRound: string | null) {
    if (!openRound) {
      // Round Setup flow (2026-12-06): course search first; the invited friend is carried into the group.
      router.push({ pathname: "/courses/search", params: { for: "play", inviteId: person.profileId, inviteName: person.name, inviteHcp: person.handicap == null ? "" : String(person.handicap) } });
      return;
    }
    setBusy(true);
    const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(openRound)}`, { method: "POST", body: { action: "invite", profileId: person.profileId } });
    setBusy(false);
    Alert.alert(reply.ok ? "Invited to your round" : reply.error || "Couldn't invite. Try again.");
  }

  async function toTrip(trips: GolfTripSummary[]) {
    const i = trips.length === 1 ? 0 : await pick("Which trip?", trips.map((t) => t.name));
    if (i === null) return;
    setBusy(true);
    const reply = await apiJson(`/api/golf-trips/${encodeURIComponent(trips[i].id)}/members/profile`, { method: "POST", body: { profileId: person.profileId } });
    setBusy(false);
    Alert.alert(reply.ok ? `Invited to ${trips[i].name}` : reply.error || "Couldn't invite. Try again.");
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Invite ${person.name}`} disabled={busy} onPress={() => void invite()} style={[styles.pill, compact && styles.pillCompact]}>
      {busy ? <ActivityIndicator size="small" color={colors.cream} /> : <><SymbolView name="paperplane" size={compact ? 12 : 15} tintColor={colors.cream} /><Text style={[styles.text, compact && { fontSize: 12 }]} numberOfLines={1} adjustsFontSizeToFit>Invite</Text></>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(251,248,241,0.12)" },
  text: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  // Set width (not stretched), so there's room after Back (owner 2026-12-01).
  pillCompact: { flex: 0, width: 80, minHeight: 32, gap: 4, paddingHorizontal: 4 },
});
