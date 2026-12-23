import { useTripColors } from "~/lib/tripModContext.ts";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { minutesUntilRetry, type EventKind, type FriendInviteList, type InviteFriend } from "@/lib/platform/eventInvites";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchRow } from "~/components/Search.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap, withAlpha, radius } from "~/lib/theme.ts";
import type { GolferResult } from "~/lib/friendsUi.ts";

/**
 * Invite friends (project_specs.md "Invite friends to a Trip, Tourney or League from the app", approved 2026-12-01), used
 * by Trip, Tourney and League Settings. Shows nothing unless I may invite (the organizer, or any player once the
 * organizer turns "Players can invite friends" on). The organizer also gets that switch; it saves straight away.
 * `Box` wraps what shows (each Settings screen's own section look), so nothing empty is drawn for players who can't invite.
 */
export function InviteFriends({ kind, id, Box = Plain, stagedPermission, trigger }: { /** Draws its own opener in place of the button (Trip Home's search box). */ trigger?: (open: () => void) => ReactNode; kind: EventKind; id: string; Box?: (props: { children: ReactNode }) => ReactNode; stagedPermission?: { value: boolean | null; onChange: (on: boolean) => void } }) {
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
  const show = () => { Haptics.selectionAsync().catch(() => {}); setOpen(true); };
  return <Box>
    {list.canInvite && (trigger ? trigger(show) : <Pressable accessibilityRole="button" onPress={show} style={styles.button}>
      <Text style={styles.buttonText}>{kind === "trip" ? "Invite in the app" : "Invite friends"}</Text>
    </Pressable>)}
    {list.isOrganizer && (kind !== "trip" || stagedPermission) && <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{kind === "trip" ? "Players can invite other players" : "Players can invite friends"}</Text>
        {kind !== "trip" && <Text style={styles.muted}>{list.playersCanInvite ? "Everyone in it can invite their friends." : "Only you can invite."}</Text>}
      </View>
      <Switch value={stagedPermission?.value ?? list.playersCanInvite} disabled={saving || (stagedPermission != null && stagedPermission.value === null)} onValueChange={(on) => stagedPermission ? stagedPermission.onChange(on) : void setPlayers(on)} trackColor={{ true: colors.goldBright }} accessibilityLabel={kind === "trip" ? "Players can invite other players" : "Players can invite friends"} />
    </View>}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <InviteFriendsSheet visible={open} kind={kind} id={id} friends={list.friends} focus={!!trigger} close={() => { setOpen(false); void load(); }} />
  </Box>;
}

function Plain({ children }: { children: ReactNode }) { return <View style={styles.plain}>{children}</View>; }

/**
 * The 85% slide-up: my friends, a search box, and Invite / Resend next to each. Every send is a new card in our chat;
 * at most 5 sends to one friend in 30 minutes (spec "Invites cleanup" 2026-12-06), then "Wait N min".
 */
function InviteFriendsSheet({ visible, kind, id, friends, focus = false, close }: { /** Open ready to type. */ focus?: boolean; visible: boolean; kind: EventKind; id: string; friends: InviteFriend[]; close: () => void }) {
  const tripColors = useTripColors();
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<Record<string, true>>({});
  const [retry, setRetry] = useState<Record<string, string | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"Users" | "Friends">("Users");
  const [users, setUsers] = useState<GolferResult[]>([]);
  const [searchError, setSearchError] = useState("");
  const words = query.trim().toLowerCase().replace(/^@/, "");
  useEffect(() => {
    if (!visible || kind !== "trip" || tab !== "Users" || words.length < 2) { setUsers([]); setSearchError(""); return; }
    setUsers([]);
    setSearchError("");
    const controller = new AbortController();
    const timer = setTimeout(() => { void apiJson<{ golfers?: GolferResult[] }>(`/api/profile/search?q=${encodeURIComponent(words)}`, { signal: controller.signal }).then(reply => {
      if (reply.ok) { setUsers(reply.body.golfers ?? []); setSearchError(""); }
      else if (reply.code !== "aborted") { setUsers([]); setSearchError(reply.error || "Couldn't search players."); }
    }); }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [visible, kind, tab, words]);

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

  const filteredFriends = words ? friends.filter((f) => f.name.toLowerCase().includes(words) || (f.username ?? "").toLowerCase().includes(words)) : friends;
  const shown: InviteFriend[] = kind !== "trip" || tab === "Friends" ? filteredFriends : words.length < 2 ? [] : [
    ...filteredFriends,
    ...users.filter(user => !friends.some(friend => friend.id === user.id)).map(user => ({ id: user.id, name: user.name, username: user.username, photoUrl: user.photoUrl, status: "none" as const })),
  ];

  return <Modal visible={visible} presentationStyle="pageSheet" animationType="slide" onRequestClose={finish}>
    <View style={[styles.page, { backgroundColor: tripColors.page }]}>
      <View style={styles.header}><Text style={styles.title} accessibilityRole="header">{kind === "trip" ? "Invite players" : "Invite friends"}</Text></View>
      {kind === "trip" && <View style={styles.tabs}>{(["Users", "Friends"] as const).map(name => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => setTab(name)} style={[styles.tab, tab === name && styles.tabSelected]}><Text style={styles.tabText}>{name}</Text></Pressable>)}</View>}
      {(kind === "trip" || friends.length > 0) && <SearchBar autoFocus={focus} value={query} onChange={setQuery} placeholder={kind === "trip" && tab === "Users" ? "Search players" : "Search your friends"} />}
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {kind === "trip" && tab === "Users" && words.length < 2 ? <SearchNote>Search by name or username.</SearchNote>
          : searchError && kind === "trip" && tab === "Users" ? <SearchNote>{searchError}</SearchNote>
          : (kind !== "trip" || tab === "Friends") && friends.length === 0 ? <SearchNote>No friends yet. Find golfers in Profile → Search.</SearchNote>
          : shown.length === 0 ? <SearchNote>{kind === "trip" && tab === "Users" ? "No players found." : "No friends match."}</SearchNote>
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
  button: { minHeight: minTap, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.goldBright, paddingHorizontal: 16 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  toggle: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12 },
  toggleLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchFaint },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon, paddingTop: 6 },
  page: { flex: 1, backgroundColor: colors.page, paddingHorizontal: gutter, paddingTop: gutter },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  tabs: { flexDirection: "row", gap: 8, paddingBottom: 12 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.15) },
  tabSelected: { borderBottomWidth: 2, borderBottomColor: colors.goldBright },
  tabText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  list: { paddingVertical: 12, paddingBottom: 48 },
  invite: { minWidth: 84, minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: colors.goldBright, paddingHorizontal: 12 },
  inviteText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  done: { backgroundColor: withAlpha(colors.cream, 0.12) },
  doneText: { color: colors.searchFaint },
});
