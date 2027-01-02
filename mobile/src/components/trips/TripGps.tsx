import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { gpsRoundOn, gpsRounds, gpsSwitchValues, type GpsRound } from "@/lib/platform/tripGpsRounds";
import { MAX_PIN_SETTERS, tripGpsSettings } from "@/lib/platform/tripGpsScoring";
import { AppModal } from "~/components/AppModal.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { showToast } from "~/components/Toast.tsx";
import { Text } from "~/components/Text.tsx";
import { apiRaw } from "~/lib/api.ts";
import { useCourse3dList } from "~/lib/useCourse3dFolder.ts";
import { colors as defaultColors, fonts, gutter, maroonMastersColors, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * GPS Scoring on a trip (project_specs.md "GPS scoring on trips + 3D shots on Balata Live", owner 2026-12-30): the
 * switch, who the pin setters are, which rounds require it, and the reminder an hour before the first tee time.
 */

/** Is this course switched on for GPS scoring in HQ? Asked once per app session; only a clear "no" (409) hides it. */
const readyAsks = new Map<string, Promise<boolean>>();
function courseReady(ref: string): Promise<boolean> {
  const asked = readyAsks.get(ref) ?? apiRaw(`/api/courses/${encodeURIComponent(ref)}/gps-scoring`).then((r) => { if (r.status !== 200 && r.status !== 409) readyAsks.delete(ref); return r.status !== 409; });
  readyAsks.set(ref, asked);
  return asked;
}

/** The rounds GPS Scoring can cover, worked out from the settings on screen. Empty = don't show it at all. */
export function useGpsRounds(values: Record<string, unknown>, basis: SetupBasis | undefined): GpsRound[] {
  const list = useCourse3dList();
  const rounds = useMemo(() => (basis && list ? gpsRounds(values, basis, list) : []), [values, basis, list]);
  const refs = [...new Set(rounds.map((r) => r.ref))].join("|");
  const [ready, setReady] = useState<Record<string, boolean>>({});
  useEffect(() => {
    let live = true;
    for (const ref of refs.split("|").filter(Boolean)) void courseReady(ref).then((ok) => { if (live) setReady((was) => (was[ref] === ok ? was : { ...was, [ref]: ok })); });
    return () => { live = false; };
  }, [refs]);
  return useMemo(() => rounds.filter((r) => ready[r.ref]), [rounds, ready]);
}

type Player = { profileId: string; name: string; avatarUrl?: string | null };
export const tripPlayers = (trip: SavedGolfTrip): Player[] => trip.members
  .filter((m) => m.profileId && !m.withdrawnProfileId && (m.role === "organizer" || m.invitationStatus === "accepted"))
  .map((m) => ({ profileId: m.profileId as string, name: m.displayName, avatarUrl: m.avatarUrl }));

/** The pop-up card with every player on the trip: tap up to 8, then Save. `onSave` answers an error to show, or null. */
export function PinSettersCard({ players, picked, onSave, onClose }: { players: Player[]; picked: string[]; onSave: (ids: string[]) => Promise<string | null>; onClose: () => void }) {
  const colors = useTripColors(), styles = colors === defaultColors ? defaultStyles : modStyles;
  const [ids, setIds] = useState(() => picked.filter((id) => players.some((p) => p.profileId === id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tap = (id: string) => {
    if (!ids.includes(id) && ids.length >= MAX_PIN_SETTERS) { setError(`Up to ${MAX_PIN_SETTERS} pin setters.`); return; }
    setError(null);
    setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  };
  const save = async () => {
    setSaving(true);
    const problem = await onSave(ids);
    setSaving(false);
    if (problem) setError(problem); else onClose();
  };
  return (
    <AppModal visible animationType="slide" presentationStyle="pageSheet" heightRatio={0.7} onRequestClose={onClose}>
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header">Pin Setters</Text>
        <Text style={styles.hint}>They set the tee and pin on each hole. Pick someone in the first group.</Text>
        <ScrollView style={styles.list}>
          {players.map((p) => {
            const on = ids.includes(p.profileId);
            return (
              <Pressable key={p.profileId} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={p.name} onPress={() => tap(p.profileId)}
                style={({ pressed }) => [styles.player, pressed && styles.pressed]}>
                <Avatar name={p.name} photoUrl={p.avatarUrl ?? null} size={36} />
                <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                <View style={[styles.check, on && styles.checkOn]}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>
              </Pressable>
            );
          })}
        </ScrollView>
        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving} onPress={() => void save()} style={({ pressed }) => [styles.save, (pressed || saving) && styles.pressed]}>
          <Text style={styles.saveText}>{saving ? "Saving..." : "Save"}</Text>
        </Pressable>
      </View>
    </AppModal>
  );
}

/** Trip Settings → GPS Scoring. Everything here is kept by the page's own Save. */
export function GpsSettings({ values, writeMany, rounds, trip }: { values: Record<string, unknown>; writeMany: (patch: Record<string, unknown>) => Promise<boolean>; rounds: GpsRound[]; trip: SavedGolfTrip }) {
  const colors = useTripColors(), styles = colors === defaultColors ? defaultStyles : modStyles;
  const [picking, setPicking] = useState(false);
  const on = values.gpsScoring === true, setters = tripGpsSettings(values).pinSetters, players = tripPlayers(trip);
  const names = players.filter((p) => setters.includes(p.profileId)).map((p) => p.name.split(/\s+/)[0]).join(", ");
  const row = (label: string, note: string, value: boolean, change: (next: boolean) => void) => (
    <View key={label} style={styles.setting}>
      <View style={styles.settingText}><Text style={styles.name}>{label}</Text>{note ? <Text style={styles.hint}>{note}</Text> : null}</View>
      <Switch value={value} onValueChange={change} trackColor={{ true: colors.goldBright }} accessibilityLabel={label} />
    </View>
  );
  return (
    <View style={styles.settings}>
      {row("GPS Scoring", "Players plot shots on the 3D hole. Anyone with the Balata Live link can watch them.", on, (next) => { void writeMany(gpsSwitchValues(next)); if (next) setPicking(true); })}
      {on && (
        <>
          <Pressable accessibilityRole="button" onPress={() => setPicking(true)} style={({ pressed }) => [styles.setting, pressed && styles.pressed]}>
            <View style={styles.settingText}><Text style={styles.name}>Pin Setters</Text><Text style={styles.hint}>{names || "Nobody picked yet"}</Text></View>
            <Text style={styles.name}>›</Text>
          </Pressable>
          <Text style={styles.section}>Require GPS</Text>
          {/* Only the rounds that have GPS (each round's Scoring Type in Trip Control, owner 2027-01-02). */}
          {rounds.filter((r) => gpsRoundOn(values, r.key)).map((r) => row(`Round ${r.number}`, r.course, r.required, (next) => void writeMany({ gpsRequiredRounds: { ...((values.gpsRequiredRounds ?? {}) as Record<string, boolean>), [r.key]: next } })))}
        </>
      )}
      {picking && <PinSettersCard players={players} picked={setters} onClose={() => setPicking(false)} onSave={async (pinSetters) => { await writeMany({ pinSetters }); return null; }} />}
    </View>
  );
}

type PinReply = { ok?: boolean; error?: string; pinSetters?: string[]; mayPick?: boolean; warning?: { key: string; time: string } | null };
/**
 * On the trip page, organizers and captains only: in the hour before a GPS round's first tee time with nobody picked, a
 * pop-up offers to pick now (once per round). `open` = the notification was tapped, so the card opens straight away.
 */
export function PinSetterReminder({ trip, watch, open, onSaved }: { trip: SavedGolfTrip; /** GPS Scoring is on, nobody is picked, and I may pick. */ watch: boolean; open: boolean; onSaved: () => void }) {
  const [picking, setPicking] = useState<string[] | null>(null);
  const url = `/api/golf-trips/${encodeURIComponent(trip.trip.id)}/pin-setters`;
  useEffect(() => {
    if (!open) return;
    let live = true;
    void apiRaw<PinReply>(url).then((r) => { if (live && r.body?.mayPick) setPicking(r.body.pinSetters ?? []); });
    return () => { live = false; };
  }, [open, url]);
  const check = useCallback(async () => {
    const reply = await apiRaw<PinReply>(url), warning = reply.body?.warning;
    if (!warning) return;
    const seen = `balata-pin-warning:${warning.key}`;
    if (await AsyncStorage.getItem(seen).catch(() => null)) return;
    await AsyncStorage.setItem(seen, "1").catch(() => {});
    Alert.alert("No pin setters picked", `First tee time is ${warning.time}.`, [{ text: "Not Now", style: "cancel" }, { text: "Pick Now", onPress: () => setPicking([]) }]);
  }, [url]);
  useEffect(() => {
    if (!watch || open) return;
    void check();
    const sub = AppState.addEventListener("change", (next) => { if (next === "active") void check(); });
    return () => sub.remove();
  }, [watch, open, check]);
  if (!picking) return null;
  return <PinSettersCard players={tripPlayers(trip)} picked={picking} onClose={() => setPicking(null)} onSave={async (pinSetters) => {
    const reply = await apiRaw<PinReply>(url, { method: "PUT", body: { pinSetters } });
    if (reply.status !== 200 || !reply.body?.ok) return reply.body?.error || "Couldn't save. Try again when you're online.";
    showToast("Pin setters saved.");
    onSaved();
    return null;
  }} />;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  card: { flex: 1, paddingHorizontal: gutter, paddingBottom: 28, gap: 10, backgroundColor: colors.page },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  hint: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk },
  list: { flex: 1 },
  player: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { flexShrink: 1, flexGrow: 1, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.boardInk, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  tick: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.errorOnMaroon },
  save: { minHeight: 50, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  saveText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  settings: { gap: 4 },
  setting: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12 },
  settingText: { flex: 1, gap: 2 },
  section: { marginTop: 14, fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  pressed: { opacity: 0.75 },
});
const defaultStyles = createStyles(defaultColors), modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
