import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { TRIP_TIME_ZONES, timeZoneName, tripTimeZoneLabel } from "@/lib/platform/tripTimeZones";
import { SelectField } from "~/components/SelectField.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Trip Settings → General → Time zone, under the trip's Location (organizer; project_specs.md "Expo app Step 6", part
 * 6c). Tee times and the draft time are trip-local, so "Tee time in 30 minutes" and "The draft starts in 15 minutes"
 * need it. Not set = Central.
 *
 * Owner 2026-12-31 ("Trip time zone follows the destination"): the server sets it from the destination's spot on the
 * map, so there is usually nothing to pick; the note says where it came from. The organizer can still choose another
 * one by hand. Then a destination's own zone is only recommended, with "Use it" to go back to following the destination.
 */
type ZoneReply = { timeZone?: string | null; recommended?: string | null; pickedByHand?: boolean };

export function TripTimeZone({ tripId, destination }: { tripId: string; /** The trip's location as the organizer wrote it, for "from La Quinta, CA". */ destination?: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [zone, setZone] = useState<string | null | undefined>(undefined);
  const [recommended, setRecommended] = useState<string | null>(null);
  const [byHand, setByHand] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/time-zone`;
  useEffect(() => {
    let live = true;
    void apiJson<ZoneReply>(path).then((r) => {
      if (!live) return;
      if (r.ok) { setZone(r.body.timeZone ?? null); setRecommended(r.body.recommended ?? null); setByHand(r.body.pickedByHand === true); }
      else { setZone(null); setError(r.code === "not_installed" ? "Time zones aren't switched on yet." : r.error); }
    });
    return () => { live = false; };
  }, [path]);

  async function pick(next: string) {
    const before = { zone, byHand };
    setZone(next); setByHand(true); setError(null);
    const r = await apiJson(path, { method: "PUT", body: { timeZone: next } });
    if (!r.ok) { setZone(before.zone); setByHand(before.byHand); setError(r.error); }
  }
  async function takeRecommended() {
    if (!recommended || busy) return;
    setBusy(true); setError(null);
    const r = await apiJson(path, { method: "PUT", body: { useRecommended: true } });
    setBusy(false);
    if (r.ok) { setZone(recommended); setByHand(false); } else setError(r.error);
  }

  const phone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const place = destination?.trim();
  // The list's order (owner 2026-12-31): the location's own time zone first, marked Recommended; then the phone's; then
  // the four main US ones (Eastern, Central, Mountain, Pacific); then the rest.
  // A zone the list doesn't have (a course in Idaho) is added by its city, so the recommended one is always there.
  const extra = [recommended, zone].filter((id, i, all): id is string => !!id && all.indexOf(id) === i && !TRIP_TIME_ZONES.some((z) => z.id === id));
  const MAIN_US = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"];
  const rank = (id: string) => (id === recommended ? 0 : id === phone ? 1 : MAIN_US.includes(id) ? 2 : 3);
  const options = [...extra.map((id) => ({ id, label: timeZoneName(id) })), ...TRIP_TIME_ZONES].sort((a, b) => rank(a.id) - rank(b.id))
    .map((z) => ({ value: z.id, label: z.label, detail: z.id === recommended ? (place ? `Recommended for ${place}` : "Recommended for this location") : z.id === phone ? "Your phone's time zone" : undefined }));
  const from = place ? `from ${place}` : "from the trip's location";
  const note = zone === undefined || error ? null
    : zone && !byHand && zone === recommended ? `Set ${from}.`
    : !zone && !recommended ? "Not set, so Central time is used. Pick the time zone the golf is in."
    : null;
  return (
    <View style={styles.box}>
      <SelectField tripField label="Time Zone" value={zone ?? null} placeholder={zone === undefined ? "Loading…" : tripTimeZoneLabel(null)} options={options} onChange={(id) => void pick(id)} />
      {note && <Text style={styles.note}>{note}</Text>}
      {zone !== undefined && recommended && recommended !== zone && <View style={styles.suggest}>
        <Text style={[styles.note, styles.flex]}>Recommended {place ? `for ${place}` : "for this location"}: {timeZoneName(recommended)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Use ${timeZoneName(recommended)} time`} accessibilityState={{ busy }} disabled={busy} onPress={() => void takeRecommended()} hitSlop={10}>
          <Text style={[styles.use, busy && { opacity: 0.5 }]}>Use it</Text>
        </Pressable>
      </View>}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  box: { gap: 4 },
  flex: { flex: 1, minWidth: 0 },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.wizardMuted },
  suggest: { flexDirection: "row", alignItems: "center", gap: 12 },
  use: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
  error: { fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
