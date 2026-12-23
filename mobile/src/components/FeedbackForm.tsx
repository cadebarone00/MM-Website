import { useTripColors } from "~/lib/tripModContext.ts";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "~/components/Button.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { apiGet, apiJson } from "~/lib/api.ts";

export function FeedbackForm({ onBack }: { onBack: () => void }) {
  const tripColors = useTripColors();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [items, setItems] = useState<{ id: number; message: string; created_at: string }[] | null>(null);
  const [inbox, setInbox] = useState(false);
  useEffect(() => { let active = true; void apiGet<{ items: { id: number; message: string; created_at: string }[] }>("/api/app/feedback").then(r => { if (active && r.ok) setItems(r.data.items); }); return () => { active = false; }; }, []);
  async function send() {
    if (!message.trim() || busy) return;
    setBusy(true); setNotice("");
    const result = await apiJson("/api/app/feedback", { method: "POST", body: { message: message.trim() } });
    setBusy(false);
    if (result.ok) { setMessage(""); setNotice("Thank you for your feedback."); }
    else setNotice(result.error || "Couldn't send feedback. Please try again.");
  }
  return <SafeAreaView style={[styles.page, { backgroundColor: tripColors.page }]} edges={["top", "bottom"]}>
    <View style={styles.gutter}><PageHeader title={inbox ? "Feedback Inbox" : "Feedback"} back onBack={inbox ? () => setInbox(false) : onBack} tone="dark" /></View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {inbox ? <>{!items?.length ? <Text style={styles.description}>No feedback yet.</Text> : items.map(item => <View key={item.id} style={styles.entry}><Text style={styles.description}>{new Date(item.created_at).toLocaleString()}</Text><Text style={styles.label}>{item.message}</Text></View>)}</> : <>
        <Text style={styles.title}>Share Your Feedback</Text>
        <Text style={styles.description}>Tell us what you like, what could be better, or what isn’t working.</Text>
        <Text style={styles.label}>Your Feedback</Text>
        <TextInput accessibilityLabel="Your Feedback" multiline maxLength={4000} value={message} onChangeText={setMessage} placeholder="Write your feedback here" placeholderTextColor={colors.wizardMuted} textAlignVertical="top" style={styles.input} />
        <Button label="Send Feedback" loading={busy} disabled={!message.trim()} onPress={() => void send()} />
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.description}>{notice}</Text>}
        {items !== null && <Button label="Open Feedback Inbox" variant="secondaryOnDark" onPress={() => { void apiGet<{ items: typeof items }>("/api/app/feedback").then(r => { if (r.ok) setItems(r.data.items); }); setInbox(true); }} />}
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground }, fill: { flex: 1 }, gutter: { paddingHorizontal: gutter },
  content: { padding: gutter, gap: 14 }, title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 24 },
  description: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  label: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16, marginTop: 8 },
  input: { minHeight: 180, padding: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, color: colors.cream, backgroundColor: colors.wizardFill, fontFamily: fonts.regular, fontSize: 16 },
  entry: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
});
