import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import * as SecureStore from "expo-secure-store";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { coachStops } from "@/lib/platform/coachMarks";
import { TIPS_SEEN_KEY, hasSeen, markSeen } from "@/lib/platform/tripTour";
import { apiRaw } from "~/lib/api.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** The phone's own storage, in the shape the shared seen-flags use (website: localStorage). */
const store = { getItem: (key: string) => { try { return SecureStore.getItem(key); } catch { return null; } },
  setItem: (key: string, value: string) => { try { SecureStore.setItem(key, value); } catch { /* the in-memory copy covers this session */ } } };

/** First-visit tips on the trip page: once per account (website TripTips + CoachMarks), 600 ms after it settles. */
export function TripTips({ profileId, isOrganizer }: { profileId: string; isOrganizer: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [step, setStep] = useState<number | null>(null);
  const stops = useMemo(() => coachStops(isOrganizer), [isOrganizer]);
  useEffect(() => {
    if (hasSeen(TIPS_SEEN_KEY, profileId, store)) return;
    const timer = setTimeout(() => setStep(0), 600);
    return () => clearTimeout(timer);
  }, [profileId]);
  if (step === null) return null;
  const done = () => { markSeen(TIPS_SEEN_KEY, profileId, store); setStep(null); };
  const last = step >= stops.length - 1;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={done}>
      <View style={styles.dim}>
        <View style={styles.tip} accessibilityViewIsModal>
          <Text style={styles.tipCount}>{step + 1} of {stops.length}</Text>
          <Text style={styles.tipText}>{stops[step].text}</Text>
          <View style={styles.row}>
            <Pressable accessibilityRole="button" onPress={done} style={styles.ghost}><Text style={styles.ghostText}>Skip</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => last ? done() : setStep(step + 1)} style={styles.primary}><Text style={styles.primaryText}>{last ? "Done" : "Next"}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export type Visit = { placeId: string; name: string; when: string; visitedOn: string };
const NOT_NOW_KEY = (tripId: string) => `maroon_rate_not_now_${tripId}`;
const today = () => new Date().toLocaleDateString("en-CA");

/**
 * "How was yesterday?" (website RatePlacesPrompt, Venue places phase 4): my recent plans at places, rate 1–10 (tap again to
 * clear) or Skip (never asked again). Submit saves; Not now closes it until tomorrow on this phone. Asks nothing when
 * ratings aren't switched on, offline, or everything's already rated.
 */
export function RatePlaces({ tripId, visits }: { tripId: string; visits: Visit[] }) {
  const [open, setOpen] = useState<Visit[] | null>(null);
  const key = visits.map((v) => v.placeId).join(",");
  useEffect(() => {
    if (!visits.length || store.getItem(NOT_NOW_KEY(tripId)) === today()) return;
    let current = true;
    void apiRaw<{ done?: string[] }>(`/api/golf-trips/${encodeURIComponent(tripId)}/ratings`).then(({ status, body }) => {
      if (!current || status < 200 || status >= 300 || !body) return;
      const left = visits.filter((v) => !(body.done ?? []).includes(v.placeId));
      if (left.length) setOpen(left);
    });
    return () => { current = false; };
  }, [tripId, key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` stands for `visits`
  if (!open) return null;
  return <PromptSheet visits={open} onClose={(notNow) => { if (notNow) store.setItem(NOT_NOW_KEY(tripId), today()); setOpen(null); }}
    onSubmit={async (ratings, skips) => {
      const { status } = await apiRaw(`/api/golf-trips/${encodeURIComponent(tripId)}/ratings`, { method: "POST",
        body: { ratings: open.filter((v) => ratings[v.placeId]).map((v) => ({ placeId: v.placeId, rating: ratings[v.placeId], visitedOn: v.visitedOn })), skips } });
      return status >= 200 && status < 300;
    }} />;
}

/** On request: the itinerary plan page's "Leave a Balata review" (one place) and the Trip simulator (several). */
export function RateVisitsNow({ tripId, visits, onClose }: { tripId: string; visits: Visit[]; onClose: () => void }) {
  return <PromptSheet visits={visits} onClose={() => onClose()}
    onSubmit={async (ratings, skips) => {
      const { status } = await apiRaw(`/api/golf-trips/${encodeURIComponent(tripId)}/ratings`, { method: "POST",
        body: { ratings: visits.filter((v) => ratings[v.placeId]).map((v) => ({ placeId: v.placeId, rating: ratings[v.placeId], visitedOn: v.visitedOn })), skips } });
      return status >= 200 && status < 300;
    }} />;
}
export function RateOnePlace({ tripId, visit, onClose }: { tripId: string; visit: Visit; onClose: () => void }) {
  return <RateVisitsNow tripId={tripId} visits={[visit]} onClose={onClose} />;
}

/**
 * "Help Us Make Balata Better!" (spec of that name, Part 1, owner 2026-12-13): a green slide-up with gold accents, one place at
 * a time ("1 of 3"): Add a photo, 1–5 gold stars, Leave a review, then Skip or Submit. Everyone goes through every place;
 * Submit saves that place's stars (stored 1–10 as stars × 2), Skip means we don't ask about it again. Photo and review save
 * in Part 2 (greyed "Coming soon" until then). The grab line closes it = "Not now" (asked again tomorrow).
 * Same green in both looks (a Balata-wide sheet).
 */
function PromptSheet({ visits, onSubmit, onClose }: { visits: Visit[]; onSubmit: (ratings: Record<string, number>, skips: string[]) => Promise<boolean>; onClose: (notNow: boolean) => void }) {
  const [index, setIndex] = useState(0);
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = index >= visits.length;
  const visit = visits[Math.min(index, visits.length - 1)];
  const next = () => { setStars(0); setError(null); setIndex((i) => i + 1); };
  const answer = async (skip: boolean) => {
    if (busy || !visit) return;
    setBusy(true); setError(null);
    const ok = await onSubmit(skip ? {} : { [visit.placeId]: stars * 2 }, skip ? [visit.placeId] : []);
    setBusy(false);
    if (ok) { if (!skip) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); next(); }
    else setError(skip ? "Couldn't skip it. Try again." : "Couldn't save that. Try again.");
  };
  const pickStar = (n: number) => { void Haptics.selectionAsync().catch(() => {}); setStars((s) => s === n ? 0 : n); };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => onClose(!done)}>
      <View style={rate.backdrop}>
        <View style={rate.sheet} accessibilityLabel="Help us make Balata better">
          <Pressable accessibilityRole="button" accessibilityLabel="Not now" onPress={() => onClose(!done)} hitSlop={12} style={rate.grabZone}><View style={rate.grabber} /></Pressable>
          <Text style={rate.title} accessibilityRole="header">Help Us Make Balata Better!</Text>
          {done ? <View style={{ gap: 14, paddingTop: 4 }}>
            <Text style={rate.subtitle}>Thanks! You're making Balata better.</Text>
            <Text style={rate.small}>Your stars help the next group find the best spots.</Text>
            <Pressable accessibilityRole="button" onPress={() => onClose(false)} style={({ pressed }) => [rate.submit, pressed && { opacity: 0.85 }]}><Text style={rate.submitText}>Close</Text></Pressable>
          </View> : <>
            <Text style={rate.subtitle}>How was yesterday?</Text>
            <View style={rate.placeRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={rate.placeName} numberOfLines={2}>{visit.name}</Text>
                <Text style={rate.small}>{visit.when}</Text>
              </View>
              {visits.length > 1 && <Text style={rate.count}>{index + 1} of {visits.length}</Text>}
            </View>

            <View style={[rate.field, rate.soon]} accessibilityState={{ disabled: true }}>
              <SymbolView name="camera" size={18} tintColor={GOLD} />
              <Text style={rate.fieldText}>Add a photo</Text>
              <Text style={rate.soonText}>Coming soon</Text>
            </View>

            <View style={rate.stars} accessibilityRole="adjustable" accessibilityLabel={`${visit.name}: ${stars ? `${stars} of 5 stars` : "no stars yet"}`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`} accessibilityState={{ selected: stars === n }} onPress={() => pickStar(n)} hitSlop={4} style={rate.star}>
                  <SymbolView name={n <= stars ? "star.fill" : "star"} size={34} tintColor={GOLD} />
                </Pressable>
              ))}
            </View>

            <View style={[rate.field, rate.review, rate.soon]} accessibilityState={{ disabled: true }}>
              <SymbolView name="square.and.pencil" size={18} tintColor={GOLD} />
              <Text style={rate.fieldText}>Leave a review</Text>
              <Text style={rate.soonText}>Coming soon</Text>
            </View>

            {!!error && <Text style={rate.error} accessibilityRole="alert">{error}</Text>}
            <View style={rate.buttons}>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => void answer(true)} style={({ pressed }) => [rate.skip, pressed && { opacity: 0.8 }]}><Text style={rate.skipText}>Skip</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={busy || !stars} onPress={() => void answer(false)} style={({ pressed }) => [rate.submit, (busy || !stars) && { opacity: 0.45 }, pressed && { opacity: 0.85 }]}>
                <Text style={rate.submitText}>{busy ? "Saving…" : "Submit"}</Text></Pressable>
            </View>
          </>}
        </View>
      </View>
    </Modal>
  );
}

/** The rating sheet's own colors: deep golf green + brass gold (owner 2026-12-13), the same in both looks, from the green palette tokens. */
const GREEN = defaultColors.page, GREEN_LIGHT = defaultColors.raised, GOLD = defaultColors.gold, CREAM = defaultColors.cream;
const rate = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: GREEN, borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, borderColor: withAlpha(GOLD, 0.55), paddingHorizontal: gutter, paddingBottom: 34, gap: 12 },
  grabZone: { alignSelf: "center", paddingVertical: 8, paddingHorizontal: 20 },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: withAlpha(GOLD, 0.6) },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 31, color: GOLD },
  subtitle: { marginTop: -6, fontFamily: fonts.semibold, fontSize: 18, color: CREAM },
  placeRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(GOLD, 0.45) },
  placeName: { fontFamily: fonts.bold, fontSize: 20, color: CREAM },
  small: { fontFamily: fonts.regular, fontSize: 14, color: withAlpha(CREAM, 0.72) },
  count: { fontFamily: fonts.semibold, fontSize: 14, color: GOLD },
  field: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50, paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(GOLD, 0.6), backgroundColor: GREEN_LIGHT },
  review: { minHeight: 76, alignItems: "flex-start", paddingTop: 14 },
  fieldText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: CREAM },
  soon: { opacity: 0.6 },
  soonText: { fontFamily: fonts.regular, fontSize: 13, color: GOLD },
  stars: { flexDirection: "row", justifyContent: "center", gap: 10, paddingVertical: 4 },
  star: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  buttons: { flexDirection: "row", gap: 10, marginTop: 4 },
  skip: { flex: 1, minHeight: minTap, borderRadius: radius.pill, borderWidth: 1.5, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  skipText: { fontFamily: fonts.bold, fontSize: 16, color: GOLD },
  submit: { flex: 1, minHeight: minTap, borderRadius: radius.pill, backgroundColor: GOLD, alignItems: "center", justifyContent: "center" },
  submitText: { fontFamily: fonts.bold, fontSize: 16, color: GREEN },
  error: { fontFamily: fonts.regular, fontSize: 14, color: defaultColors.errorOnMaroon },
});

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  dim: { flex: 1, backgroundColor: colors.sheetBackdrop, justifyContent: "center", padding: gutter },
  tip: { borderRadius: radius.card, backgroundColor: colors.cream, padding: 18, gap: 10 },
  tipCount: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.8, color: colors.inkMuted, textTransform: "uppercase" },
  tipText: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  ghost: { flex: 1, minHeight: minTap, borderRadius: radius.control, borderWidth: 1, borderColor: colors.raised, alignItems: "center", justifyContent: "center" },
  ghostText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.raised },
  primary: { flex: 1, minHeight: minTap, borderRadius: radius.control, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  backdrop: { flex: 1, backgroundColor: colors.sheetBackdrop, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.sheetTop, padding: gutter, paddingBottom: 34, gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.sheetInk },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.sheetMuted },
  place: { gap: 8, padding: 12, borderRadius: radius.control, backgroundColor: colors.sheetGlass, borderWidth: 1, borderColor: colors.sheetLineSoft },
  placeName: { fontFamily: fonts.bold, fontSize: 16, color: colors.sheetInk },
  small: { fontFamily: fonts.regular, fontSize: 13, color: colors.sheetMuted },
  skip: { minHeight: minTap, justifyContent: "center", paddingHorizontal: 8 },
  skipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.raised },
  scale: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  score: { width: 30, height: 34, borderRadius: radius.chip, borderWidth: 1, borderColor: colors.sheetLine, alignItems: "center", justifyContent: "center" },
  scoreOn: { backgroundColor: colors.raised, borderColor: colors.raised },
  scoreText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sheetInk },
  scoreTextOn: { color: colors.cream },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.error },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
