import { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { colors, fonts } from "~/lib/theme.ts";

type Bag = { clubs: string[]; ball: string };
const blank = (): Bag => ({ clubs: Array(14).fill(""), ball: "" });
export function ProfileBag({ username, mine = false }: { username?: string; mine?: boolean }) {
  const [open, setOpen] = useState(false);
  const [bag, setBag] = useState<Bag>(blank);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true); setLoaded(false); setError("");
    apiGet<Bag>(`/api/app/profile/bag${username ? `?username=${encodeURIComponent(username)}` : ""}`).then(r => {
      if (!active) return;
      if (r.ok) { setBag({ clubs: Array.from({ length: 14 }, (_, i) => r.data.clubs?.[i] ?? ""), ball: r.data.ball ?? "" }); setLoaded(true); }
      else setError(r.error);
      setLoading(false);
    });
    return () => { active = false; };
  }, [open, username]);
  const save = async () => {
    setSaving(true); setError("");
    const r = await apiJson("/api/app/profile/bag", { method: "PUT", body: bag });
    setSaving(false);
    if (r.ok) setOpen(false); else setError(r.error);
  };
  const slot = (label: string, value: string, change: (value: string) => void) => <View style={styles.slot}>
    <Text style={styles.number}>{label}</Text>
    {mine ? <TextInput style={styles.input} value={value} onChangeText={change} placeholder={label === "BALL" ? "Add a golf ball" : "Add a club"} placeholderTextColor={colors.wizardMuted} maxLength={100} accessibilityLabel={label === "BALL" ? "Golf ball" : `Club ${label}`} /> : <Text style={[styles.input, !value && styles.muted]}>{value || "Empty"}</Text>}
  </View>;
  return <>
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)}><GoldBox outline="none" style={styles.card}><Text style={styles.title}>What’s in the bag</Text><Text style={styles.arrow}>›</Text></GoldBox></Pressable>
    <AppModal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
      <View style={styles.sheet}>
        <View style={styles.header}><Text style={styles.title}>What’s in the bag</Text>{mine && !loading && !error && <Pressable onPress={() => void save()} disabled={saving}><Text style={styles.save}>{saving ? "Saving…" : "Save"}</Text></Pressable>}</View>
        {error ? <Text style={styles.error}>{error}</Text> : loading ? <Text style={styles.muted}>Loading…</Text> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
          {bag.clubs.map((club, i) => <View key={i}>{slot(String(i + 1), club, value => setBag(b => ({ ...b, clubs: b.clubs.map((c, n) => n === i ? value : c) })))}</View>)}
          {slot("BALL", bag.ball, value => setBag(b => ({ ...b, ball: value })))}
        </ScrollView>}
        {!!error && mine && loaded && !loading && <Pressable onPress={() => void save()}><Text style={styles.save}>Try saving again</Text></Pressable>}
      </View>
    </AppModal>
  </>;
}
const styles = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingVertical: 18, marginBottom: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 21 }, arrow: { color: colors.avatarGold, fontSize: 28 },
  sheet: { flex: 1, paddingHorizontal: 16 }, header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  save: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 16 }, list: { gap: 8, paddingBottom: 90 },
  slot: { minHeight: 52, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.avatarGold, borderRadius: 10, paddingHorizontal: 12, gap: 12 },
  number: { width: 42, color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 13 }, input: { flex: 1, color: colors.cream, fontFamily: fonts.regular, fontSize: 16, paddingVertical: 12 }, muted: { color: colors.wizardMuted }, error: { color: colors.cream, marginBottom: 12 },
});
