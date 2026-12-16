import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { followCountLabel } from "@/lib/platform/liveFollows";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { useTripFollowers } from "~/lib/useTripFollowers.ts";

/** Balata Live followers with an account (owner 2026-12-16); the count above includes followers without one. */
export function TripFollowersSheet({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const followers = useTripFollowers(tripId, true);
  const data = followers && followers !== "off" ? followers : null;
  const list = data?.list ?? [];
  const others = data ? data.count - list.length : 0;
  return (
    <SlideUp onClose={onClose}>
      <Text style={styles.title} accessibilityRole="header">Followers</Text>
      <Text style={styles.sub}>{data ? `${followCountLabel(data.count) || "No"} following on Balata Live` : followers === "off" ? "Following isn't switched on yet" : " "}</Text>
      <ScrollView contentContainerStyle={styles.list}>
        {list.map((p) => <Pressable key={p.profileId} accessibilityRole="button" accessibilityLabel={`${p.name} profile`} disabled={!p.username}
          onPress={() => { if (p.username) { onClose(); router.push({ pathname: "/profile/[username]", params: { username: p.username } }); } }}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
          <Avatar name={p.name} photoUrl={p.photoUrl} size={40} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
            {!!p.username && <Text style={styles.user} numberOfLines={1}>@{p.username}</Text>}
          </View>
        </Pressable>)}
        {others > 0 && <Text style={styles.sub}>{others === 1 ? "1 more without an account" : `${followCountLabel(others)} more without an account`}</Text>}
      </ScrollView>
      <SheetClose onPress={onClose} corner />
    </SlideUp>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  title: { paddingHorizontal: gutter, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sub: { paddingHorizontal: gutter, marginTop: 4, fontFamily: fonts.regular, fontSize: 14, color: colors.tripLabel },
  list: { paddingTop: 12, paddingBottom: 96 },
  row: { minHeight: minTap + 8, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: gutter },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  user: { fontFamily: fonts.regular, fontSize: 13, color: colors.tripLabel },
});
const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
