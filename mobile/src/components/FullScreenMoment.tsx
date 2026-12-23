import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, gutter } from "~/lib/theme.ts";

export type MomentButton = { label: string; onPress: () => void };

/**
 * Balata's house style for full-screen messages (owner request 2026-11-28; project_specs.md "Feature: Announcements"):
 * the maroon fade, art (an SF Symbol in gold rings, or an image), a gold eyebrow, a big title, the message, and up to 3
 * buttons: the first is the big outlined one, the second plain caps, the third a small underlined "no". Used by
 * announcements and "You're missing the action"; every future full-screen message should use it too.
 */
export function FullScreenMoment({ visible, eyebrow, title, body, hint, icon, imageUrl, buttons, onRequestClose }: {
  visible: boolean; eyebrow?: string | null; title: string; body?: string | null; hint?: string | null;
  icon?: string | null; imageUrl?: string | null; buttons: MomentButton[]; onRequestClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onRequestClose}>
      <LinearGradient colors={["#28634a", colors.page, "#09251a"]} locations={[0, 0.52, 1]} style={styles.page}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.image} contentFit="contain" />
              : <View style={styles.outer}><View style={styles.inner}><SymbolView name={(icon || "sparkles") as SymbolViewProps["name"]} size={58} tintColor={colors.goldBright} /></View></View>}
          </View>
          <View style={styles.copy}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            {body ? <Text style={styles.body}>{body}</Text> : null}
            {hint ? <Text style={styles.hint}>{hint}</Text> : null}
          </View>
          <View style={styles.actions}>
            {buttons.slice(0, 3).map((b, i) => (
              <Pressable key={`${i}:${b.label}`} accessibilityRole="button" onPress={b.onPress} style={i === 0 ? styles.primary : i === 1 ? styles.second : styles.third}>
                <Text style={i === 0 ? styles.primaryText : i === 1 ? styles.secondText : styles.thirdText}>{i < 2 ? b.label.toUpperCase() : b.label}</Text>
              </Pressable>
            ))}
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: gutter + 8, paddingBottom: 12, justifyContent: "space-between" },
  art: { flex: 1, minHeight: 140, alignItems: "center", justifyContent: "center" },
  image: { width: "100%", height: 220 },
  outer: { width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: colors.wizardLine, alignItems: "center", justifyContent: "center" },
  inner: { width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  copy: { alignItems: "center", paddingVertical: 18 },
  eyebrow: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 3, textAlign: "center" },
  title: { color: colors.cream, fontFamily: fonts.regular, fontSize: 34, textAlign: "center", marginTop: 8 },
  body: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, textAlign: "center", marginTop: 10 },
  hint: { color: colors.goldBright, fontFamily: fonts.regular, fontSize: 14, textAlign: "center", marginTop: 12 },
  actions: { paddingTop: 10 },
  primary: { minHeight: 54, borderWidth: 1, borderColor: colors.cream, alignItems: "center", justifyContent: "center" },
  primaryText: { color: colors.cream, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 2 },
  second: { minHeight: 50, alignItems: "center", justifyContent: "center" },
  secondText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 2 },
  third: { minHeight: 40, alignItems: "center", justifyContent: "center" },
  thirdText: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13, textDecorationLine: "underline" },
});
