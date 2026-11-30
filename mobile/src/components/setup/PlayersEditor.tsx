import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { RoundGuest, RoundPlayer } from "@/lib/platform/personalRound";
import { MAX_ROUND_PLAYERS } from "@/lib/platform/roundSetupForm";
import { Avatar } from "~/components/Avatar.tsx";
import { apiJson } from "~/lib/api.ts";
import { guestName, newGuestId } from "~/lib/setupHelpers.ts";
import { colors, fonts, minTap, radius } from "~/lib/theme.ts";

type Account = { id: string; name: string; username: string };

/**
 * Who's playing (website Players page): You (scorekeeper), friends with the app (search Maroon accounts → they get an
 * invite in the app) and guests by name (you keep their score). Up to 5 in all.
 */
export function PlayersEditor({ myName = "You", hostNote = "Scorekeeper", players, guests, onPlayers, onGuests }: {
  myName?: string; hostNote?: string; players: RoundPlayer[]; guests: RoundGuest[]; onPlayers: (next: RoundPlayer[]) => void; onGuests: (next: RoundGuest[]) => void;
}) {
  const size = players.length + guests.length + 1;
  return (
    <View style={styles.wrap}>
      <View style={styles.list}>
        <Row name={myName} note={hostNote} />
        {players.map((player, i) => (
          <Row key={player.profileId ?? i} name={player.name} note="Invited" onRemove={() => onPlayers(players.filter((_, j) => j !== i))} removeLabel={`Don't invite ${player.name}`} />
        ))}
        {guests.map((guest, i) => (
          <Row key={guest.id} name={guest.name} note="Guest" onRemove={() => onGuests(guests.filter((_, j) => j !== i))} removeLabel={`Remove ${guest.name}`} />
        ))}
      </View>
      {size < MAX_ROUND_PLAYERS ? (
        <>
          <AddPlayer taken={players.flatMap((p) => p.profileId ? [p.profileId] : [])} onInvite={(player) => onPlayers([...players, player])}
            onGuest={(name) => onGuests([...guests, { id: newGuestId(), name, handicap: null }])} />
        </>
      ) : <Text style={styles.note}>A round has up to 5 players.</Text>}
    </View>
  );
}

function Row({ name, note, onRemove, removeLabel }: { name: string; note: string; onRemove?: () => void; removeLabel?: string }) {
  return (
    <View style={styles.row}>
      <Avatar name={name} size={36} />
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
        <Text style={styles.rowNote}>{note}</Text>
      </View>
      {onRemove && (
        <Pressable accessibilityRole="button" accessibilityLabel={removeLabel} onPress={onRemove} style={styles.remove}>
          <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} />
        </Pressable>
      )}
    </View>
  );
}

/**
 * One box for everyone (owner 2026-11-30): type a name, tap a matching app account to invite them, or the last row to add
 * them as a guest (no app; you keep their score). Accounts load a moment after typing stops.
 */
export function AddPlayer({ taken, onInvite, onGuest }: { taken: string[]; onInvite: (player: RoundPlayer) => void; onGuest: (name: string) => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Account[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const text = query.trim();
  const guest = guestName(query);

  useEffect(() => {
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const reply = await apiJson<{ accounts?: Account[] }>(`/api/account/search?q=${encodeURIComponent(text)}`, { signal: controller.signal });
      if (!reply.ok && reply.code === "aborted") return;
      if (!reply.ok) { setProblem(reply.error); return; }
      setProblem(null);
      setFound(Array.isArray(reply.body.accounts) ? reply.body.accounts : []);
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text]);

  const clear = () => { setQuery(""); setFound([]); };
  const results = text.length < 2 ? [] : found.filter((account) => !taken.includes(account.id));
  return (
    <View style={styles.block}>
      <View style={styles.inputBox}>
        <SymbolView name="plus" size={15} tintColor={colors.wizardMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Add a player" placeholderTextColor={colors.wizardDisabledInk}
          maxLength={40} autoCorrect={false} autoCapitalize="words" returnKeyType="done" accessibilityLabel="Add a player" style={styles.input} />
      </View>
      {results.map((account) => (
        <Pressable key={account.id} accessibilityRole="button" accessibilityLabel={`Invite ${account.name}`} style={({ pressed }) => [styles.result, pressed && styles.pressed]}
          onPress={() => { onInvite({ name: account.name, profileId: account.id, handicap: null }); clear(); }}>
          <Avatar name={account.name} size={32} />
          <View style={styles.rowText}>
            <Text style={styles.rowName} numberOfLines={1}>{account.name}</Text>
            <Text style={styles.rowNote}>@{account.username}</Text>
          </View>
          <Text style={styles.invite}>Invite</Text>
        </Pressable>
      ))}
      {guest && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${guest} as guest`} style={({ pressed }) => [styles.result, pressed && styles.pressed]}
          onPress={() => { onGuest(guest); clear(); }}>
          <Avatar name={guest} size={32} />
          <Text style={[styles.rowName, styles.flex]} numberOfLines={1}>{`Add “${guest}” as guest`}</Text>
        </Pressable>
      )}
      {problem && text.length >= 2 ? <Text style={styles.error}>{problem}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  list: { gap: 6 },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  rowText: { flex: 1, minWidth: 0 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  remove: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center", marginRight: -8 },
  block: { gap: 6 },
  inputBox: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  input: { flex: 1, minHeight: 44, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  result: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: radius.control, backgroundColor: "rgba(201,168,110,0.14)" },
  pressed: { opacity: 0.8 },
  invite: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  flex: { flex: 1 },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
