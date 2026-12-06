import { type ReactNode } from "react";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { socialDisplay, socialLabel } from "@/lib/profile/profileSocials";
import { Avatar } from "~/components/Avatar.tsx";
import { SocialIcon } from "~/components/profile/SocialIcon.tsx";
import { assetUrl } from "~/lib/api.ts";
import type { ProfileModel } from "~/lib/profileTypes.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, minTap } from "~/lib/theme.ts";
import { signedHandicap } from "~/lib/profileUi.ts";
import { MessagesIcon } from "~/components/messages/MessagesIcon.tsx";

export type ProfileTab = "overview" | "rounds" | "stats";
const TABS: { key: ProfileTab; label: string }[] = [{ key: "overview", label: "Overview" }, { key: "rounds", label: "Rounds" }, { key: "stats", label: "Stats" }];

/**
 * A profile's maroon top (website ProfileView): mine = back · search (+ friend-request badge) · messages, photo with the edit pencil on it, name,
 * @username, Friends · Rounds · Handicap; someone else's = Back + `actions` in the top row, then the same photo / name / @username / Friends · Rounds · Handicap as mine
 * (Add friend / Compare). Under it the About strip: the bio on the left (65%, 4 lines max) and up to 4 socials stacked
 * on the right (owner 2026-11-30; the old measured column could squeeze the bio to nothing). The strip is always 4 lines tall, so the
 * top of every profile is the same height whatever is filled in. Then the tabs (greyed out on a Private profile).
 */
export function ProfileHero({ profile, friends, requests = 0, tab, onTab, onFriends, actions, nameAction, onBack, onLive, topInset = 0 }: {
  profile: ProfileModel; friends: number | null; requests?: number; tab: ProfileTab; onTab: (tab: ProfileTab) => void; onFriends?: () => void; actions?: ReactNode; onBack?: () => void;
  /** Someone else's profile: a box on the right of the name line, under the top row's last box (the Friends box, owner 2026-12-01). */
  nameAction?: ReactNode;
  /** Someone else's profile, in a round I may watch: a small "Live now" pill on the @username line (friends live rounds spec). */
  onLive?: () => void;
  /** The clock's height: the head runs up behind it. */
  topInset?: number;
}) {
  const { identity, isOwner } = profile;
  const isPrivate = profile.access === "private";
  const handicap = signedHandicap(profile.modernStats?.handicapIndex);
  const rounds = String(profile.modernStats?.roundsPlayed ?? 0);
  const friendsText = friends === null ? "—" : String(friends);
  const photo = <Avatar name={identity.displayName || identity.username} photoUrl={identity.avatarSrc ? assetUrl(identity.avatarSrc) : null} size={86} />;
  const stat = (label: string, value: string, onPress?: () => void) => (
    <Pressable key={label} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );

  return (
    <GoldBox flushTop topGlow={false} outline="none" style={[styles.hero, { paddingTop: topInset }]}>
      <View style={styles.iconRow}>
        {isOwner ? (
          <>
            {onBack && <Icon name="chevron.left" label="Back" onPress={onBack} />}
            <View style={styles.flex} />
            {/* Search, then Messages in the corner (owner 2026-12-01); the pencil moved onto the photo. */}
            <Icon name="magnifyingglass" label="Search golfers" onPress={() => router.push("/profile/search")} badge={requests} />
            <MessagesIcon />

          </>
        ) : (
          <>
            <Icon name="chevron.left" label="Back" onPress={() => router.back()} />
            {/* Someone else's profile: their boxes (Add friend / Invite / Message / Compare) sit up here, between Back
                and the right side, where my profile has Search and Messages (owner 2026-12-01). */}
            <View style={styles.topActions}>{actions}</View>
          </>
        )}
      </View>

      {/* Mine and someone else's look the same (owner 2026-12-01): photo, name (white), @username (gold), then
          Friends · Rounds · Handicap. A Private profile hides its friends count (no lock icon, owner 2026-12-02). */}
      {isOwner ? (
        <View style={styles.row}>
          {/* Edit profile: a small see-through pencil circle half over the photo's bottom right (owner 2026-12-01). */}
          <View>
            {photo}
            {identity.canEditBio && <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" hitSlop={8} onPress={() => router.push("/profile/edit")}
              style={({ pressed }) => [styles.editBadge, pressed && { opacity: 0.7 }]}>
              <SymbolView name="pencil" size={16} tintColor={colors.maroon900} />
            </Pressable>}
          </View>
          <View style={styles.flex}>
            <Text style={[styles.name, styles.down]} numberOfLines={1}>{identity.displayName}</Text>
            <Text style={[styles.username, styles.down]} numberOfLines={1}>@{identity.username}</Text>
            <View style={styles.stats}>{[stat("Friends", friendsText, onFriends), stat("Rounds", rounds), stat("Handicap", handicap)]}</View>
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          {photo}
          <View style={styles.flex}>
            <View style={styles.nameLine}>
              <Text style={[styles.name, styles.flex, styles.down]} numberOfLines={1}>{identity.displayName}</Text>
              {/* Only the Friends box moves down, to sit centered on the name + @username, with more room under Compare (owner 2026-12-01). */}
              {nameAction ? <View style={styles.nameActionDown}>{nameAction}</View> : null}
            </View>
            <View style={[styles.usernameLine, styles.down]}>
              <Text style={[styles.username, styles.flex, { marginTop: 0 }]} numberOfLines={1}>@{identity.username}</Text>
              {onLive && <Pressable accessibilityRole="button" accessibilityLabel="Live now: follow their round" hitSlop={8} onPress={onLive} style={styles.livePill}><Text style={styles.livePillText}>● LIVE NOW</Text></Pressable>}
            </View>
            <View style={styles.stats}>{[stat("Friends", isPrivate ? "—" : friendsText, isPrivate ? undefined : onFriends), stat("Rounds", rounds), stat("Handicap", handicap)]}</View>
          </View>
        </View>
      )}

      {/* Bio on the left (65%) · 8px · thin line · 4px · socials (logo · 4px · @username); with no socials the bio gets the whole width and there's no line. */}
      <View style={styles.about}>
        <View style={identity.links.length > 0 ? styles.bioColumn : styles.flex}>
          {identity.bio ? <Text style={styles.bio} numberOfLines={ABOUT_LINES}>{identity.bio}</Text> : null}
        </View>
        {identity.links.length > 0 && <View style={styles.aboutDivider} />}
        {identity.links.length > 0 && (
          <View style={styles.socials}>
            {identity.links.slice(0, 4).map((social) => (
              <Pressable key={social.platform} accessibilityRole="link" accessibilityLabel={`${socialLabel(social.platform)}: ${socialDisplay(social)}`}
                hitSlop={{ top: 3, bottom: 3 }} style={styles.socialLine} onPress={() => { Linking.openURL(social.url).catch(() => {}); }}>
                <View style={styles.socialIcon}><SocialIcon platform={social.platform} size={SOCIAL_ICON} color={colors.avatarGold} /></View>
                <Text style={[styles.socialText, styles.flex]} numberOfLines={1}>{socialDisplay(social)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable key={t.key} accessibilityRole="tab" disabled={isPrivate} accessibilityState={{ selected: tab === t.key, disabled: isPrivate }} onPress={() => onTab(t.key)} style={styles.tab}>
            <Text style={[styles.tabText, tab === t.key && !isPrivate && styles.tabOn, isPrivate && styles.tabOff]}>{t.label}</Text>
            {tab === t.key && !isPrivate && <View style={styles.tabBar} />}
          </Pressable>
        ))}
      </View>
    </GoldBox>
  );
}

function Icon({ name, label, onPress, badge = 0 }: { name: "magnifyingglass" | "chevron.left"; label: string; onPress: () => void; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge} friend requests` : label} onPress={onPress} style={styles.icon}>
      <SymbolView name={name} size={name === "chevron.left" ? 24 : 23} tintColor={colors.cream} />
      {badge > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text></View>}
    </Pressable>
  );
}

const ABOUT_LINES = 4;
const ABOUT_LINE = 16;
const SOCIAL_ICON = 13;

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  hero: { paddingHorizontal: 20, paddingBottom: 4 },
  iconRow: { flexDirection: "row", alignItems: "center", height: minTap + 8, marginHorizontal: -8 },
  icon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#d64545" },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
  // 8px closer to the top row (owner 2026-12-01): everything under it moves up 8 and the maroon box is 8 shorter.
  row: { flexDirection: "row", alignItems: "center", gap: 20, marginTop: -4 },
  // Centered on the photo's edge at the bottom right, so it sits half on, half off.
  // A see-through white circle with a maroon pencil (owner 2026-12-01).
  editBadge: { position: "absolute", right: -5, bottom: -5, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.8)" },
  // Name sits right on top of the @username (owner 2026-12-01): a tight line height, no gap between them.
  name: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 20, color: colors.cream },
  // Someone else's profile: the name sits at the bottom of its line (next to the taller Friends box), so it stays close to the @username.
  nameLine: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  // The Friends box drawn 20px lower than its spot: centered on the name + @username (they sit 8px low), nothing else moves.
  nameActionDown: { top: 20 },
  // Name + @username sit 8px lower than their spot (owner 2026-12-01); the stats and the Friends box don't move.
  down: { top: 8 },
  // 4px closer still (owner 2026-12-01).
  usernameLine: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: -4 },
  username: { marginTop: -4, fontFamily: fonts.semibold, fontSize: 13, color: colors.avatarGold },
  livePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.goldBright },
  livePillText: { fontFamily: fonts.capsBold, fontSize: 10, letterSpacing: 0.8, color: colors.maroon900 },
  stats: { flexDirection: "row", marginTop: 10 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  statLabel: { fontFamily: fonts.regular, fontSize: 13, color: "rgba(251,248,241,0.7)" },
  // 4 lines × 16 = the strip's fixed height; 4 socials × 16 fill it exactly.
  about: { marginTop: 10, height: ABOUT_LINES * ABOUT_LINE, flexDirection: "row" },
  // Bio text ends 24px before 65%, then the 8px gap, so the line sits at 65% − 16px (owner 2026-11-30).
  bioColumn: { width: "65%", paddingRight: 24, marginRight: -16 },
  aboutDivider: { width: StyleSheet.hairlineWidth * 2, backgroundColor: "rgba(220,196,149,0.4)" },
  bio: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: ABOUT_LINE, color: "rgba(251,248,241,0.85)" },
  socials: { flex: 1, minWidth: 0, paddingLeft: 6 },
  // One social per bio line: same 16px line, same font size, so the two columns' lines sit level.
  socialLine: { height: ABOUT_LINE, flexDirection: "row", alignItems: "center", gap: 6 },
  // Every logo in the same 13px box, so all the @usernames start at the exact same spot.
  socialIcon: { width: SOCIAL_ICON, height: ABOUT_LINE, alignItems: "center", justifyContent: "center" },
  socialText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: ABOUT_LINE, color: colors.avatarGold, includeFontPadding: false, textAlignVertical: "center" },
  topActions: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6, marginRight: 8 },
  // The tab words start exactly 12px under the 4-line About strip (owner 2026-11-30); the box still gives a full tap height.
  tabs: { flexDirection: "row", marginTop: 12 },
  tab: { flex: 1, alignItems: "center", justifyContent: "flex-start", minHeight: minTap },
  tabText: { fontFamily: fonts.semibold, fontSize: 17, color: "rgba(251,248,241,0.65)" },
  tabOn: { fontFamily: fonts.bold, color: colors.cream },
  tabOff: { color: "rgba(251,248,241,0.3)" },
  tabBar: { marginTop: 6, width: 32, height: 3, borderRadius: 2, backgroundColor: colors.avatarGold },
});

