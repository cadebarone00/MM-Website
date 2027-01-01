import { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { BAG_GROUPS, BAG_LIMIT, bagCount, bagFromSaved, bagToSave, modelRoom, placeLoose, toggleClub, type BagClub, type GolfBag } from "@/lib/platform/golfBag";
import { Text } from "~/components/Text.tsx";
import { AppModal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { keepMyBag } from "~/lib/myBag.ts";
import { colors, fonts } from "~/lib/theme.ts";

/**
 * What's in the bag (owner 2026-12-31): mine = every type of club, tap up to 14, each with an optional make and model.
 * The picked clubs are the ones Select Club offers in GPS scoring. Someone else's = the clubs they picked.
 */
export function ProfileBag({ username, mine = false }: { username?: string; mine?: boolean }) {
  const me = useAuth().session?.user.id ?? null;
  const [open, setOpen] = useState(false);
  const [bag, setBag] = useState<GolfBag>(() => bagFromSaved([]));
  const [placing, setPlacing] = useState<number | null>(null); // the old typed line the next club tapped is for
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true); setLoaded(false); setError(""); setPlacing(null);
    void apiGet<{ clubs: string[]; ball: string }>(`/api/app/profile/bag${username ? `?username=${encodeURIComponent(username)}` : ""}`).then((r) => {
      if (!active) return;
      if (r.ok) { setBag(bagFromSaved(r.data.clubs ?? [], r.data.ball ?? "")); setLoaded(true); }
      else setError(r.error);
      setLoading(false);
    });
    return () => { active = false; };
  }, [open, username]);
  const save = async () => {
    setSaving(true); setError("");
    const clubs = bagToSave(bag);
    const r = await apiJson("/api/app/profile/bag", { method: "PUT", body: { clubs, ball: bag.ball } });
    setSaving(false);
    if (!r.ok) { setError(r.error); return; }
    if (me) void keepMyBag(me, clubs);
    setOpen(false);
  };
  const has = (club: BagClub) => bag.picked.some((p) => p.club === club);
  const count = bagCount(bag), full = count >= BAG_LIMIT;
  const tapClub = (club: BagClub) => {
    if (placing !== null) { setBag((b) => placeLoose(b, placing, club)); setPlacing(null); } else setBag((b) => toggleClub(b, club));
  };
  const chip = (club: BagClub) => {
    const on = has(club), off = placing !== null ? on : full && !on;
    return <Pressable key={club} accessibilityRole="button" accessibilityLabel={club} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => tapClub(club)}
      style={[styles.chip, on && styles.chipOn, off && styles.off]}><Text style={[styles.chipText, on && styles.chipTextOn]}>{club}</Text></Pressable>;
  };
  const setModel = (club: BagClub, model: string) => setBag((b) => ({ ...b, picked: b.picked.map((p) => (p.club === club ? { ...p, model } : p)) }));

  const picker = <>
    {bag.loose.length > 0 && <View style={styles.group}>
      <Text style={styles.heading}>Pick a club for these</Text>
      <Text style={styles.muted}>{placing === null ? "You typed these before. Tap one, then tap its club below." : "Now tap its club below."}</Text>
      {bag.loose.map((text, i) => <View key={`${i}:${text}`} style={[styles.slot, placing === i && styles.slotOn]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Pick a club for ${text}`} accessibilityState={{ selected: placing === i }} onPress={() => setPlacing(placing === i ? null : i)} style={styles.grow}><Text style={styles.value}>{text}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${text}`} hitSlop={10} onPress={() => { setPlacing(null); setBag((b) => ({ ...b, loose: b.loose.filter((_, n) => n !== i) })); }}><Text style={styles.save}>Remove</Text></Pressable>
      </View>)}
    </View>}
    {BAG_GROUPS.map((g) => <View key={g.title} style={styles.group}><Text style={styles.heading}>{g.title}</Text><View style={styles.chips}>{g.clubs.map(chip)}</View></View>)}
    {bag.picked.length > 0 && <View style={styles.group}>
      <Text style={styles.heading}>Make and model (optional)</Text>
      {bag.picked.map(({ club, model }) => <View key={club} style={styles.slot}>
        <Text style={styles.club}>{club}</Text>
        <TextInput style={styles.input} value={model} onChangeText={(text) => setModel(club, text)} placeholder="Add make and model" placeholderTextColor={colors.wizardMuted} maxLength={modelRoom(club)} accessibilityLabel={`${club} make and model`} />
      </View>)}
    </View>}
    <View style={styles.group}><Text style={styles.heading}>Golf ball</Text><View style={styles.slot}>
      <TextInput style={styles.input} value={bag.ball} onChangeText={(ball) => setBag((b) => ({ ...b, ball }))} placeholder="Add a golf ball" placeholderTextColor={colors.wizardMuted} maxLength={100} accessibilityLabel="Golf ball" />
    </View></View>
  </>;
  const row = (label: string, value: string) => <View key={`${label}:${value}`} style={styles.slot}><Text style={styles.club}>{label}</Text><Text style={[styles.value, styles.grow]}>{value}</Text></View>;
  const theirs = <>
    {count === 0 && !bag.ball && <Text style={styles.muted}>No clubs yet.</Text>}
    {bag.picked.map((p) => row(p.club, p.model))}
    {bag.loose.map((text) => row("Club", text))}
    {!!bag.ball && row("Ball", bag.ball)}
  </>;

  return <>
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)}><GoldBox outline="none" style={styles.card}><Text style={styles.title}>What’s in the bag</Text><Text style={styles.arrow}>›</Text></GoldBox></Pressable>
    <AppModal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <View><Text style={styles.title}>What’s in the bag</Text>{mine && loaded && <Text style={styles.count} accessibilityLiveRegion="polite">{`${count} of ${BAG_LIMIT}`}</Text>}</View>
          {mine && loaded && <Pressable accessibilityRole="button" hitSlop={10} onPress={() => void save()} disabled={saving}><Text style={styles.save}>{saving ? "Saving…" : "Save"}</Text></Pressable>}
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {loading ? <Text style={styles.muted}>Loading…</Text> : loaded && <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={styles.list}>{mine ? picker : theirs}</ScrollView>}
      </View>
    </AppModal>
  </>;
}
const styles = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingVertical: 18, marginBottom: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.cream, fontFamily: fonts.bold, fontSize: 21 }, arrow: { color: colors.avatarGold, fontSize: 28 },
  sheet: { flex: 1, paddingHorizontal: 16 }, header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  count: { marginTop: 2, color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 14 },
  save: { color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 16 }, list: { gap: 8, paddingBottom: 90 },
  group: { gap: 8, marginBottom: 12 }, heading: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, minWidth: 52, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.avatarGold, borderRadius: 10 },
  chipOn: { backgroundColor: colors.avatarGold }, chipText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 15 }, chipTextOn: { color: colors.darkBackground }, off: { opacity: 0.35 },
  slot: { minHeight: 52, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.avatarGold, borderRadius: 10, paddingHorizontal: 12, gap: 12 }, slotOn: { borderWidth: 2, borderColor: colors.cream },
  club: { width: 92, color: colors.avatarGold, fontFamily: fonts.semibold, fontSize: 14 }, grow: { flex: 1 }, value: { color: colors.cream, fontFamily: fonts.regular, fontSize: 16, paddingVertical: 12 },
  input: { flex: 1, color: colors.cream, fontFamily: fonts.regular, fontSize: 16, paddingVertical: 12 }, muted: { color: colors.wizardMuted }, error: { color: colors.cream, marginBottom: 12 },
});
