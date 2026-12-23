import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import { Button } from "~/components/Button.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { milestoneCopy, PERMISSION_TEXT, QUOTE_MAX, testimonialProblem, type TestimonialMilestone } from "~/lib/testimonialAsk.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Milestone headline in white + "Share a Review!" in gold (owner 2026-12-14): a frozen 85% slide-up, nothing scrolls. Stars centered at the top, the review box
 * (fills the spare room), the name to show on one line (the golfer's full name, editable), the permission tick, Send.
 * `onSend` gets what to save; it may answer with a problem to show (e.g. the server said no) and the sheet stays open.
 */
export function TestimonialSheet({ milestone, fullName, onClose, onSend }: {
  milestone: TestimonialMilestone; fullName: string; onClose: () => void;
  onSend: (entry: { quote: string; name: string; anonymous: boolean; rating: number | null }) => void | string | null | Promise<void | string | null>;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [quote, setQuote] = useState("");
  const [name, setName] = useState(fullName);
  const [permission, setPermission] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problem = testimonialProblem({ quote, name, anonymous, permission });
  async function send() {
    if (busy) return;
    setBusy(true); setError(null);
    const answer = await onSend({ quote: quote.trim(), name: anonymous ? "Anonymous" : name.trim(), anonymous, rating });
    setBusy(false);
    if (typeof answer === "string") setError(answer);
  }
  return <SlideUp onClose={onClose}>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.content}>
        <View style={styles.heading} accessibilityRole="header" accessible accessibilityLabel={`${milestoneCopy(milestone).headline} ${milestoneCopy(milestone).gold}`}>
          <Text style={styles.title}>{milestoneCopy(milestone).headline}</Text>
          <Text style={styles.subtitle}>{milestoneCopy(milestone).gold}</Text>
        </View>
        <View style={styles.stars} accessibilityLabel={`Rating, ${rating ?? "none"} of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`} onPress={() => setRating(rating === n ? null : n)} hitSlop={6}>
            <SymbolView name={rating != null && n <= rating ? "star.fill" : "star"} size={38} tintColor={colors.goldBright} />
          </Pressable>)}
        </View>
        <TextInput accessibilityLabel="Your review" multiline maxLength={QUOTE_MAX + 50} value={quote} onChangeText={setQuote} placeholder="Write your review here" placeholderTextColor={colors.wizardMuted} textAlignVertical="top" style={[styles.input, styles.quote]} />
        <Text style={styles.count}>{quote.trim().length}/{QUOTE_MAX}</Text>
        <View style={styles.nameRow}>
          <Text style={styles.label}>Name to Show</Text>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: anonymous }} onPress={() => setAnonymous(!anonymous)} hitSlop={8} style={styles.anonymous}>
            <Text style={styles.anonymousText}>Anonymous</Text>
            <SymbolView name={anonymous ? "checkmark.square.fill" : "square"} size={24} tintColor={colors.goldBright} />
          </Pressable>
        </View>
        <TextInput accessibilityLabel="Name to show" editable={!anonymous} value={anonymous ? "Anonymous" : name} onChangeText={setName} maxLength={40} placeholderTextColor={colors.wizardMuted} style={[styles.nameLine, anonymous && styles.nameOff]} />
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: permission }} onPress={() => setPermission(!permission)} style={styles.permission}>
          <SymbolView name={permission ? "checkmark.square.fill" : "square"} size={26} tintColor={colors.goldBright} />
          <Text style={styles.permissionText}>{PERMISSION_TEXT}</Text>
        </Pressable>
        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        <Button label="Send" loading={busy} disabled={problem !== null} onPress={() => { void send(); }} />
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10} style={styles.later}><Text style={styles.laterText}>Not now</Text></Pressable>
        <View style={styles.closeSpace} />
      </View>
    </KeyboardAvoidingView>
  </SlideUp>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 }, content: { flex: 1, paddingHorizontal: gutter, paddingTop: 4, gap: 10 },
  heading: { alignItems: "center", gap: 2 },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 28, textAlign: "center" },
  subtitle: { color: colors.goldBright, fontFamily: fonts.bold, fontSize: 24, textAlign: "center" },
  stars: { flexDirection: "row", justifyContent: "center", gap: 12, paddingVertical: 4 },
  input: { padding: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, color: colors.cream, backgroundColor: colors.wizardFill, fontFamily: fonts.regular, fontSize: 16 },
  quote: { flex: 1, minHeight: 90 },
  count: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 13, textAlign: "right", marginTop: -4 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  anonymous: { flexDirection: "row", alignItems: "center", gap: 8 },
  anonymousText: { color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 15 },
  nameLine: { paddingVertical: 8, paddingHorizontal: 2, borderBottomWidth: 1, borderBottomColor: colors.wizardLine, color: colors.cream, fontFamily: fonts.regular, fontSize: 17 },
  nameOff: { opacity: 0.5 },
  error: { color: colors.errorOnMaroon, fontFamily: fonts.regular, fontSize: 14, textAlign: "center" },
  later: { alignSelf: "center", paddingVertical: 4 },
  laterText: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 15 },
  label: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 },
  permission: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  permissionText: { flex: 1, color: colors.onMaroon, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  closeSpace: { height: 40 },
});
