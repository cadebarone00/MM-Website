import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, TextInput, View, Keyboard } from "react-native";
import { Text } from "~/components/Text.tsx";
import FriendsPage from "~/app/profile/friends.tsx";
import type { RoundGuest, RoundPlayer } from "@/lib/platform/personalRound";
import { MAX_ROUND_PLAYERS } from "@/lib/platform/roundSetupForm";
import { Avatar } from "~/components/Avatar.tsx";
import { apiJson } from "~/lib/api.ts";
import { guestName, newGuestId } from "~/lib/setupHelpers.ts";
import { colors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";

type Account = { id: string; name: string; username: string; photoUrl?: string | null };

/**
 * Who's playing (website Players page): You (scorekeeper), friends with the app (search Maroon accounts → they get an
 * invite in the app) and guests by name (you keep their score). Up to 5 in all.
 */
export function PlayersEditor({ myName = "You", myPhoto = null, hostNote = "Scorekeeper", players, guests, onPlayers, onGuests, tees, myTee = 0, onMyTee, beforePlayer, max = MAX_ROUND_PLAYERS, maxNote, invitePlayer, invitationStatus }: {
  /** Something shown between me and each player / guest I add (Round Setup: the Attest switch, owner 2026-12-06). */
  beforePlayer?: (who: { key: string; name: string }) => ReactNode;
  /** Most players allowed (owner 2026-12-09: the game's limit, e.g. Match Play 4) and the note shown at it. */ max?: number; maxNote?: string;
  myName?: string; /** My profile photo (owner 2026-12-02: photos, not initials). */ myPhoto?: string | null;
  hostNote?: string; players: RoundPlayer[]; guests: RoundGuest[]; onPlayers: (next: RoundPlayer[]) => void; onGuests: (next: RoundGuest[]) => void;
  invitePlayer?: (player: RoundPlayer, photo?: string | null) => Promise<boolean>;
  invitationStatus?: Record<string, { status: string; photo: string | null }>;
  /** The course's tees (owner 2026-11-30: a tee chip on every row). None = no chips (no course yet, or a built scorecard). */
  tees?: TeeOption[]; myTee?: number; onMyTee?: (index: number) => void;
}) {
  const size = players.length + guests.length + 1;
  // Empty slots under the people already in (owner 2026-12-10): one per open spot; tap one to search / add there.
  const [adding, setAdding] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const open = Math.max(0, max - size);
  // Photos of the players I invite, from the search they were picked in.
  const [photos, setPhotos] = useState<Record<string, string | null>>({});
  // Everyone starts on my tee; a player's own pick is stored on them (name, rating, slope).
  const teeAt = (tee: RoundPlayer["tee"]) => { const i = tee ? tees?.findIndex((t) => t.name === tee.name) ?? -1 : -1; return i < 0 ? myTee : i; };
  const teeOf = (i: number) => { const t = tees![i]; return { name: t.name, rating: t.rating, slope: t.slope }; };
  const chip = (index: number, onPick: (i: number) => void, who: string) => tees?.length ? <TeeChip tees={tees} value={index} onPick={onPick} who={who} /> : null;
  return (
    <View style={styles.wrap}>
      <View style={styles.formation}>
        {[[0, 2, 4], [1, 3]].map((row, rowIndex) => <View key={rowIndex} style={styles.formationRow}>
          {row.map(index => {
            const members = [{ name: myName, photo: myPhoto, kind: "host", status: "joined" }, ...players.map(p => ({ name: p.name, photo: p.profileId ? invitationStatus?.[p.profileId]?.photo ?? photos[p.profileId] : null, kind: "player", status: p.profileId ? invitationStatus?.[p.profileId]?.status : undefined })), ...guests.map(g => ({ name: g.name, photo: null, kind: "guest", status: undefined }))];
            const member = members[index];
            return <View key={index} style={styles.formationSlot}>
              {member ? <LobbyMember key={`${index}:${member.name}:${member.photo ?? ""}:${member.status ?? ""}`} member={member} onPress={() => setEditing(index)} /> : <>
                <Pressable accessibilityRole="button" accessibilityLabel={index === size && open > 0 ? "Add a player" : "Player slot unavailable"} disabled={index !== size || open === 0} onPress={() => setAdding(index)} style={[styles.formationEmpty, (index !== size || open === 0) && styles.formationUnavailable]}><SymbolView name="plus" size={20} tintColor={colors.wizardMuted} /></Pressable>
                <Text numberOfLines={1} style={[styles.formationName, (index !== size || open === 0) && styles.formationUnavailable]}>Add Player</Text>
              </>}

            </View>;
          })}
        </View>)}
      </View>
      <Modal visible={adding !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setAdding(null)}>
        {adding !== null && <FriendsPage invite={{ taken: players.flatMap(p => p.profileId ? [p.profileId] : []), onClose: () => setAdding(null),
          onInvite: async (player, photo) => { if (invitePlayer && !await invitePlayer(player, photo)) return false; if (player.profileId) setPhotos(all => ({ ...all, [player.profileId!]: photo ?? null })); onPlayers([...players, player]); setAdding(null); return true; },
          onGuest: name => { onGuests([...guests, { id: newGuestId(), name, handicap: null }]); setAdding(null); } }} />}
      </Modal>
      <Modal visible={editing !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
        <View style={styles.sheet}>
          <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Player</Text><Pressable accessibilityRole="button" onPress={() => setEditing(null)}><Text style={styles.rowName}>Done</Text></Pressable></View>
          {editing === 0 && <Row name={myName} photo={myPhoto} note={hostNote} tee={chip(myTee, i => onMyTee?.(i), myName)} />}
          {players.map((player, i) => editing === i + 1 ? <Fragment key={player.profileId ?? i}>
            {beforePlayer?.({ key: player.profileId ?? `p${i}`, name: player.name })}
            <Row name={player.name} photo={player.profileId ? photos[player.profileId] : null} note="Selected" tee={chip(teeAt(player.tee), t => onPlayers(players.map((p, j) => j === i ? { ...p, tee: teeOf(t) } : p)), player.name)} onRemove={() => { onPlayers(players.filter((_, j) => j !== i)); setEditing(null); }} removeLabel={`Remove ${player.name}`} />
          </Fragment> : null)}
          {guests.map((guest, i) => editing === i + 1 + players.length ? <Fragment key={guest.id}>
            {beforePlayer?.({ key: guest.id, name: guest.name })}
            <Row name={guest.name} note="Guest" tee={chip(teeAt(guest.tee), t => onGuests(guests.map((g, j) => j === i ? { ...g, tee: teeOf(t) } : g)), guest.name)} onRemove={() => { onGuests(guests.filter((_, j) => j !== i)); setEditing(null); }} removeLabel={`Remove ${guest.name}`} />
          </Fragment> : null)}
        </View>
      </Modal>
      {open === 0 && maxNote && max < MAX_ROUND_PLAYERS ? <Text style={styles.note}>{maxNote}</Text> : null}
    </View>
  );
}

function LobbyMember({ member, onPress }: { member: { name: string; photo: string | null; kind: string; status?: string }; onPress: () => void }) {
  const [ready, setReady] = useState(!member.photo);
  const onReady = useCallback(() => setReady(true), []);
  const confirmed = member.kind === "player" && member.status === "joined";
  const joining = confirmed && !ready;
  const label = member.status === "invited" ? "Invited" : joining ? "Joined" : member.name;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${member.name}${member.status === "invited" ? ", invited" : confirmed ? ", joined" : ""}`} onPress={onPress}>
      <View style={member.status === "invited" ? { opacity: 0.45 } : undefined}><Avatar name={member.name} photoUrl={member.photo} size={52} onReady={onReady} /></View>
      {confirmed && ready && <View style={styles.accepted}><SymbolView name="checkmark" size={11} tintColor={colors.white} /></View>}
    </Pressable>
    <Text numberOfLines={1} style={styles.formationName}>{label}</Text>
    {member.kind === "guest" && <Text style={styles.rowNote}>Guest</Text>}
  </>;
}

function Row({ name, photo, note, onRemove, removeLabel, tee }: { name: string; photo?: string | null; note: string; onRemove?: () => void; removeLabel?: string; tee?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Avatar name={name} photoUrl={photo} size={32} />
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
        <Text style={styles.rowNote}>{note}</Text>
      </View>
      {tee}
      {onRemove && (
        <Pressable accessibilityRole="button" accessibilityLabel={removeLabel} onPress={onRemove} style={styles.remove}>
          <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} />
        </Pressable>
      )}
    </View>
  );
}

type TeeOption = { name: string; rating: number | null; slope: number | null; yards?: number };

/** A player's tee: a small chip ("Blue ▾"); tap for the course's tees (name, yards, rating / slope), pick one. */
function TeeChip({ tees, value, onPick, who }: { tees: TeeOption[]; value: number; onPick: (index: number) => void; who: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${who}'s tees: ${tees[value]?.name ?? ""}`} onPress={() => setOpen(true)} style={styles.chip}>
        <Text style={styles.chipText} numberOfLines={1}>{tees[value]?.name ?? "Tees"}</Text>
        <SymbolView name="chevron.down" size={10} tintColor={colors.goldBright} />
      </Pressable>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <View style={styles.sheetTop}>
            <Text style={styles.sheetTitle}>{who}</Text>
          </View>
          {tees.map((t, i) => (
            <Pressable key={`${t.name}-${i}`} accessibilityRole="button" accessibilityState={{ selected: i === value }} onPress={() => { onPick(i); setOpen(false); }}
              style={[styles.teeRow, i === value && styles.teeRowOn]}>
              <Text style={[styles.teeCell, styles.teeName]} numberOfLines={1}>{t.name}</Text>
              <Text style={styles.teeCell}>{t.yards ? `${t.yards.toLocaleString()} yds` : ""}</Text>
              <Text style={styles.teeCell}>{t.rating != null && t.slope != null ? `${t.rating} / ${t.slope}` : ""}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

/**
 * One box for everyone (owner 2026-11-30): type a name, tap a matching app account to invite them, or the last row to add
 * them as a guest (no app; you keep their score). Accounts load a moment after typing stops.
 */
export function AddPlayer({ taken, onInvite, onGuest, autoFocus = false, onDone }: { taken: string[]; onInvite: (player: RoundPlayer, photo?: string | null) => void; onGuest: (name: string) => void;
  /** An empty slot opened it: start typing straight away; leaving it empty closes the slot again. */ autoFocus?: boolean; onDone?: () => void }) {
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
  const addTop = () => {
    const top = results[0];
    if (top) { onInvite({ name: top.name, profileId: top.id, handicap: null }, top.photoUrl); clear(); }
    else if (guest) { onGuest(guest); clear(); }
  };
  return (
    <View style={styles.block}>
      <View style={styles.inputBox}>
        <SymbolView name="plus" size={15} tintColor={colors.wizardMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Add A Player" placeholderTextColor={colors.wizardDisabledInk}
          autoFocus={autoFocus} onBlur={() => { if (!query.trim()) onDone?.(); }}
          maxLength={40} autoCorrect={false} autoCapitalize="words" returnKeyType={guest || results.length ? "go" : "done"} accessibilityLabel="Add a player" style={styles.input}
          // Keyboard Add (owner 2026-12-09: testers tapped Next instead): the top account, else the guest.
          // An empty box: the return key closes the sheet (owner 2026-12-12: "it won't let me get out").
          onSubmitEditing={() => { if (!text) { Keyboard.dismiss(); onDone?.(); } else addTop(); }} blurOnSubmit={false} />
      </View>
      {results.map((account) => (
        <Pressable key={account.id} accessibilityRole="button" accessibilityLabel={`Invite ${account.name}`} style={({ pressed }) => [styles.result, pressed && styles.pressed]}
          onPress={() => { onInvite({ name: account.name, profileId: account.id, handicap: null }, account.photoUrl); clear(); }}>
          <Avatar name={account.name} photoUrl={account.photoUrl} size={32} />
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
  formation: { gap: 8, alignItems: "center" },
  formationRow: { flexDirection: "row", justifyContent: "center", gap: 12 },
  formationSlot: { width: 84, alignItems: "center", gap: 3 },
  formationUnavailable: { opacity: 0.3 },
  accepted: { position: "absolute", top: -2, right: -3, width: 21, height: 21, borderRadius: 11, backgroundColor: "rgba(30, 160, 91, 0.8)", alignItems: "center", justifyContent: "center" },
  formationEmpty: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderStyle: "dashed", borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  formationName: { maxWidth: 84, fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  list: { gap: 6 },
  row: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  rowText: { flex: 1, minWidth: 0 },
  chip: { maxWidth: 110, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold },
  chipText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  sheet: { flex: 1, backgroundColor: colors.page, paddingHorizontal: gutter, gap: 8 },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: gutter, paddingBottom: 8 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  done: { minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, justifyContent: "center" },
  doneText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  teeRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  teeRowOn: { borderColor: colors.gold, backgroundColor: withAlpha(colors.gold, 0.18) },
  teeCell: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  teeName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  remove: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center", marginRight: -8 },
  block: { gap: 6 },
  slot: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.wizardLine, borderRadius: radius.control },
  slotAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  slotText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  inputBox: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  input: { flex: 1, minHeight: 44, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  result: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderRadius: radius.control, backgroundColor: withAlpha(colors.gold, 0.14) },
  pressed: { opacity: 0.8 },
  invite: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  flex: { flex: 1 },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.wizardMuted },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
});
