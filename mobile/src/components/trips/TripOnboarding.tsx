import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BackButton } from "~/components/BackButton.tsx";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import * as Crypto from "expo-crypto";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { tripDates, shortTripDate } from "@/lib/platform/golfTripDraft";
import { addMyItem, type TravelItem, type TravelKind } from "@/lib/platform/tripTravel";
import { privateOnly, type SavedTravelSnapshot } from "@/lib/platform/savedTripTravel";
import { competitionIsOn, setCompetitionTypeEnabled, enableCompetitionType } from "@/lib/platform/competitionToggle";
import { Button } from "~/components/Button.tsx";
import { WizardField } from "~/components/setup/Wizard.tsx";
import { DateRangeCalendar, DestinationField } from "./BuilderFields.tsx";
import { Competition, ScheduleCompetition } from "./TripSetupEditors.tsx";
import { CompetitionExtras, CompetitionTypeTile } from "./TripSettings.tsx";
import { TripTravelForm, type SavedLeg } from "./TripTravelForm.tsx";
import { CrewInvites, type InvitePick } from "./CrewInvites.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { apiJson, apiRaw, shareUrl } from "~/lib/api.ts";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { DRAFT_TRIP_ID, draftTripBasis, draftTripRecord, draftTripState, startDraftTrip, stopDraftTrip, type DraftParsConfirm } from "~/lib/draftTripServer.ts";
import { saveTripDraft, tripDraft, clearTripDraft } from "~/lib/tripDraft.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";

/**
 * Trip onboarding (project_specs.md "Trip onboarding = the trip's own Settings, as questions", owner 2026-12-16):
 * name · location · dates → what's next (timeline) → rounds → competition → flights → hotel → rental car → invite players → Create.
 * The middle pages are the REAL Settings / Itinerary pages, filling in a draft trip on the phone (lib/draftTripServer.ts);
 * nothing is saved until Create Trip. `simulate` (Building blocks → Trip onboarding): Create Trip saves nothing either.
 */
export const ONBOARDING_STEPS = ["basics", "timeline", "competition", "rounds", "flights", "hotel", "car", "friends", "invite"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** The timeline page (owner 2026-12-16): one dot per part, a line joining them, a short line under each. */
export const TIMELINE: { title: string; body: string }[] = [
  { title: "Competition", body: "Teams, individual or both, and how the trip is won." },
  { title: "Golf Schedule", body: "Add your rounds and courses. As many or as few as you know." },
  { title: "Flights", body: "Add your flight so it shows on the trip's itinerary." },
  { title: "Hotels", body: "Where you're staying, with check-in and check-out." },
  { title: "Rental Car", body: "Pickup and drop-off for the car." },
  { title: "Invite your friends", body: "Pick who's coming." },
];

/** A flight / hotel / car the organizer added, saved to their itinerary after Create Trip. */
type PlanAdd = Omit<TravelItem, "createdBy" | "source" | "optOutAllowed">;
const newId = (prefix: string) => `${prefix}${Crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;

type Basics = { tripName: string; destination: string; destinationPlaceId: string; destinationLatitude: string; destinationLongitude: string; startDate: string; endDate: string;
  /** Trip size (owner 2026-12-16): sent as the trip's expected player count. */ playerCount: string };
const basicsFrom = (d: Record<string, string>): Basics => ({ tripName: d.tripName ?? "", destination: d.destination ?? "", destinationPlaceId: d.destinationPlaceId ?? "",
  destinationLatitude: d.destinationLatitude ?? "", destinationLongitude: d.destinationLongitude ?? "", startDate: d.startDate ?? "", endDate: d.endDate ?? "", playerCount: d.playerCount || "4" });
const parse = <T,>(text: string | undefined, fallback: T): T => { try { return text ? JSON.parse(text) as T : fallback; } catch { return fallback; } };

/** The simulator's made-up trip, used when it jumps past the first page. */
const SIM_BASICS: Basics = { tripName: "Scottsdale Weekend", destination: "Scottsdale, AZ", destinationPlaceId: "", destinationLatitude: "", destinationLongitude: "",
  startDate: "2027-04-22", endDate: "2027-04-25", playerCount: "8" };

export function TripOnboarding({ simulate = false, simStart, profileId, displayName, onExit, onCreated, folderId }: {
  simulate?: boolean; profileId: string; displayName: string;
  /** Trip History → Create next edition (owner 2026-12-23): the new trip is a year inside this folder. */ folderId?: string;
  /** Simulator only: open on this page (past the first one, with a made-up name, place and dates). */ simStart?: OnboardingStep;
  /** Back from the first page (or Done in the simulator). */ onExit: () => void;
  /** Go to my trip (not called in the simulator). */ onCreated: (tripId: string, tripName: string) => void;
}) {
  // The simulator starts empty and keeps nothing; the real one picks up where the organizer was.
  const saved: Record<string, string> = simulate ? (simStart && simStart !== "basics" ? { ...SIM_BASICS } : {}) : tripDraft();
  const [step, setStep] = useState<OnboardingStep>(simulate ? simStart ?? "basics" : (ONBOARDING_STEPS as readonly string[]).includes(saved.onboardingStep ?? "") && saved.onboardingStep !== "invite" ? saved.onboardingStep as OnboardingStep : "basics");
  const [basics, setBasics] = useState<Basics>(basicsFrom(saved));
  const [plans, setPlans] = useState<PlanAdd[]>(parse(saved.onboardingPlans, []));
  // Who to invite (owner 2026-12-20): picked before the trip exists, sent by Create Trip.
  const [invites, setInvites] = useState<InvitePick[]>(parse(saved.onboardingInvites, []));
  const pickInvites = (list: InvitePick[]) => { setInvites(list); if (!simulate) saveTripDraft({ onboardingInvites: JSON.stringify(list) }); };
  const [open, setOpen] = useState<null | "rounds" | "competition" | TravelKind>(null);
  // Competition → Customize: the page's own back button returns to the cards (one back button, owner 2026-12-16).
  const [compPage, setCompPage] = useState<null | "team" | "individual">(null);
  const dates = tripDates(basics.startDate, basics.endDate);
  const basicsDone = !!basics.tripName.trim() && !!basics.destination.trim() && dates.length > 0;

  // The draft trip the Settings pages edit: (re)made whenever the name or dates change, keeping what's filled in.
  const trip = useMemo(() => basicsDone ? draftTripRecord({ name: basics.tripName, destination: basics.destination, startDate: basics.startDate, endDate: basics.endDate, profileId, displayName, players: Number(basics.playerCount) || 1 }) : null,
    [basicsDone, basics.tripName, basics.destination, basics.startDate, basics.endDate, basics.playerCount, profileId, displayName]);
  useEffect(() => {
    if (!trip) return;
    const state = draftTripState();
    startDraftTrip(trip, state ?? { values: parse(saved.onboardingSetup, null), pars: parse(saved.onboardingPars, []) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `saved` is only the first load
  }, [trip]);
  useEffect(() => () => stopDraftTrip(), []);

  /** Keep where we are (real flow only), so closing the app mid-way picks up here. */
  const remember = (next: OnboardingStep, extra: { plans?: PlanAdd[] } = {}) => {
    if (simulate) return;
    const state = draftTripState();
    saveTripDraft({ ...basics, onboardingStep: next, onboardingPlans: JSON.stringify(extra.plans ?? plans),
      ...(state ? { onboardingSetup: JSON.stringify(state.values), onboardingPars: JSON.stringify(state.pars) } : {}) });
  };
  const goTo = (next: OnboardingStep) => { setOpen(null); remember(next); setStep(next); };
  const index = ONBOARDING_STEPS.indexOf(step);
  const next = () => goTo(ONBOARDING_STEPS[Math.min(index + 1, ONBOARDING_STEPS.length - 1)]);
  const back = () => { if (open) { setOpen(null); return; } if (index === 0) onExit(); else goTo(ONBOARDING_STEPS[index - 1]); };
  const later = step !== "basics" && step !== "friends" && step !== "invite" ? () => goTo("friends") : undefined;
  const addPlans = (items: PlanAdd[]) => { const list = [...plans, ...items]; setPlans(list); remember(ONBOARDING_STEPS[index + 1], { plans: list }); setOpen(null); setStep(ONBOARDING_STEPS[index + 1]); };

  if (step === "basics") return (
    <Page tight step={index} title="Start your trip" onBack={back} primary={{ label: "Next", onPress: next, disabled: !basicsDone }}>
      <WizardField compact label="Trip Name" value={basics.tripName} onChange={(tripName) => setBasics((b) => ({ ...b, tripName }))} placeholder="Balata Masters 2027" maxLength={120} />
      <DestinationField value={basics.destination} onChange={(destination, place) => setBasics((b) => ({ ...b, destination, destinationPlaceId: place?.placeId ?? "",
        destinationLatitude: place ? String(place.latitude) : "", destinationLongitude: place ? String(place.longitude) : "" }))} compact />
      <View style={styles.players}>
        <Text style={styles.playersLabel}>Players</Text>
        {/* Tap the number to type it (owner 2026-12-16); leaving the box puts it back in 1–100. */}
        <TextInput value={basics.playerCount} keyboardType="number-pad" maxLength={3} selectTextOnFocus accessibilityLabel="Number of players"
          onChangeText={(text) => setBasics((b) => ({ ...b, playerCount: text.replace(/[^0-9]/g, "") }))}
          onEndEditing={() => setBasics((b) => ({ ...b, playerCount: String(Math.min(100, Math.max(1, Number(b.playerCount) || 1))) }))}
          style={styles.playersValue} />
        <AppleStepper label="Players" minusDisabled={(Number(basics.playerCount) || 1) <= 1} plusDisabled={(Number(basics.playerCount) || 1) >= 100}
          onMinus={() => setBasics((b) => ({ ...b, playerCount: String(Math.max(1, (Number(b.playerCount) || 1) - 1)) }))}
          onPlus={() => setBasics((b) => ({ ...b, playerCount: String(Math.min(100, (Number(b.playerCount) || 1) + 1)) }))} />
      </View>
      <DateRangeCalendar compact start={basics.startDate} end={basics.endDate} onChange={(r) => setBasics((b) => ({ ...b, startDate: r.start ?? "", endDate: r.end ?? "" }))} />
    </Page>
  );

  if (step === "timeline") return (
    <Page step={index} title="Here's what's next" note="Fill in what you know now. Skip anything and add it in the trip later." onBack={back}
      primary={{ label: "Let's go", onPress: next }} later={later}>
      <Timeline />
    </Page>
  );

  if (step === "rounds") return open === "rounds" && trip ? (
    <Page step={index} title="Golf Schedule" note="Add as much or as little as you want. You can add or take away rounds later." onBack={back} primary={{ label: "Next", onPress: next }} later={later}>
      <DraftSettings trip={trip}>{(props) => <><ScheduleCompetition {...props} /><CompetitionExtras only="gps" values={props.values} writeMany={props.writeMany!} basis={props.basis} /></>}</DraftSettings>
    </Page>
  ) : (
    <Question step={index} title="Add rounds?" body="Pick your courses and tee times now, or add them later." onBack={back}
      onYes={() => setOpen("rounds")} onSkip={next} later={later} />
  );

  if (step === "competition") return open === "competition" && trip ? (
    <Page step={index} title={compPage === "team" ? "Team Comp" : compPage === "individual" ? "Indi Comp" : "Competition"} onBack={compPage ? () => setCompPage(null) : back}
      primary={compPage ? { label: "Done", onPress: () => setCompPage(null) } : { label: "Next", onPress: next }} later={compPage ? undefined : later}>
      <DraftSettings trip={trip}>{(props) => <CompetitionPicker {...props} page={compPage} setPage={setCompPage} />}</DraftSettings>
    </Page>
  ) : (
    <Question step={index} title="Is this trip a competition?" body="Teams, an individual leaderboard, or both." onBack={back}
      onYes={() => setOpen("competition")} yesLabel="Yes" skipLabel="No" onSkip={next} later={later} />
  );

  if (step === "flights" || step === "hotel" || step === "car") {
    const kind: TravelKind = step === "flights" ? "flight" : step === "hotel" ? "lodging" : "ride";
    const copy = step === "flights" ? { title: "Add flight information?", body: "Your flight shows on the trip's itinerary.", added: "flight" }
      : step === "hotel" ? { title: "Add hotel information?", body: "Where you're staying, with check-in and check-out.", added: "stay" }
      : { title: "Add a rental car?", body: "Pickup and drop-off times for the car.", added: "rental car" };
    const count = plans.filter((p) => p.kind === kind && (kind !== "ride" || p.details.rideType === "rental")).length;
    return <>
      <Question step={index} title={copy.title} body={count ? `${count} ${copy.added}${count === 1 ? "" : "s"} added. Add another, or go on.` : copy.body} onBack={back}
        yesLabel={count ? "Add another" : "Yes"} skipLabel={count ? "Next" : "Skip"} onYes={() => setOpen(kind)} onSkip={next} later={later} />
      {open === kind && <TripTravelForm kind={kind} defaultDay={basics.startDate} initial={kind === "ride" ? { rideType: "rental" } : undefined} onClose={() => setOpen(null)}
        onSave={(details, startsAt, endsAt) => addPlans([{ id: newId("tr"), kind, details, startsAt, endsAt, joinPolicy: "none" }])}
        onSaveFlights={kind === "flight" ? (legs: SavedLeg[]) => {
          const connectionId = legs.length > 1 ? newId("cx") : undefined;
          addPlans(legs.map((leg) => ({ id: newId("tr"), kind: "flight", details: connectionId ? { ...leg.details, connectionId } : leg.details, startsAt: leg.startsAt, endsAt: leg.endsAt, joinPolicy: "none" })));
        } : undefined} />}
    </>;
  }

  if (step === "friends") return (
    <Page fill step={index} title="Invite your friends" onBack={back} primary={{ label: "Next", onPress: next }}>
      <CrewInvites picks={invites} onPicks={pickInvites} />
    </Page>
  );

  return <Invite folderId={folderId} simulate={simulate} basics={basics} plans={plans} invites={invites} onBack={back} onDone={(tripId) => {
    if (simulate || !tripId) { onExit(); return; }
    onCreated(tripId, basics.tripName.trim());
  }} />;
}

type EditorProps = Parameters<typeof ScheduleCompetition>[0];

/** The real Settings pages on the draft trip: same saves (useTripSetup), answered by the draft server. */
function DraftSettings({ trip, children }: { trip: NonNullable<ReturnType<typeof draftTripRecord>>; children: (props: EditorProps) => ReactNode }) {
  const initial = draftTripState()?.values ?? {};
  const setup = useTripSetup(DRAFT_TRIP_ID, initial);
  const basis = draftTripBasis() ?? { startDate: trip.trip.start_date, endDate: trip.trip.end_date, rounds: [] };
  return <View style={styles.editor}>{children({ values: setup.values, write: setup.write, writeMany: setup.writeMany, saveWith: setup.saveWith, basis, trip, readOnly: false, scoring: null })}</View>;
}

/** Competition (owner 2026-12-16: "our Comp settings"): Trip Settings' Team / Individual tiles, each opening its real page. */
function CompetitionPicker({ page, setPage, ...props }: EditorProps & { page: null | "team" | "individual"; setPage: (page: null | "team" | "individual") => void }) {
  const types = (props.values.localCompetitionType ?? {}) as { team?: string | null; individual?: string | null };
  const toggle = (kind: "team" | "individual", value: string) =>
    props.writeMany!(value === "On" && props.values.competitionParked ? enableCompetitionType(props.values, kind) : setCompetitionTypeEnabled(props.values, kind, value === "On"));
  if (page) return <Competition {...props} kind={page} />;
  return <>
    <View style={{ flexDirection: "row", gap: 16 }}>
      <CompetitionTypeTile kind="team" active={!!types.team} onToggle={(v) => toggle("team", v)} onOpen={() => setPage("team")} />
      <CompetitionTypeTile kind="individual" active={!!types.individual} onToggle={(v) => toggle("individual", v)} onOpen={() => setPage("individual")} />
    </View>
    <CompetitionExtras values={props.values} writeMany={props.writeMany!} basis={props.basis} />
  </>;
}

/** The timeline: dots down the left, a line joining them, each part's name and a short line under it. */
export function Timeline() {
  return <View accessibilityRole="list">
    {TIMELINE.map((item, i) => {
      const last = i === TIMELINE.length - 1;
      return <View key={item.title} style={styles.timeRow} accessible accessibilityLabel={`${i + 1}. ${item.title}. ${item.body}`}>
        <View style={styles.timeRail}>
          <View style={styles.timeDot} />
          {!last && <View style={styles.timeLine} />}
        </View>
        <View style={[styles.timeText, !last && { paddingBottom: 22 }]}>
          <Text style={styles.timeTitle}>{item.title}</Text>
          <Text style={styles.timeBody}>{item.body}</Text>
        </View>
      </View>;
    })}
  </View>;
}

/** The last page: what the trip gets (sample visuals), Create Trip, then the invite link. */
function Invite({ simulate, basics, plans, invites, onBack, onDone, folderId }: { folderId?: string; simulate: boolean; basics: Basics; plans: PlanAdd[]; invites: InvitePick[]; onBack: () => void; onDone: (tripId: string | null) => void }) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<{ tripId: string | null; link: string | null; warnings: string[] } | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const create = async () => {
    setCreating(true); setError(null);
    if (simulate) { await new Promise((r) => setTimeout(r, 700)); setMade({ tripId: null, link: "https://www.balatagolfapp.com/join/SIMULATOR", warnings: [] }); setCreating(false); return; }
    const result = await createTrip(basics, plans, invites, folderId);
    setCreating(false);
    if (!result.ok) { setError(result.error); return; }
    clearTripDraft();
    setMade({ tripId: result.tripId, link: result.link, warnings: result.warnings });
  };

  return <Page step={ONBOARDING_STEPS.length - 1} title={made ? "Invite your friends" : "Your trip, on Balata"} onBack={made ? undefined : onBack}
    note={made ? "Send this link to everyone going. It's also in Trip Settings anytime." : "Live odds, leaderboards and stats, all in one place for your friends."}
    primary={made ? { label: "Go to my trip", onPress: () => onDone(made.tripId) } : { label: creating ? "Creating your trip…" : "Create Trip", onPress: () => void create(), busy: creating }}>
    {made ? <>
      <GoldBox style={styles.linkBox}><Text style={styles.link} selectable numberOfLines={2}>{made.link ?? "Couldn't get your link right now. It's in Trip Settings → General."}</Text></GoldBox>
      {made.link && <Button variant="secondaryOnDark" label="Share invite link" icon={SHARE_ICON} onPress={() => { void shareLink({ url: made.link!, text: `Join ${basics.tripName.trim()} on Balata` }).then((ok) => { if (!ok) setNote("Couldn't share. Press and hold the link to copy it."); }); }} />}
      {note && <Text style={styles.note}>{note}</Text>}
      {made.warnings.map((w) => <Text key={w} style={styles.warn} accessibilityRole="alert">{w}</Text>)}
      {simulate && <Text style={styles.note}>Simulator: nothing was saved. This link is pretend.</Text>}
    </> : <>
      <Showcase />
      <Text style={styles.summary}>{`${basics.tripName.trim()} · ${basics.destination.trim()}${basics.startDate ? ` · ${shortTripDate(basics.startDate)} – ${shortTripDate(basics.endDate)}` : ""}`}</Text>
      {error && <Text style={styles.warn} accessibilityRole="alert">{error}</Text>}
    </>}
  </Page>;
}

/**
 * Sample visuals of what a trip gets (owner 2026-12-16: "how cool our Predict stuff is", stats). Drawn, not real data,
 * but no made-up friends (owner 2026-12-16): the leaderboard is You + numbered player spots, and the odds use this
 * trip's team names (Team A / Team B until they're named).
 */
export function Showcase() {
  const named = (draftTripState()?.values.teamNames ?? []) as unknown[];
  const team = (i: number) => typeof named[i] === "string" && (named[i] as string).trim() ? (named[i] as string).trim() : `Team ${i === 0 ? "A" : "B"}`;
  return <View style={{ gap: 10 }} accessibilityLabel="What your trip gets: Predict odds, live leaderboard and player stats (sample)">
    <GoldBox style={styles.show}>
      <Text style={styles.showLabel}>PREDICT · TEAM ODDS</Text>
      <View style={styles.oddsRow}><Text style={styles.oddsTeam} numberOfLines={1}>{team(0)}</Text><Text style={styles.oddsPct}>62%</Text></View>
      <View style={styles.bar}><View style={[styles.barFill, { width: "62%" }]} /></View>
      <View style={styles.oddsRow}><Text style={styles.oddsTeamDim} numberOfLines={1}>{team(1)}</Text><Text style={styles.oddsPctDim}>38%</Text></View>
    </GoldBox>
    <View style={{ flexDirection: "row", gap: 10 }}>
      <GoldBox style={[styles.show, { flex: 1 }]}>
        <Text style={styles.showLabel}>LIVE LEADERBOARD</Text>
        {[["1", "You", "−3"], ["2", "Player 2", "E"], ["3", "Player 3", "+2"]].map(([pos, name, score]) => <View key={pos} style={styles.lbRow}>
          <Text style={styles.lbPos}>{pos}</Text><Text style={styles.lbName}>{name}</Text><Text style={styles.lbScore}>{score}</Text>
        </View>)}
      </GoldBox>
      <GoldBox style={[styles.show, { flex: 1 }]}>
        <Text style={styles.showLabel}>PLAYER STATS</Text>
        {[["FWY", "64%"], ["GREEN", "50%"], ["PUTTS", "31"]].map(([label, value]) => <View key={label} style={styles.lbRow}>
          <Text style={styles.statLabel}>{label}</Text><Text style={styles.lbScore}>{value}</Text>
        </View>)}
      </GoldBox>
    </View>
    <Text style={styles.sample}>Sample</Text>
  </View>;
}

/**
 * Create Trip: the trip, then its settings (the draft), then confirmed pars, then the flights / hotel / car on my
 * itinerary, then the picked players' invites and the invite link. A part that fails doesn't undo the trip: it comes back as a warning.
 */
async function createTrip(basics: Basics, plans: PlanAdd[], invites: InvitePick[], folderId?: string): Promise<{ ok: true; tripId: string; link: string | null; warnings: string[] } | { ok: false; error: string }> {
  const state = draftTripState();
  const answers = tripDraft();
  const requestId = answers.requestId || Crypto.randomUUID();
  if (!answers.requestId) saveTripDraft({ requestId });
  const has = (kind: TravelKind) => plans.some((p) => p.kind === kind);
  const body = { ...basics, tripName: basics.tripName.trim(), destination: basics.destination.trim(), requestId, golfSkipped: "1", golfDays: "0",
    competing: state && competitionIsOn(state.values) ? "yes" : "no", knowsFlights: has("flight") ? "yes" : "undecided", knowsLodging: has("lodging") ? "yes" : "undecided",
    knowsTransportation: has("ride") ? "yes" : "undecided", ...(folderId ? { folderId } : {}) };
  const reply = await apiJson<{ tripId?: string }>("/api/golf-trips", { method: "POST", body });
  if (!reply.ok || !reply.body.tripId) {
    return { ok: false, error: !reply.ok && reply.code === null ? "Couldn't reach the server. Check your connection and try again. Your answers are still here."
      : !reply.ok && reply.error ? reply.error : "We couldn't create your trip. Your answers are still here, so try again." };
  }
  const tripId = reply.body.tripId;
  const warnings: string[] = [];
  if (state && !(await saveSetup(tripId, state.values))) warnings.push("Your golf schedule and competition didn't save. Add them in Trip Settings.");
  // Owner rule 2026-12-24: a course's pars come from its scorecard by themselves (the server copied them with the setup
  // save above). Only a course typed by hand has a typed scorecard that can fail to save.
  if (state?.pars.length && !(await savePars(tripId, state.pars))) warnings.push("A course you typed by hand didn't keep its scorecard. Add it in the Golf Schedule.");
  if (plans.length && !(await savePlans(tripId, plans))) warnings.push("Your flights, hotel or car didn't save. Add them in the trip's Itinerary.");
  const missed = await sendInvites(tripId, invites);
  if (missed.length) warnings.push(`Couldn't invite ${missed.join(", ")}. Invite them in Trip Settings → Players.`);
  const link = await apiRaw<{ code?: string; url?: string }>(`/api/golf-trips/${tripId}/join-link`);
  const url = link.status >= 200 && link.status < 300 && link.body?.code && link.body.url ? (link.body.url.startsWith("http") ? link.body.url : shareUrl(link.body.url)) : null;
  return { ok: true, tripId, link: url, warnings };
}

/** The normal trip invite (Messages card, Activity, notification) to everyone picked; returns the names that failed. */
async function sendInvites(tripId: string, invites: InvitePick[]): Promise<string[]> {
  const missed: string[] = [];
  for (const person of invites) {
    const reply = await apiJson("/api/app/invites/friends", { method: "POST", body: { kind: "trip", id: tripId, friend: person.id } });
    if (!reply.ok && !/already/i.test(reply.error ?? "")) missed.push(person.name);
  }
  return missed;
}

/** The draft's settings into the new trip (on top of whatever creating it saved, on a revision conflict). */
async function saveSetup(tripId: string, values: Record<string, unknown>): Promise<boolean> {
  const put = (v: Record<string, unknown>, revision: number) => apiJson(`/api/golf-trips/${tripId}/setup`, { method: "PUT", body: { values: v, revision, writeId: Crypto.randomUUID() } });
  if ((await put(values, 0)).ok) return true;
  for (let attempt = 0; attempt < 2; attempt++) {
    const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(`/api/golf-trips/${tripId}/setup`);
    if (latest.status !== 200 || !latest.body || typeof latest.body.revision !== "number") return false;
    if ((await put({ ...(latest.body.values ?? {}), ...values }, latest.body.revision)).ok) return true;
  }
  return false;
}

async function savePars(tripId: string, pars: DraftParsConfirm[]): Promise<boolean> {
  let ok = true;
  for (const body of pars) {
    const reply = await apiRaw<{ ok?: boolean }>(`/api/golf-trips/${tripId}/round-pars`, { method: "POST", body });
    if (reply.status !== 200 && body.source !== "course") ok = false;
  }
  return ok;
}

async function savePlans(tripId: string, plans: PlanAdd[]): Promise<boolean> {
  const page = await apiRaw<{ data?: { planSnapshot?: SavedTravelSnapshot } }>(`/api/app/golf-trips/${encodeURIComponent(tripId)}`);
  const snap = page.status === 200 ? page.body?.data?.planSnapshot : undefined;
  if (!snap?.available || !snap.travel.meId) return false;
  const travel = plans.reduce(addMyItem, snap.travel);
  const reply = await apiRaw<{ ok?: boolean }>(`/api/golf-trips/${encodeURIComponent(tripId)}/plans`,
    { method: "PUT", body: { travel: privateOnly(travel, travel.meId), revision: snap.revision, writeId: Crypto.randomUUID() } });
  return reply.status === 200 && !!reply.body?.ok;
}

/** A yes / skip question page. */
function Question({ step, title, body, onBack, onYes, onSkip, later, yesLabel = "Yes", skipLabel = "Skip" }: {
  step: number; title: string; body: string; onBack: () => void; onYes: () => void; onSkip: () => void; later?: () => void; yesLabel?: string; skipLabel?: string;
}) {
  return <Page step={step} title={title} note={body} onBack={onBack} primary={{ label: yesLabel, onPress: onYes }} secondary={{ label: skipLabel, onPress: onSkip }} later={later} />;
}

/**
 * One onboarding page in the trip's maroon look: Back + step dots on top, the title, a short line, the page, then the
 * buttons right under it (owner rule 2026-11-20: nothing pinned to the bottom, so the keyboard never covers a field),
 * and "Add everything later" last.
 */
function Page({ step, title, note, onBack, primary, secondary, later, children, tight = false, fill = false }: {
  /** Smaller title and spacing so the page fits without scrolling (first page). */ tight?: boolean;
  /** The page scrolls its own list; the button stays at the bottom. */ fill?: boolean;
  step: number; title: string; note?: string; onBack?: () => void; children?: ReactNode;
  primary: { label: string; onPress: () => void; disabled?: boolean; busy?: boolean }; secondary?: { label: string; onPress: () => void }; later?: () => void;
}) {
  const top = (
    <View style={styles.top}>
      {onBack ? <BackButton onPress={onBack} titleGap={0} /> : <View style={styles.backButton} />}
      <View style={styles.dots} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: ONBOARDING_STEPS.length, now: step + 1 }}>
        {ONBOARDING_STEPS.map((s, i) => <View key={s} style={[styles.dot, i <= step && styles.dotOn]} />)}
      </View>
      <View style={styles.backButton} />
    </View>
  );
  if (fill) return <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
    {top}
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      {children}
    </KeyboardAvoidingView>
    <View style={styles.fillButtons}><Button label={primary.label} onPress={primary.onPress} disabled={primary.disabled || primary.busy} loading={primary.busy} /></View>
  </SafeAreaView>;
  return <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {top}
      <ScrollView contentContainerStyle={[styles.body, tight && styles.bodyTight]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Text style={[styles.title, tight && styles.titleTight]} accessibilityRole="header">{title}</Text>
        {note ? <Text style={styles.lead}>{note}</Text> : null}
        {children}
        <View style={styles.buttons}>
          <Button label={primary.label} onPress={primary.onPress} disabled={primary.disabled || primary.busy} loading={primary.busy} />
          {secondary && <Button variant="secondaryOnDark" label={secondary.label} onPress={secondary.onPress} />}
          {later && <Pressable accessibilityRole="button" onPress={later} style={styles.later}><Text style={styles.laterText}>Add everything later</Text></Pressable>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function OnboardingLoading() {
  return <View style={[styles.page, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={colors.goldBright} /></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 6, paddingBottom: 4 },
  backButton: { width: 32, height: 32, alignItems: "flex-start", justifyContent: "center" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: withAlpha(colors.cream, 0.2) },
  dotOn: { backgroundColor: colors.avatarGold },
  body: { paddingHorizontal: gutter, paddingTop: 18, paddingBottom: 40, gap: 14 },
  title: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, color: colors.cream },
  fill: { flex: 1, paddingHorizontal: gutter, paddingTop: 18, gap: 14 },
  fillButtons: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 12 },
  bodyTight: { paddingTop: 8, paddingBottom: 16, gap: 10 },
  titleTight: { fontSize: 26, lineHeight: 32 },
  players: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  playersLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  // A box round the number says "tap to type" (owner 2026-12-16); tapping anywhere else closes the keyboard.
  playersValue: { minWidth: 52, minHeight: 34, paddingVertical: 0, paddingHorizontal: 8, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.35), borderRadius: radius.chip, backgroundColor: withAlpha(colors.white, 0.06), textAlign: "center", fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  lead: { marginTop: -6, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.boardInk },
  buttons: { gap: 10, marginTop: 8 },
  later: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  laterText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.tripLabel, textDecorationLine: "underline" },
  editor: { marginHorizontal: -gutter, gap: 10 },
  subBack: { flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: gutter, minHeight: 36 },
  subBackText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.avatarGold },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk, marginHorizontal: 0 },
  warn: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.tripGold },
  timeRow: { flexDirection: "row", gap: 14 },
  timeRail: { width: 16, alignItems: "center" },
  timeDot: { width: 14, height: 14, marginTop: 4, borderRadius: 7, backgroundColor: colors.avatarGold, borderWidth: 3, borderColor: withAlpha(colors.avatarGold, 0.35) },
  timeLine: { flex: 1, width: 2, marginTop: 2, backgroundColor: withAlpha(colors.avatarGold, 0.4) },
  timeText: { flex: 1, gap: 3 },
  timeTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  timeBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.boardInk },
  linkBox: { padding: 14 },
  link: { textAlign: "center", fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  summary: { fontFamily: fonts.regular, fontSize: 14, color: colors.tripLabel, textAlign: "center" },
  show: { padding: 14, gap: 6 },
  showLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.tripLabel, marginBottom: 2 },
  oddsRow: { flexDirection: "row", justifyContent: "space-between" },
  oddsTeam: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  oddsPct: { fontFamily: fonts.bold, fontSize: 16, color: colors.tripGold },
  oddsTeamDim: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardInk },
  oddsPctDim: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardInk },
  bar: { height: 8, borderRadius: radius.pill, backgroundColor: withAlpha(colors.cream, 0.15), overflow: "hidden" },
  barFill: { height: 8, backgroundColor: colors.tripGold },
  lbRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  lbPos: { width: 14, fontFamily: fonts.bold, fontSize: 13, color: colors.tripLabel },
  lbName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  lbScore: { fontFamily: fonts.bold, fontSize: 14, color: colors.tripInk },
  statLabel: { flex: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.tripLabel },
  sample: { alignSelf: "center", fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: withAlpha(colors.cream, 0.62) },
});
