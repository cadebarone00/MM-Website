import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMessageBadge } from "~/lib/useMessages.ts";
import { colors, fonts } from "~/lib/theme.ts";

/** The paper plane at the top of my Profile (spec "Feature: Messages"): opens Messages; red count = unread chats + requests. */
export function MessagesIcon() {
  const badge = useMessageBadge();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `Messages, ${badge} new` : "Messages"} onPress={() => router.push("/messages")} style={styles.icon}>
      <SymbolView name="paperplane" size={23} tintColor={colors.cream} />
      {badge > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text></View>}
    </Pressable>
  );
}

/** "Message" on someone else's profile: opens our chat (or a new one). */
export function MessageButton({ profileId }: { profileId: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/messages/[id]", params: { id: profileId } })} style={styles.pill}>
      <SymbolView name="bubble.left" size={15} tintColor={colors.cream} /><Text style={styles.pillText}>Message</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#d64545" },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
  pill: { flex: 1, minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(251,248,241,0.12)" },
  pillText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
});
