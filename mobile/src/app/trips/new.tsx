import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { BUILT_IN_TRIP, planTripDraft } from "@/lib/content/builtInTrip";
import type { FeaturedTrip } from "@/lib/content/ribbon";
import { markSeen, QUICK_SWIPES, TOUR_SEEN_KEY, TOUR_SLIDES, hasSeen } from "@/lib/platform/tripTour";
import { Button } from "~/components/Button.tsx";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { OnboardingLoading, TripOnboarding } from "~/components/trips/TripOnboarding.tsx";
import { useAuth } from "~/lib/auth.tsx";
import { usePlayData } from "~/lib/playData.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { loadSeenStore, loadTripDraft, seenStore, startTripDraft } from "~/lib/tripDraft.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type Phase = { kind: "loading" } | { kind: "learn" } | { kind: "tour"; index: number } | { kind: "onboarding" };

/**
 * Create a Golf Trip: Learn + tour the first time, then the trip onboarding (project_specs.md "Trip onboarding = the
 * trip's own Settings, as questions", owner 2026-12-16): name · location · dates, what's next, then the trip's own
 * Settings pages as questions, and Create Trip + invite at the end. `?plan=featured` starts from the Featured trip's name,
 * place and dates (On The Range → Plan this trip).
 */
export default function NewTrip() {
  useLightStatusBar();
  const { session } = useAuth();
  const account = session?.user.id ?? "";
  const params = useLocalSearchParams<{ plan?: string; tier?: string; folder?: string }>();
  const { trip: featured } = usePlayData();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });

  useEffect(() => {
    let live = true;
    void Promise.all([loadTripDraft(), loadSeenStore([TOUR_SEEN_KEY])]).then(() => {
      if (!live) return;
      if (params.plan === "featured") {
        const trip: FeaturedTrip = featured ?? BUILT_IN_TRIP;
        const tier = trip.tiers.find((t) => t.id === params.tier) ?? trip.tiers[0];
        if (tier) startTripDraft(planTripDraft(trip, tier));
      }
      setPhase(hasSeen(TOUR_SEEN_KEY, account, seenStore) ? { kind: "onboarding" } : { kind: "learn" });
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seenAndStart = () => { markSeen(TOUR_SEEN_KEY, account, seenStore); setPhase({ kind: "onboarding" }); };

  if (phase.kind === "loading") return <OnboardingLoading />;
  if (phase.kind === "learn") {
    const intro = QUICK_SWIPES[0];
    return <Intro title={intro.title} body={intro.body} primary="Learn about Golf Trips" onPrimary={() => setPhase({ kind: "tour", index: 0 })} secondary="Skip for now" onSecondary={seenAndStart} />;
  }
  if (phase.kind === "tour") {
    const slide = TOUR_SLIDES[phase.index];
    const last = phase.index === TOUR_SLIDES.length - 1;
    return <Intro title={slide.title} body={slide.body} dots={{ count: TOUR_SLIDES.length, at: phase.index }}
      primary={last ? "Start planning" : "Next"} onPrimary={() => last ? seenAndStart() : setPhase({ kind: "tour", index: phase.index + 1 })}
      secondary="Skip" onSecondary={seenAndStart} />;
  }
  return <TripOnboarding profileId={account || "me"} displayName="You" folderId={params.folder || undefined} onExit={() => router.back()}
    onCreated={(id, name) => router.replace({ pathname: "/trips/[id]", params: { id, name } })} />;
}

/** Learn and the tour's slides (website LearnScreen / TourSlides). */
function Intro({ title, body, primary, onPrimary, secondary, onSecondary, dots }: {
  title: string; body: string; primary: string; onPrimary: () => void; secondary: string; onSecondary: () => void; dots?: { count: number; at: number };
}) {
  return (
    <SafeAreaView style={styles.intro} edges={["top", "bottom"]}>
      <View style={styles.introArt}><BalataLogo light /></View>
      <View style={styles.introCopy}>
        <Text style={styles.introTitle}>{title}</Text>
        <Text style={styles.introBody}>{body}</Text>
        {dots && <View style={styles.dots}>{Array.from({ length: dots.count }, (_, i) => <View key={i} style={[styles.dot, i === dots.at && styles.dotOn]} />)}</View>}
      </View>
      <View style={styles.introActions}>
        <Button label={primary} onPress={onPrimary} />
        <Pressable accessibilityRole="button" onPress={onSecondary} style={styles.skip}><Text style={styles.skipText}>{secondary}</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  skip: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  skipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted, textDecorationLine: "underline" },
  intro: { flex: 1, backgroundColor: colors.page, paddingHorizontal: gutter, justifyContent: "space-between" },
  introArt: { flex: 1, alignItems: "center", justifyContent: "center" },
  introCopy: { gap: 10, alignItems: "center", paddingVertical: 12 },
  introTitle: { textAlign: "center", fontFamily: fonts.bold, fontSize: 30, color: colors.cream },
  introBody: { textAlign: "center", fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, color: colors.boardInk },
  dots: { flexDirection: "row", gap: 6, marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.wizardTrack },
  dotOn: { backgroundColor: colors.gold },
  introActions: { gap: 10, paddingBottom: 12 },
});
