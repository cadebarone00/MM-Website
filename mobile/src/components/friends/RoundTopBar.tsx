import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";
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
import { SendRoundSheet } from "~/components/friends/SendRoundSheet.tsx";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";

/**
 * The round sheet's Like / Follow / Share row (owner 2026-12-23, docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md).
 * It sits on the "Comments 3" row in the scorecard box (owner 2026-12-24); the gear stays at the top right of the sheet.
 *   golfer, live:   [♥ 12] [Followers 8]                [Share]
 *   golfer, after:  [♥ 12] [Followed 8]                 [Share]
 *   watcher, live:  [Follow 8] [♥ 12] [Share]
 *   watcher, after: [♥ 12] [Followed 8]                 [Share]
 * Tap a number → who. After the round a follower can remove themselves from Followed. Not switched on yet / not allowed
 * → Share (+ gear) only. Fixed sizes: nothing moves as counts or states change.
 */
type Open = { list: SocialList; title: string } | { list: "send" } | null;

export function useRoundTopBar({ profileId, roundKey, username, name, live }: {
  profileId: string; roundKey: string | null; username: string | null; name: string;
  /** Live round → share the live link; a saved round → their profile. */ live: boolean;
}): { socialRow: ReactNode; innerSheet: ReactNode | null } {
  const controls = useRoundSocial(profileId, roundKey);
  const { social } = controls;
  const [open, setOpen] = useState<Open>(null);
  const ready = social && social !== "off" ? social : null;

  const share = username ? () => void shareLink({ url: shareUrl(live ? `/profile/${username}/live` : `/profile/${username}`), text: `${name}'s round on Balata` })
    .then((ok) => { if (!ok) showToast("Couldn't share. Try again."); }) : null;

  // Every count shows, 0 included (owner 2026-12-24).
  const count = (n: number) => n > 0 ? followCountLabel(n) : "0";
  // A light tap on the phone when you like or follow (owner 2026-12-24).
  const tapFeel = () => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  // Follow, then Like, then Share, all on the right of the Comments row (owner 2026-12-24). Each number sits the same
  // distance from its word / heart. Right-aligned, so a word changing (Follow → Following) never moves what's right of it.
  const label = ready ? followLabel(ready) : "";
  // Watcher, live: the word toggles, the number opens the list. Golfer or after the round: the word opens the list too.
  const toggles = !!ready && !ready.mine && ready.phase === "live";
  const follow = ready && <View style={styles.pair}>
    <Pressable accessibilityRole="button" accessibilityState={toggles ? { selected: ready.following } : undefined}
      accessibilityLabel={toggles ? label : `${label}. See who`}
      onPress={toggles ? () => { tapFeel(); controls.toggleFollow(); } : () => setOpen({ list: "follows", title: label })} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
      <Text style={styles.word} numberOfLines={1}>{label}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${ready.follows} following. See who`} disabled={ready.follows === 0}
      onPress={() => setOpen({ list: "follows", title: ready.phase === "after" ? "Followed" : "Followers" })} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
      <Text style={styles.count} numberOfLines={1}>{count(ready.follows)}</Text>
    </Pressable>
  </View>;

  const like = ready && <View style={styles.pair}>
    <Pressable accessibilityRole="button" accessibilityLabel={ready.liked ? "Unlike" : "Like"} accessibilityState={{ selected: ready.liked }} disabled={ready.mine}
      onPress={() => { tapFeel(); controls.toggleLike(); }} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
      <SymbolView name={ready.liked ? "heart.fill" : "heart"} size={21} tintColor={ready.liked ? colors.goldBright : colors.white} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${ready.likes} likes. See who liked it`} disabled={ready.likes === 0}
      onPress={() => setOpen({ list: "likes", title: "Liked by" })} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
      <Text style={styles.count} numberOfLines={1}>{count(ready.likes)}</Text>
    </Pressable>
  </View>;

  // Send in Messages, the paper plane (owner 2026-12-24): left of the outside Share, with how many people it went to.
  // A Private round can't be sent (only its golfer sees it), so no plane.
  // A trip round that hasn't started: the plane shows greyed out (owner 2026-12-24), no score for a card yet.
  const waiting = !!ready?.upcoming;
  const plane = ready && !ready.privateRound && <View style={[styles.pair, waiting && styles.greyed]}>
    <Pressable accessibilityRole="button" accessibilityLabel={waiting ? "Send in Messages. Opens when the round starts" : `Send in Messages. Sent to ${ready.sends}`}
      accessibilityState={{ disabled: waiting }}
      onPress={() => {
        if (waiting) { showToast("You can send it once the round starts."); return; }
        if (!ready.signedIn) { showToast("Create an account to send."); return; }
        setOpen({ list: "send" });
      }} hitSlop={10} style={({ pressed }) => [styles.pair, pressed && !waiting && styles.pressed]}>
      <SymbolView name="paperplane" size={21} tintColor={colors.white} />
      <Text style={styles.count} numberOfLines={1}>{count(ready.sends)}</Text>
    </Pressable>
  </View>;

  // Always the same height, so nothing below jumps while likes load.
  const socialRow = <View style={styles.bar}>
    <View style={{ flex: 1 }} />
    {follow}
    {like}
    {plane}
    {share && <Pressable accessibilityRole="button" accessibilityLabel="Share outside Balata" onPress={share} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
      <SymbolView name={SHARE_ICON} size={24} tintColor={colors.goldBright} />
    </Pressable>}
  </View>;

  const innerSheet = open?.list === "send" ? <SendRoundSheet onSend={controls.send} onClose={() => setOpen(null)} />
    : open && ready ? <RoundPeopleSheet title={open.title} load={() => controls.people(open.list)}
    canRemoveMe={open.list === "follows" && ready.phase === "after" && !ready.mine && ready.following}
    onRemoveMe={() => { controls.removeMe(); setOpen(null); }} onClose={() => setOpen(null)} /> : null;
  return { socialRow, innerSheet };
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
        {canRemoveMe && <Pressable accessibilityRole="button" onPress={onRemoveMe} hitSlop={8} style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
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

const ROW = 28;
const styles = StyleSheet.create({
  // The heart and the Share icon line up 16 from the sheet edges (their touch areas reach past the icons).
  // On the Comments row (owner 2026-12-24): fills the rest of it, Share at the far right on the box's 16pt edge.
  bar: { flex: 1, minWidth: 0, height: ROW, flexDirection: "row", alignItems: "center", gap: 18 },
  pair: { flexDirection: "row", alignItems: "center", gap: 6 },
  // The Comments word and its number use these same two styles (LiveEngagement.tsx boxTitle / boxCount).
  word: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  count: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  pressed: { opacity: 0.7 },
  greyed: { opacity: 0.35 },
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
