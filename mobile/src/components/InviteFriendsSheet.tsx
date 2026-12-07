import { useTripColors } from "~/lib/tripModContext.ts";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { minutesUntilRetry, type EventKind, type FriendInviteList, type InviteFriend } from "@/lib/platform/eventInvites";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchRow } from "~/components/Search.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";

/**
 * Invite friends (project_specs.md "Invite friends to a Trip, Tourney or League from the app", approved 2026-12-01), used
 * by Trip, Tourney and League Settings. Shows nothing unless I may invite (the organizer, or any player once the
 * organizer turns "Players can invite friends" on). The organizer also gets that switch; it saves straight away.
 * `Box` wraps what shows (each Settings screen's own section look), so nothing empty is drawn for players who can't invite.
 */
export function InviteFriends({ kind, id, Box = Plain, stagedPermission }: { kind: EventKind; id: string; Box?: (props: { children: ReactNode }) => ReactNode; stagedPermission?: { value: boolean | null; onChange: (on: boolean) => void } }) {
  const [list, setList] = useState<FriendInviteList | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const reply = await apiJson<{ list?: FriendInviteList }>(`/api/app/invites/friends?kind=${kind}&id=${encodeURIComponent(id)}`);
    if (reply.ok && reply.body.list) setList(reply.body.list);
  }, [kind, id]);
  useEffect(() => { void load(); }, [load]);

  // One save at a time (the switch is off while saving), so the server always ends up with what the switch shows.
  async function setPlayers(on: boolean) {
    if (!list || saving) return;
    setSaving(true);
    setError(null);
    setList((l) => l && { ...l, playersCanInvite: on });
    const reply = await apiJson("/api/app/invites/setting", { method: "POST", body: { kind, id, on } });
    setSaving(false);
    if (!reply.ok) { setList((l) => l && { ...l, playersCanInvite: !on }); setError(reply.error || "Couldn't save. Try again."); }
  }

  if (!list || (!list.canInvite && !list.isOrganizer)) return null;
  return <Box>
    {list.canInvite && <Pressable accessibilityRole="button" onPress={() => { Haptics.selectionAsync().catch(() => {}); setOpen(true); }} style={styles.button}>
      <Text style={styles.buttonText}>{kind === "trip" ? "Invite players" : "Invite friends"}</Text>
    </Pressable>}
    {list.isOrganizer && (kind !== "trip" || stagedPermission) && <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{kind === "trip" ? "Players can invite other players" : "Players can invite friends"}</Text>
        {kind !== "trip" && <Text style={styles.muted}>{list.playersCanInvite ? "Everyone in it can invite their friends." : "Only you can invite."}</Text>}
      </View>
      <Switch value={stagedPermission?.value ?? list.playersCanInvite} disabled={saving || (stagedPermission != null && stagedPermission.value === null)} onValueChange={(on) => stagedPermission ? stagedPermission.onChange(on) : void setPlayers(on)} trackColor={{ true: colors.goldBright }} accessibilityLabel={kind === "trip" ? "Players can invite other players" : "Players can invite friends"} />
    </View>}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <InviteFriendsSheet visible={open} kind={kind} id={id} friends={list.friends} close={() => { setOpen(false); void load(); }} />
  </Box>;
}

function Plain({ children }: { children: ReactNode }) { return <View style={styles.plain}>{children}</View>; }

/**
 * The 85% slide-up: my friends, a search box, and Invite / Resend next to each. Every send is a new card in our chat;
 * at most 5 sends to one friend in 30 minutes (spec "Invites cleanup" 2026-12-06), then "Wait N min".
 */
function InviteFriendsSheet({ visible, kind, id, friends, close }: { visible: boolean; kind: EventKind; id: string; friends: InviteFriend[]; close: () => void }) {
  const tripColors = useTripColors();
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<Record<string, true>>({});
  const [retry, setRetry] = useState<Record<string, string | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  function finish() { setQuery(""); setSent({}); setRetry({}); setErrors({}); close(); }

  async function invite(friend: InviteFriend) {
    Haptics.selectionAsync().catch(() => {});
    setSent((s) => ({ ...s, [friend.id]: true }));
    setErrors(({ [friend.id]: _, ...rest }) => rest);
    const reply = await apiJson<{ retryAt?: string | null }>("/api/app/invites/friends", { method: "POST", body: { kind, id, friend: friend.id } });
    if (reply.ok) setRetry((r) => ({ ...r, [friend.id]: reply.body.retryAt ?? null }));
    else {
      setSent(({ [friend.id]: _, ...rest }) => rest);
      setErrors((e) => ({ ...e, [friend.id]: reply.error || "Couldn't invite. Try again." }));
    }
  }

  const words = query.trim().toLowerCase().replace(/^@/, "");
  const shown = words ? friends.filter((f) => f.name.toLowerCase().includes(words) || (f.username ?? "").toLowerCase().includes(words)) : friends;

  return <Modal visible={visible} presentationStyle="pageSheet" animationType="slide" onRequestClose={finish}>
    <View style={[styles.page, { backgroundColor: tripColors.maroon900 }]}>
      <View style={styles.header}><Text style={styles.title} accessibilityRole="header">Invite friends</Text></View>
      {friends.length > 0 && <SearchBar value={query} onChange={setQuery} placeholder="Search your friends" />}
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {friends.length === 0 ? <SearchNote>No friends yet. Find golfers in Profile → Search.</SearchNote>
          : shown.length === 0 ? <SearchNote>No friends match.</SearchNote>
          : shown.map((f) => {
            const wait = minutesUntilRetry(f.id in retry ? retry[f.id] : f.retryAt, Date.now());
            const done = f.status === "joined" ? "Joined" : sent[f.id] ? "Sent" : wait ? `Wait ${wait} min` : null;
            const label = f.status === "invited" ? "Resend" : "Invite";
            return <View key={f.id}>
              <SearchRow title={f.name} subtitle={f.username ? `@${f.username}` : undefined} person={{ name: f.name, photoUrl: f.photoUrl }}
                end={done
                  ? <View style={[styles.invite, styles.done]}><Text style={[styles.inviteText, styles.doneText]}>{done}</Text></View>
                  : <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${f.name}`} onPress={() => void invite(f)} style={styles.invite}><Text style={styles.inviteText}>{label}</Text></Pressable>} />
              {errors[f.id] ? <Text accessibilityRole="alert" style={styles.error}>{errors[f.id]}</Text> : null}
            </View>;
          })}
      </ScrollView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  plain: { gap: 12 },
  button: { minHeight: minTap, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: colors.goldBright, paddingHorizontal: 16 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  toggle: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12 },
  toggleLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchFaint },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon, paddingTop: 6 },
  page: { flex: 1, backgroundColor: colors.maroon900, paddingHorizontal: gutter, paddingTop: gutter },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  list: { paddingVertical: 12, paddingBottom: 48 },
  invite: { minWidth: 84, minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: colors.goldBright, paddingHorizontal: 12 },
  inviteText: { fontFamily: fonts.bold, fontSize: 14, color: colors.maroon900 },
  done: { backgroundColor: "rgba(251,248,241,0.12)" },
  doneText: { color: colors.searchFaint },
});
