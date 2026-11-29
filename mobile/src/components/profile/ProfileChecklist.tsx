import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ProfileModel } from "~/lib/profileTypes.ts";
import { colors, fonts, sectionShadow } from "~/lib/theme.ts";

/** Account-derived setup prompts. Unavailable sources never count as completed. */
export function ProfileChecklist({ profile, friends }: { profile: ProfileModel; friends: number | null }) {
  const roundsKnown = profile.rounds.status === "ok";
  const played = profile.rounds.status === "ok" && profile.rounds.value.some((round) => round.source !== "history" && round.source !== "legacy");
  const items: { title: string; detail: string; done: boolean; action?: () => void }[] = [
    { title: "Add a profile picture", detail: profile.identity.avatarSrc ? "Added" : "Make your profile your own", done: !!profile.identity.avatarSrc, action: () => router.push("/profile/edit") },
    { title: "Import rounds or link a handicap", detail: "Coming soon", done: false },
    { title: "Play your first round", detail: !roundsKnown ? "Round history unavailable" : played ? "Round saved" : "Get out and play", done: played, action: () => router.push({ pathname: "/courses/search", params: { for: "play" } }) },
    { title: "Add your first friend", detail: friends === null ? "Friends unavailable" : friends > 0 ? "Friend added" : "Find someone to play with", done: friends !== null && friends > 0, action: () => router.push("/profile/search") },
  ];
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>Get started</Text>
    <Text style={styles.subtitle}>Make the most of your profile</Text>
    {items.map((item) => <Pressable key={item.title} accessibilityRole={item.action ? "button" : "text"} accessibilityLabel={`${item.title}, ${item.done ? "completed" : item.detail}`} disabled={!item.action} onPress={item.action} style={styles.row}>
      <View style={[styles.circle, item.done && styles.circleDone]}>{item.done && <Ionicons name="checkmark" size={16} color={colors.maroon900} />}</View>
      <View style={styles.copy}><Text style={styles.label}>{item.title}</Text><Text style={styles.detail}>{item.detail}</Text></View>
      {item.action && <Ionicons name="chevron-forward" size={18} color={colors.wizardMuted} />}
    </Pressable>)}
  </View>;
}
const styles = StyleSheet.create({
  card: { ...sectionShadow, backgroundColor: colors.maroon900, borderRadius: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6, marginBottom: 8 },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 21 }, subtitle: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 14, marginTop: 2, marginBottom: 8 },
  row: { minHeight: 63, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center" },
  circleDone: { backgroundColor: colors.goldBright, borderColor: colors.goldBright }, copy: { flex: 1 }, label: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 }, detail: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13 },
});
