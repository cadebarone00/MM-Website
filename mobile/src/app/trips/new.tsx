import { useCallback, useEffect, useState } from "react";
import { PREDICT_DISCLAIMER } from "@/lib/platform/predictBets";
import { DEFAULT_TEAM_WIN_COUNT, TEAM_WIN_OPTIONS } from "@/lib/platform/teamWin";
import Slider from "@react-native-community/slider";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import * as Crypto from "expo-crypto";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BUILT_IN_TRIP, planTripDraft } from "@/lib/content/builtInTrip";
import type { FeaturedTrip } from "@/lib/content/ribbon";
import { isCustomRef } from "@/lib/platform/golfGps/courseRefs";
import { plannedRounds, shortTripDate, tripDates, type GolfTripDraft } from "@/lib/platform/golfTripDraft";
import { FORMAT_NAMES } from "@/lib/platform/savedTripSetup";
import { tripBuilderSetupValues } from "@/lib/platform/tripBuilderSetup";
import { clampRoundsToDates } from "@/lib/platform/tripBuilderSteps";
import { allRoundStatsOn, APP_TRIP_STEPS, appNextStep, appPreviousStep, competeTypeOf, featureOn, hasTeamSide, isPairsDraft, PAIR_FORMATS, roundStatsOn, setAllRoundStats, startingFeatures, startingRoundFormat, TRIP_FEATURES, type AppTripStep } from "~/lib/tripBuilderAppSteps.ts";
import { markSeen, QUICK_SWIPES, TOUR_SEEN_KEY, TOUR_SLIDES, hasSeen } from "@/lib/platform/tripTour";
import { Button } from "~/components/Button.tsx";
import { BalataLogo } from "~/components/BalataLogo.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { Wizard, WizardField, WizardNote } from "~/components/setup/Wizard.tsx";
import { Counter, DateRangeCalendar, DestinationField, TripChoice } from "~/components/trips/BuilderFields.tsx";
import { CrewInvites } from "~/components/trips/CrewInvites.tsx";
import { apiJson, apiRaw, shareUrl } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { usePlayData } from "~/lib/playData.tsx";
import { takePickedCourse } from "~/lib/roundStore.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { clearTripDraft, loadSeenStore, loadTripDraft, saveTripDraft, seenStore, startTripDraft, tripDraft } from "~/lib/tripDraft.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

type Phase = { kind: "loading" } | { kind: "learn" } | { kind: "tour"; index: number } | { kind: "step"; step: AppTripStep }
  | { kind: "ready"; tripId: string; tripName: string } | { kind: "invite"; tripId: string; tripName: string };

// The app's pages (owner 2026-12-08): name, dates, players, how you're competing, where you're playing (courses + round
// formats), where you're staying, then the trip's features.
const TITLES: Record<AppTripStep, string> = {
  basics: "What's the trip?", dates: "When are you going?", players: "Who's coming?", compete: "How are you competing?", won: "How is it won?",
  golf: "Where are you playing?", lodging: "Where are you staying?", features: "Trip features",
};
const SKIP: Partial<Record<AppTripStep, GolfTripDraft>> = {
  golf: { golfSkipped: "1", golfDays: "0" }, lodging: { knowsLodging: "undecided" },
  // Skip the features (owner 2026-12-08): the trip starts with them as the page starts them, all changeable in Settings.
  features: startingFeatures(),
};
const COMPETE = [{ value: "individual", label: "Individual" }, { value: "team", label: "Team" }, { value: "both", label: "Both" }] as const;
const TEAMS = [{ value: "two-teams", label: "2 Teams" }, { value: "pairs", label: "Pairs" }] as const;
// Individual: Stroke Play or Stableford only (owner 2026-12-10: Points and Match Play removed).
const INDIVIDUAL_WIN = [{ value: "Stroke Play", label: "Stroke Play" }, { value: "Stableford", label: "Stableford" }] as const;
const PAIRS_MODE = [{ value: "match", label: "Match play" }, { value: "score", label: "Score" }] as const;
const TRAVEL = [{ value: "flying", label: "Flying" }, { value: "driving", label: "Driving" }, { value: "mix", label: "A mix" }] as const;
const LODGING = [{ value: "yes", label: "Yes, it's booked" }, { value: "no", label: "Not yet" }, { value: "undecided", label: "Not sure yet" }] as const;

/**
 * Create a Golf Trip (website Trip Builder; project_specs.md "Expo app Step 2", part 2b): Learn + tour the first time,
 * then the questions in the shared step order (lib/platform/tripBuilderSteps.ts), Create Trip, Your trip is ready,
 * Invite your crew. `?plan=featured` starts from the Featured trip's itinerary (On The Range → Plan this trip).
 */
export default function NewTrip() {
  useLightStatusBar();
  const { session } = useAuth();
  const account = session?.user.id ?? "";
  const params = useLocalSearchParams<{ plan?: string; tier?: string }>();
  const { trip: featured } = usePlayData();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [values, setValues] = useState<GolfTripDraft>({});
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [pickingRound, setPickingRound] = useState<number | null>(null);
  const set = (part: GolfTripDraft) => setValues((v) => ({ ...v, ...part }));

  const open = useCallback((step: AppTripStep) => { setValues({ ...tripDraft() }); setPhase({ kind: "step", step }); }, []);

  useEffect(() => {
    let live = true;
    void Promise.all([loadTripDraft(), loadSeenStore([TOUR_SEEN_KEY])]).then(() => {
      if (!live) return;
      if (params.plan === "featured") {
        const trip: FeaturedTrip = featured ?? BUILT_IN_TRIP;
        const tier = trip.tiers.find((t) => t.id === params.tier) ?? trip.tiers[0];
        if (tier) startTripDraft(planTripDraft(trip, tier));
      }
      if (!hasSeen(TOUR_SEEN_KEY, account, seenStore)) setPhase({ kind: "learn" });
      else open("basics");
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back from a round's course search with a pick.
  useFocusEffect(useCallback(() => {
    const picked = takePickedCourse();
    if (picked && pickingRound !== null) {
      const n = pickingRound;
      set({ [`round${n}Course`]: picked.name.slice(0, 200), [`round${n}CourseRef`]: isCustomRef(picked.ref) ? "" : picked.ref,
        [`round${n}CoursePlace`]: isCustomRef(picked.ref) ? "" : picked.place, [`round${n}CoursePar`]: picked.par == null ? "" : String(picked.par) });
      setPickingRound(null);
    }
  }, [pickingRound]));

  const seenAndStart = () => { markSeen(TOUR_SEEN_KEY, account, seenStore); open("basics"); };

  /** Next / Skip: keep the answers (website SetupStepForm.go — a changed answer makes a new trip), then the next step or Create. */
  function go(step: AppTripStep, answers: GolfTripDraft) {
    const merged = clampRoundsToDates({ ...tripDraft(), ...answers });
    startTripDraft(merged);
    const next = appNextStep(step, merged);
    const go = () => { if (next === "create") void create(); else open(next); };
    // Predict on (owner 2026-12-10): a short note on where its odds come from, then on.
    if (step === "features" && featureOn(merged, "featurePredict")) { Alert.alert("Predict", PREDICT_DISCLAIMER, [{ text: "OK", onPress: go }]); return; }
    go();
  }

  async function create() {
    setCreating(true);
    setCreateError(null);
    const answers = { ...tripDraft() };
    if (!answers.requestId) { answers.requestId = Crypto.randomUUID(); saveTripDraft({ requestId: answers.requestId }); }
    const reply = await apiJson<{ tripId?: string; url?: string }>("/api/golf-trips", { method: "POST", body: answers });
    if (!reply.ok || !reply.body.tripId) {
      setCreating(false);
      setCreateError(!reply.ok && reply.code === null ? "Couldn't reach the server. Check your connection and try again. Your answers are still here."
        : !reply.ok && reply.error ? reply.error : "We couldn't create your trip. Your answers are still here, so try again.");
      return;
    }
    const tripId = reply.body.tripId;
    // The competition answers go into the trip's Settings; a failure there doesn't stop the trip.
    const setup = tripBuilderSetupValues(answers);
    if (setup) await saveBuilderSetup(tripId, setup);
    clearTripDraft();
    setCreating(false);
    setPhase({ kind: "ready", tripId, tripName: answers.tripName || "Golf trip" });
  }

  if (phase.kind === "loading") return <View style={styles.blank}><ActivityIndicator color={colors.goldBright} /></View>;
  if (phase.kind === "learn") {
    const intro = QUICK_SWIPES[0];
    return (
      <Intro title={intro.title} body={intro.body} primary="Learn about Golf Trips" onPrimary={() => setPhase({ kind: "tour", index: 0 })} secondary="Skip for now" onSecondary={seenAndStart} />
    );
  }
  if (phase.kind === "tour") {
    const slide = TOUR_SLIDES[phase.index];
    const last = phase.index === TOUR_SLIDES.length - 1;
    return (
      <Intro title={slide.title} body={slide.body} dots={{ count: TOUR_SLIDES.length, at: phase.index }}
        primary={last ? "Start planning" : "Next"} onPrimary={() => last ? seenAndStart() : setPhase({ kind: "tour", index: phase.index + 1 })}
        secondary="Skip" onSecondary={seenAndStart} />
    );
  }
  if (phase.kind === "ready") return <Ready onInvite={() => setPhase({ kind: "invite", tripId: phase.tripId, tripName: phase.tripName })} />;
  if (phase.kind === "invite") return <InviteCrew tripId={phase.tripId} tripName={phase.tripName} onDone={() => router.replace({ pathname: "/trips/[id]", params: { id: phase.tripId, name: phase.tripName } })} />;

  const { step } = phase;
  const draft = { ...tripDraft(), ...values };
  const dates = tripDates(draft.startDate, draft.endDate);
  const rounds = plannedRounds(draft);
  const golfDays = Math.trunc(Number(values.golfDays)) || 0;
  const maxDays = dates.length || 14;
  const compete = competeTypeOf(draft), teamSide = hasTeamSide(draft), pairs = isPairsDraft(draft);
  // A round's format on screen: its pick, or the starting one for the answer on "How are you competing?".
  const roundFormat = (n: number) => { const v = values[`round${n}Format`]; return v === undefined || v === "auto" ? startingRoundFormat(compete, n - 1, pairs) : v; };
  const complete = step === "basics" ? Boolean(values.tripName?.trim() && values.destination?.trim())
    : step === "dates" ? tripDates(values.startDate, values.endDate).length > 0
    : step === "compete" ? Boolean(compete && (compete === "individual" || values.teamStructure === "two-teams" || values.teamStructure === "pairs"))
    : step === "golf" ? golfDays > 0
    : step === "lodging" ? Boolean(values.knowsLodging) : true;
  const previous = appPreviousStep(step, values);
  const stepAnswers = (): GolfTripDraft => {
    if (step === "golf") {
      const out: GolfTripDraft = { ...values, golfSkipped: "", golfDays: String(golfDays) };
      for (let d = 1; d <= golfDays; d++) { out[`day${d}Date`] = values[`day${d}Date`] ?? dates[d - 1] ?? ""; out[`day${d}Rounds`] = values[`day${d}Rounds`] === "2" ? "2" : "1"; }
      // Each round's format as shown (the starting ones become real picks).
      for (const round of rounds) out[`round${round.number}Format`] = teamSide ? roundFormat(round.number) : "";
      return out;
    }
    // Everyone on the trip plays (owner 2026-12-08: no "Are you all competing?").
    if (step === "players") return { playerCount: values.playerCount || "4", competing: "yes" };
    if (step === "features") return Object.fromEntries(TRIP_FEATURES.map((f) => [f.key, featureOn(draft, f.key) ? "on" : "off"]));
    return values;
  };

  return (
    <Wizard step={APP_TRIP_STEPS.indexOf(step)} steps={APP_TRIP_STEPS.length} title={TITLES[step]}
      titleRight={step === "golf" && rounds.length > 0 ? (
        // Stats for every round (owner 2026-12-09); each round also has its own switch below.
        <View style={styles.statsAll}>
          <Text style={styles.statsLabel}>Stats</Text>
          <Switch value={allRoundStatsOn(draft, rounds.map((r) => r.number))} onValueChange={(on) => set(setAllRoundStats(rounds.map((r) => r.number), on))}
            trackColor={{ true: colors.goldBright }} accessibilityLabel="Stats for all rounds" />
        </View>
      ) : undefined}
      onBack={() => previous === "start" ? router.back() : open(previous)}
      nextLabel={step === "features" ? (creating ? "Creating your trip…" : "Create Trip") : "Next"} busy={creating}
      nextDisabled={!complete} onNext={() => go(step, stepAnswers())}>
      {step === "basics" && (
        <>
          <WizardField label="Trip Name" value={values.tripName ?? ""} onChange={(tripName) => set({ tripName })} placeholder="Balata Masters 2027" />
          <DestinationField value={values.destination ?? ""} onChange={(destination, place) => set({ destination, destinationPlaceId: place?.placeId ?? "",
            destinationLatitude: place ? String(place.latitude) : "", destinationLongitude: place ? String(place.longitude) : "" })} />
        </>
      )}
      {step === "dates" && (
        <>
          <DateRangeCalendar start={values.startDate ?? ""} end={values.endDate ?? ""} onChange={(r) => set({ startDate: r.start ?? "", endDate: r.end ?? "" })} />
          <TripChoice question="How's everyone getting there?" options={TRAVEL} value={values.travelMode ?? ""} onChange={(travelMode) => set({ travelMode })} />
        </>
      )}
      {step === "players" && (
        <>
          <View style={styles.slider}>
            <Text style={styles.sliderLabel}>How many players?</Text>
            <Text style={styles.sliderValue}>{values.playerCount || "4"}</Text>
            <Slider minimumValue={1} maximumValue={100} step={1} value={Number(values.playerCount || 4)} onValueChange={(n) => set({ playerCount: String(n) })}
              minimumTrackTintColor={colors.gold} maximumTrackTintColor={colors.wizardTrack} thumbTintColor={colors.goldBright} accessibilityLabel="How many players" />
          </View>
        </>
      )}
      {step === "compete" && (
        <>
          {/* A new answer re-fills every round's format from it (on the next page). */}
          <TripChoice question="Format" options={COMPETE} value={values.competeType ?? ""} onChange={(competeType) => set({ competeType, teamStructure: competeType === "individual" ? "individual" : values.teamStructure === "pairs" ? "pairs" : "two-teams",
            ...Object.fromEntries(Array.from({ length: Math.max(rounds.length, 20) }, (_, i) => [`round${i + 1}Format`, "auto"])) })} />
          {(values.competeType === "team" || values.competeType === "both") && (
            <TripChoice question="Teams" options={TEAMS} value={values.teamStructure ?? ""} onChange={(teamStructure) => set({ teamStructure,
              ...Object.fromEntries(Array.from({ length: Math.max(rounds.length, 20) }, (_, i) => [`round${i + 1}Format`, "auto"])) })} />
          )}
        </>
      )}
      {/* How is it won? (owner 2026-12-10): the individual comp's type and how the team comp is won. */}
      {step === "won" && (
        <>
          {(values.competeType === "individual" || values.competeType === "both") && (
            <TripChoice question="Individual" options={INDIVIDUAL_WIN} value={values.individualWinBy || "Stroke Play"} onChange={(individualWinBy) => set({ individualWinBy })} />
          )}
          {/* Pairs (owner 2026-12-08; moved here 2026-12-10): match play points or score, on a pairs leaderboard. */}
          {(values.competeType === "team" || values.competeType === "both") && values.teamStructure === "pairs" && (
            <TripChoice question="Pairs" options={PAIRS_MODE} value={values.pairsMode ?? "match"} onChange={(pairsMode) => set({ pairsMode })} />
          )}
          {(values.competeType === "team" || values.competeType === "both") && values.teamStructure !== "pairs" && (
            <TripChoice question="Team" options={TEAM_WIN_OPTIONS} value={values.teamWinBy || "points"} onChange={(teamWinBy) => set({ teamWinBy })} />
          )}
          {(values.competeType === "team" || values.competeType === "both") && values.teamStructure !== "pairs" && (values.teamWinBy === "counting" || values.teamWinBy === "players") && (
            <Counter label={values.teamWinBy === "players" ? "Players That Count Per Team" : "Scores That Count Per Team"} value={Number(values.teamWinCount) || DEFAULT_TEAM_WIN_COUNT} min={1} max={8} onChange={(n) => set({ teamWinCount: String(n) })} />
          )}
        </>
      )}
      {step === "golf" && (
        <>
          <Counter label="How many golf days?" value={golfDays} min={0} max={maxDays} onChange={(n) => set({ golfDays: String(n), ...(values[`day${n}Date`] ? {} : { [`day${n}Date`]: dates[n - 1] ?? "" }) })} />
          {/* One box per day (owner 2026-12-08: "too busy"): its date and 1 / 2 rounds, then each round's course and format under it. */}
          {Array.from({ length: golfDays }, (_, i) => i + 1).map((d) => (
            <View key={d} style={styles.dayBox}>
              <View style={styles.dayRow}>
                <Text style={styles.dayName}>Day {d}</Text>
                {dates.length > 0 && (
                  <View style={styles.flex}>
                    <SelectField tone="dark" label="Date" value={values[`day${d}Date`] ?? dates[d - 1] ?? null} onChange={(date) => set({ [`day${d}Date`]: date })}
                      options={dates.map((date) => ({ value: date, label: shortTripDate(date) }))} />
                  </View>
                )}
                <View style={styles.circles}>
                  {(["1", "2"] as const).map((count) => {
                    const on = (values[`day${d}Rounds`] === "2" ? "2" : "1") === count;
                    return (
                      <Pressable key={count} accessibilityRole="radio" accessibilityLabel={count === "1" ? "1 round" : "2 rounds"} accessibilityState={{ checked: on }}
                        onPress={() => set({ [`day${d}Rounds`]: count })} style={[styles.circle, on && styles.circleOn]}>
                        <Text style={[styles.circleText, on && styles.circleTextOn]}>{count}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              {rounds.filter((round) => round.dayNumber === d).map((round) => {
                const name = values[`round${round.number}Course`]?.trim();
                return (
                  <View key={round.number} style={styles.roundRow}>
                    <View style={styles.roundHead}>
                      <Text style={styles.roundNumber}>Round {round.number}</Text>
                      <View style={styles.statsRound}>
                        <Text style={styles.statsSmall}>Stats</Text>
                        <Switch style={styles.smallSwitch} value={roundStatsOn(draft, round.number)} onValueChange={(on) => set({ [`round${round.number}Stats`]: on ? "" : "off" })}
                          trackColor={{ true: colors.goldBright }} accessibilityLabel={`Round ${round.number} stats`} />
                      </View>
                    </View>
                    {name ? (
                      <View style={styles.picked}>
                        <View style={styles.flex}>
                          <Text style={styles.pickedName} numberOfLines={2}>{name}</Text>
                          <Text style={styles.pickedPlace}>{values[`round${round.number}CourseRef`] ? values[`round${round.number}CoursePlace`] : "No scorecard"}</Text>
                        </View>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Change round ${round.number} course`} hitSlop={10}
                          onPress={() => set({ [`round${round.number}Course`]: "", [`round${round.number}CourseRef`]: "", [`round${round.number}CoursePlace`]: "", [`round${round.number}CoursePar`]: "" })}>
                          <SymbolView name="xmark" size={14} tintColor={colors.wizardMuted} />
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable accessibilityRole="button" onPress={() => { setPickingRound(round.number); router.push({ pathname: "/courses/search", params: { for: "setup" } }); }} style={styles.searchCourse}>
                        <SymbolView name="magnifyingglass" size={15} tintColor={colors.paperInkSoft} />
                        <Text style={styles.searchCourseText}>Search courses</Text>
                      </Pressable>
                    )}
                    {teamSide && (
                      <View style={styles.roundFormat}>
                        <SelectField tone="dark" label="Format" value={roundFormat(round.number) || "later"} onChange={(v) => set({ [`round${round.number}Format`]: v === "later" ? "" : v })}
                          options={[{ value: "later", label: "Decide later" }, ...(pairs ? PAIR_FORMATS : FORMAT_NAMES).map((name) => ({ value: name, label: name }))]} />
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </>
      )}
      {step === "lodging" && <TripChoice question="Do you know where you're staying?" options={LODGING} value={values.knowsLodging ?? ""} onChange={(knowsLodging) => set({ knowsLodging })} />}
      {step === "features" && (
        <>
          {/* One switch each, saved into the trip's Settings (owner 2026-12-08). */}
          {TRIP_FEATURES.map((f) => {
            const on = featureOn(draft, f.key);
            return (
              <View key={f.key} style={styles.featureRow}>
                <Text style={styles.featureLabel} numberOfLines={1}>{f.label}</Text>
                <Switch style={styles.featureSwitch} value={on} onValueChange={(v) => set({ [f.key]: v ? "on" : "off" })} accessibilityLabel={f.label}
                  trackColor={{ false: colors.wizardTrack, true: colors.gold }} thumbColor={colors.cream} ios_backgroundColor={colors.wizardTrack} />
              </View>
            );
          })}
          {createError && <WizardNote tone="error">{createError}</WizardNote>}
        </>
      )}
      {SKIP[step] && !creating && (
        <Pressable accessibilityRole="button" onPress={() => go(step, SKIP[step]!)} style={styles.skip}><Text style={styles.skipText}>Skip for now</Text></Pressable>
      )}
    </Wizard>
  );
}

/** Learn and the tour's slides (website LearnScreen / TourSlides; their phone pictures arrive with the native trip page). */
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

/** "Your trip is ready" (website TripReadyScreen) → Invite your crew. */
function Ready({ onInvite }: { onInvite: () => void }) {
  return (
    <SafeAreaView style={styles.intro} edges={["top", "bottom"]}>
      <View style={styles.introArt}><BalataLogo light /></View>
      <View style={styles.introCopy}><Text style={styles.introTitle}>Your trip is ready</Text></View>
      <View style={styles.introActions}><Button label="Invite your crew" onPress={onInvite} /></View>
    </SafeAreaView>
  );
}

/**
 * Invite your crew: the trip's Trip link (spec "Invites cleanup" 2026-12-06) with one Share button (Apple share sheet). It never expires and
 * lives in Trip Settings → General afterwards. Done opens the trip.
 */
/**
 * The builder's answers into Trip Settings (owner 2026-12-15 fix): creating a trip with picked courses already saved its
 * settings once (revision 1), so a blind revision-0 save was refused and Both / how it's won / features were lost. On a
 * conflict, read the saved settings and save again on top of them (courses kept).
 */
async function saveBuilderSetup(tripId: string, setup: Record<string, unknown>) {
  const put = (values: Record<string, unknown>, revision: number) =>
    apiJson(`/api/golf-trips/${tripId}/setup`, { method: "PUT", body: { values, revision, writeId: Crypto.randomUUID() } });
  const first = await put(setup, 0);
  if (first.ok) return;
  for (let attempt = 0; attempt < 2; attempt++) {
    const page = await apiJson<{ data?: { setupSnapshot?: { values?: Record<string, unknown>; revision?: number } } }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}`);
    const snap = page.ok ? page.body.data?.setupSnapshot : undefined;
    if (!snap || typeof snap.revision !== "number") return;
    if ((await put({ ...(snap.values ?? {}), ...setup }, snap.revision)).ok) return;
  }
}

function InviteCrew({ tripId, tripName, onDone }: { tripId: string; tripName: string; onDone: () => void }) {
  const [link, setLink] = useState<{ url: string } | null>(null);
  const [off, setOff] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    apiRaw<{ code?: string; url?: string }>(`/api/golf-trips/${tripId}/join-link`).then((reply) => {
      if (reply.status >= 200 && reply.status < 300 && reply.body?.code && reply.body.url) setLink({ url: reply.body.url.startsWith("http") ? reply.body.url : shareUrl(reply.body.url) });
      else setOff(true);
    });
  }, [tripId]);
  const shown = off ? "Couldn't get your link right now." : link?.url ?? "Getting your link…";
  const text = off ? "" : link?.url ?? "";
  return (
    <SafeAreaView style={styles.intro} edges={["top", "bottom"]}>
      <View style={styles.introCopy}>
        <Text style={styles.introTitle}>Invite your crew</Text>
        <View style={styles.codeBox}><Text style={styles.code} selectable numberOfLines={2}>{shown}</Text></View>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      <CrewInvites tripId={tripId} />
      <View style={styles.introActions}>
        <Button label="Share" icon={SHARE_ICON} disabled={!text} onPress={() => { void shareLink({ url: text, text: `Join ${tripName} on Balata` }).then(ok => { if (!ok) setNote("Couldn't share. Press and hold the link to copy it."); }); }} />
        <Pressable accessibilityRole="button" onPress={onDone} style={styles.skip}><Text style={styles.skipText}>Done</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  blank: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.maroon900 },
  question: { fontFamily: fonts.semibold, fontSize: 20, color: colors.white },
  skip: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  skipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted, textDecorationLine: "underline" },
  slider: { gap: 6, padding: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  sliderLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  sliderValue: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  dayRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dayName: { width: 48, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  circles: { flexDirection: "row", gap: 6 },
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  circleOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  circleText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  circleTextOn: { color: colors.maroon900 },
  roundRow: { gap: 6, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  dayBox: { gap: 10, padding: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  roundFormat: { marginTop: 2 },
  // The switch sits in the middle of the card, top to bottom (owner 2026-12-08).
  featureRow: { height: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  featureLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: colors.cream, includeFontPadding: false },
  featureSwitch: { alignSelf: "center", marginVertical: 0 },
  roundNumber: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  roundHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statsAll: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  statsLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  statsRound: { flexDirection: "row", alignItems: "center", gap: 4 },
  statsSmall: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  smallSwitch: { transform: [{ scaleX: 0.75 }, { scaleY: 0.75 }] },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickedName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  pickedPlace: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  searchCourse: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.paperBorder, backgroundColor: colors.paper },
  searchCourseText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.paperInkSoft },
  maroonMark: { fontFamily: fonts.bold, fontSize: 48, color: colors.goldBright },
  maroonTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  intro: { flex: 1, backgroundColor: colors.maroon900, paddingHorizontal: gutter, justifyContent: "space-between" },
  introArt: { flex: 1, alignItems: "center", justifyContent: "center" },
  introMark: { fontFamily: fonts.bold, fontSize: 96, color: colors.goldBright },
  readyMark: { fontSize: 120 },
  introCopy: { gap: 10, alignItems: "center", paddingVertical: 12 },
  introTitle: { textAlign: "center", fontFamily: fonts.bold, fontSize: 30, color: colors.cream },
  introBody: { textAlign: "center", fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, color: colors.boardInk },
  dots: { flexDirection: "row", gap: 6, marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.wizardTrack },
  dotOn: { backgroundColor: colors.gold },
  introActions: { gap: 10, paddingBottom: 12 },
  codeBox: { alignSelf: "stretch", padding: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  code: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardLink },
});
