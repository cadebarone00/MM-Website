import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { router } from "expo-router";
import { Text } from "~/components/Text.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { showToast } from "~/components/Toast.tsx";
import { followCountLabel } from "@/lib/platform/liveFollows";
import { followLabel, type SocialList, type SocialPerson } from "@/lib/platform/roundSocial";
import { SHARE_ICON, shareLink } from "~/lib/shareLink.ts";
import { shareUrl } from "~/lib/api.ts";
import { useRoundSocial } from "~/lib/useRoundSocial.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

/**
 * The round sheet's top bar (owner 2026-12-23, docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md):
 *   golfer, live:   [♥ 12]          [Followers 8] [Share] [⚙]
 *   golfer, after:  [♥ 12]           [Followed 8] [Share] [⚙]
 *   watcher, live:  [♥ 12]       [Follow Round 8] [Share]
 *   watcher, after: [♥ 12]           [Followed 8] [Share]
 * Tap a number → who. After the round a follower can remove themselves from Followed. Not switched on yet / not allowed
 * → Share (+ gear) only. Fixed sizes: nothing moves as counts or states change.
 */
type Open = { list: SocialList; title: string } | null;

export function useRoundTopBar({ profileId, roundKey, username, name, live, gear }: {
  profileId: string; roundKey: string | null; username: string | null; name: string;
  /** Live round → share the live link; a saved round → their profile. */ live: boolean; gear?: ReactNode;
}): { topBar: ReactNode; innerSheet: ReactNode | null } {
  const controls = useRoundSocial(profileId, roundKey);
  const { social } = controls;
  const [open, setOpen] = useState<Open>(null);
  const ready = social && social !== "off" ? social : null;

  const share = username ? () => void shareLink({ url: shareUrl(live ? `/profile/${username}/live` : `/profile/${username}`), text: `${name}'s round on Balata` })
    .then((ok) => { if (!ok) showToast("Couldn't share. Try again."); }) : null;

  const left = <View style={styles.likeSlot}>
    {ready && <>
      <Pressable accessibilityRole="button" accessibilityLabel={ready.liked ? "Unlike" : "Like"} accessibilityState={{ selected: ready.liked }} disabled={ready.mine}
        onPress={controls.toggleLike} hitSlop={6} style={({ pressed }) => [styles.heart, pressed && styles.pressed]}>
        <SymbolView name={ready.liked ? "heart.fill" : "heart"} size={22} tintColor={ready.liked ? colors.goldBright : colors.white} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${ready.likes} likes. See who liked it`} disabled={ready.likes === 0}
        onPress={() => setOpen({ list: "likes", title: "Liked by" })} hitSlop={6} style={({ pressed }) => [styles.countTouch, pressed && styles.pressed]}>
        <Text style={styles.count}>{followCountLabel(ready.likes)}</Text>
      </Pressable>
    </>}
  </View>;

  const label = ready ? followLabel(ready) : "";
  // Watcher, live: the label toggles, the number opens the list. Golfer or after the round: the whole pill opens the list.
  const toggles = !!ready && !ready.mine && ready.phase === "live";
  const filled = !!ready && toggles && ready.following;
  const follow = ready && <View style={[styles.pill, filled && styles.pillFilled]}>
    <Pressable accessibilityRole="button" accessibilityState={toggles ? { selected: ready.following } : undefined}
      accessibilityLabel={toggles ? label : `${label}. See who`}
      onPress={toggles ? controls.toggleFollow : () => setOpen({ list: "follows", title: label })} hitSlop={4} style={({ pressed }) => [styles.pillPart, pressed && styles.pressed]}>
      <Text style={[styles.pillText, filled && styles.pillTextFilled]}>{label}</Text>
    </Pressable>
    {ready.follows > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`${ready.follows} following. See who`}
      onPress={() => setOpen({ list: "follows", title: ready.phase === "after" ? "Followed" : "Followers" })} hitSlop={4} style={({ pressed }) => [styles.pillPart, styles.pillCount, pressed && styles.pressed]}>
      <Text style={[styles.pillText, filled && styles.pillTextFilled]}>{followCountLabel(ready.follows)}</Text>
    </Pressable>}
  </View>;

  const topBar = <View style={styles.bar} pointerEvents="box-none">
    {left}
    <View style={styles.right}>
      {follow}
      {share && <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={share} style={({ pressed }) => [styles.icon, pressed && styles.pressed]}>
        <SymbolView name={SHARE_ICON} size={20} tintColor={colors.goldBright} />
      </Pressable>}
      {gear}
    </View>
  </View>;

  const innerSheet = open && ready ? <RoundPeopleSheet title={open.title} load={() => controls.people(open.list)}
    canRemoveMe={open.list === "follows" && ready.phase === "after" && !ready.mine && ready.following}
    onRemoveMe={() => { controls.removeMe(); setOpen(null); }} onClose={() => setOpen(null)} /> : null;
  return { topBar, innerSheet };
}

/** Liked by / Followers / Followed: newest first, tap someone → their profile; "Remove me" beside the title after the round if I followed. */
export function RoundPeopleSheet({ title, load, canRemoveMe, onRemoveMe, onClose }: { title: string; load: () => Promise<SocialPerson[] | null>; canRemoveMe: boolean; onRemoveMe: () => void; onClose: () => void }) {
  const [people, setPeople] = useState<SocialPerson[] | null | "failed">(null);
  useEffect(() => {
    let active = true;
    void load().then((list) => { if (active) setPeople(list ?? "failed"); });
    return () => { active = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SlideUp onClose={onClose}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {canRemoveMe && <Pressable accessibilityRole="button" onPress={onRemoveMe} hitSlop={6} style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
          <Text style={styles.removeText}>Remove me</Text>
        </Pressable>}
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {people === "failed" && <Text style={styles.sub}>Couldn't load this. Try again.</Text>}
        {Array.isArray(people) && people.length === 0 && <Text style={styles.sub}>No one yet</Text>}
        {Array.isArray(people) && people.map((p) => {
          return <View key={p.profileId} style={styles.row}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${p.name} profile`} disabled={!p.username}
              onPress={() => { if (p.username) { onClose(); router.push({ pathname: "/profile/[username]", params: { username: p.username } }); } }}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
              <Avatar name={p.name} photoUrl={p.photoUrl} size={40} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                {!!p.username && <Text style={styles.user} numberOfLines={1}>@{p.username}</Text>}
              </View>
            </Pressable>
          </View>;
        })}
      </ScrollView>
    </SlideUp>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 4, left: 12, right: 12, zIndex: 2, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  likeSlot: { width: 96, height: 44, flexDirection: "row", alignItems: "center" },
  heart: { width: 36, height: 44, alignItems: "center", justifyContent: "center" },
  countTouch: { minWidth: 44, height: 44, justifyContent: "center" },
  count: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  right: { flexDirection: "row", alignItems: "center", gap: 4 },
  pill: { height: 36, flexDirection: "row", alignItems: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, marginRight: 4 },
  pillFilled: { backgroundColor: colors.goldBright },
  pillPart: { height: 36, paddingHorizontal: 12, justifyContent: "center" },
  pillCount: { paddingLeft: 0 },
  pillText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  pillTextFilled: { color: colors.page },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.7 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: minTap },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sub: { paddingHorizontal: gutter, marginTop: 4, fontFamily: fonts.regular, fontSize: 14, color: colors.tripLabel },
  list: { paddingTop: 12, paddingBottom: 96 },
  row: { minHeight: minTap + 8, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter },
  person: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  user: { fontFamily: fonts.regular, fontSize: 13, color: colors.tripLabel },
  remove: { minHeight: minTap, justifyContent: "center" },
  removeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
});
