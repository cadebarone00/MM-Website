import { pressMatchesFor } from "@/lib/platform/tripPressSetup";
import { savedTeamStrokes, savedTripMatchesByName, startedRounds } from "@/lib/platform/predictFromSaved";
import { liveTripStats, tripStarted } from "@/lib/platform/liveTripStats";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { curtainEdition, curtainTitle } from "~/lib/tripCurtain.ts";
import { decodeBetKey } from "@/lib/platform/predictBetLink";
import { emptyTripStats } from "~/components/trips/TripStats.tsx";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { tapInPath } from "@/lib/platform/tapIn";
import { liveSettingsFrom } from "@/lib/platform/liveVisibility";
import { useTripCurtain, useTripCurtainPhase } from "~/components/TripCurtain.tsx";
import { isRepeatTripVisit } from "~/lib/tripCurtain.ts";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { Animated, AppState, Linking, Platform, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { mapsUrl } from "~/lib/mapsUrl.ts";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { localNow } from "@/lib/platform/golfTripItinerary";
import { gpsRound } from "@/lib/platform/tripGpsRounds";
import { tripGpsSettings } from "@/lib/platform/tripGpsScoring";
import { PinSetterReminder } from "~/components/trips/TripGps.tsx";
import { useCourse3dList } from "~/lib/useCourse3dFolder.ts";
import { GOLF_TRIP_TABS } from "@/lib/platform/golfTripNavigation";
import { tripDates } from "@/lib/platform/golfTripDraft";
import type { Place } from "@/lib/platform/venuePlaces";
import { roundStatsOn, tripHomeView } from "@/lib/platform/tripHome";
import { tripGameRecaps, tripMatchRecap } from "@/lib/platform/roundRecap";
import { resolveGolfFormat } from "@/lib/platform/formats";
import type { TripGame } from "@/lib/platform/tripGames";
import { savedTripGamesFromJson, tripGameFromSaved } from "@/lib/platform/tripGamesRows";
import { apiRaw } from "~/lib/api.ts";
import { tripDateRange } from "@/lib/platform/golfTripCreate";
import { RoundRecapFor } from "~/components/RoundRecap.tsx";
import { recapIds } from "~/lib/roundRecap.ts";
import { Card } from "~/components/Card.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { TripHome, TripTeamsArea } from "~/components/trips/TripHome.tsx";
import { TripDraftRoom } from "~/components/trips/TripDraftRoom.tsx";
import { ImportedTrip } from "~/components/trips/ImportedTrip.tsx";
import { TripFlights } from "~/components/trips/TripFlights.tsx";
import { TripCompetitionInfo, TripHighlights } from "~/components/trips/TripMenuAreas.tsx";
import { TripGolfSchedule } from "~/components/trips/TripGolfSchedule.tsx";
import { SimPillSlot } from "~/components/dev/SimulatorShell.tsx";
import { TUCKED_HEIGHT } from "~/components/round/TuckSheet.tsx";
import { TripGolf, TurnedOnRound } from "~/components/trips/TripGolf.tsx";
import { TripPlayerLive } from "~/components/trips/TripPlayerCard.tsx";
import { teamPaint } from "@/lib/platform/teamPaint";
import { roundCompParts } from "@/lib/platform/tripTeeSheet";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { roundSheetTee } from "@/lib/platform/roundBoxInfo";
import { AreaTabBar } from "~/components/trips/AreaTabBar.tsx";
import { TripItinerary } from "~/components/trips/TripItinerary.tsx";
import { InvitePeople, TripTravelForm } from "~/components/trips/TripTravelForm.tsx";
import { TripSettings } from "~/components/trips/TripSettings.tsx";
import { TripVenue } from "~/components/trips/TripVenue.tsx";
import { TripSelectionRoom } from "~/components/trips/TripSelectionRoom.tsx";
import { tripBallFormat } from "@/lib/platform/sharedBall";
import { TripScoringSheet, tripScoringNote } from "~/components/trips/TripScoringSheet.tsx";
import { TripStartRound } from "~/components/trips/TripStartRound.tsx";
import { startRoundView } from "@/lib/platform/startRoundView";
import { delayLabel, playerStarted } from "@/lib/platform/tripScoring";
import { pinnedToRound } from "~/lib/tripLive.ts";
import { LiveRoundSettings, type RoundControl } from "~/components/trips/LiveRoundSettings.tsx";
import { rundownFor } from "~/components/trips/CompetitionRundown.tsx";
import { askWithdraw, isWithdrawn, undoWithdraw, withdrawInfo } from "~/lib/tripWithdraw.ts";
import type { HoldAction } from "~/components/HoldMenu.tsx";
import { onStartPrompt } from "~/lib/liveActivityNudge.ts";
import { TripChat } from "~/components/trips/TripChat.tsx";
import { RatePlaces, TripTips } from "~/components/trips/TripExtras.tsx";
import { TripFeed } from "~/components/trips/TripFeed.tsx";
import { SymbolView } from "expo-symbols";
import { NoSwipeBack } from "~/components/NoSwipeBack.tsx";
import { PlayMenu } from "~/components/play/PlayMenu.tsx";
import { PredictCovered } from "~/components/trips/TripPredict.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { TripScrollContext, useTripCollapse } from "~/lib/tripScroll.ts";
import { colors, maroonMastersColors, fonts, gutter, minTap, spectralCapCenter, withAlpha } from "~/lib/theme.ts";
import { TripModContext, useTripColors } from "~/lib/tripModContext.ts";
import { tripModForCode } from "@/lib/platform/tripMods";
import { useInviteLink, useTripMomentum, useTripPage } from "~/lib/tripPage.ts";
import { pageMaroonMod } from "~/lib/tripPageRules.ts";
import { TripHandoffBox } from "~/components/trips/TripHandoffBox.tsx";
import { TripFinishBox } from "~/components/trips/TripFinishBox.tsx";
import { useFinishQueue } from "~/lib/finishRound.ts";
import { useTripPlans } from "~/lib/useTripPlans.ts";
import { TeamDragArea, TeamDragScrollView } from "~/components/trips/TeamDrag.tsx";
import { editTeam, lockTeams, placeOnTeam } from "~/lib/placeOnTeam.ts";
import { canPlaceOnTeam } from "@/lib/platform/teamsSaved";
import { compLocks } from "@/lib/platform/competitionLock";
import { runningBoxIds } from "@/lib/platform/matchSelectionBoxes";
import { useTripRoleMenu } from "~/lib/useTripRoleMenu.ts";
import { sideGamesOn } from "@/lib/platform/tripSideGames";
import { showToast } from "~/components/Toast.tsx";

type Tab = (typeof GOLF_TRIP_TABS)[number];
// Apple-style header (spec "Golf Trip Home, Apple look", Phase 2, 2026-12-13): one 44pt glass bar that always stays:
// ☰ (glass circle) · the trip name right beside it · feed chat gear (one glass capsule). Owner 2026-12-13: no separate
// large-title row, the name stays up next to ☰ so it's out of the way. Scrolling only shrinks the tabs a little.
const BAR_HEIGHT = 44;


/**
 * The trip page (project_specs.md Golf Trips part 2c): header (← · name · gear), the Home · Golf · Venue · Itinerary tabs and
 * the Home tab. Data from /api/app/golf-trips/<id>, the same loader the website's trip page uses.
 */
export default function TripScreen() {
  const { id, name, start, round, chat, pins, predict: predictBet, outcome: predictOutcome } = useLocalSearchParams<{ id: string; pins?: string; name?: string; start?: string; round?: string; chat?: string; predict?: string; outcome?: string }>();
  // A tapped Predict notification (owner 2026-12-08): Golf → Predict on that bet.
  const openBet = useMemo(() => { const key = predictBet ? decodeBetKey(predictBet) : null; return key ? { key, outcome: Number(predictOutcome) || 0 } : null; }, [predictBet, predictOutcome]);
  return <TripPage id={id} name={name} start={start} round={round} chat={chat} pins={pins} openBet={openBet} />;
}

/**
 * Maroon Masters curtain load-in / load-out (project_specs.md, owner 2026-12-14). Entry starts at most once per visit
 * (on mount when this trip is remembered as Maroon Masters, otherwise once it loads); reloads never replay it. Any way
 * of leaving the trip screen (Exit Trip, Back, leaving the trip, Android back) plays the exit. Returns true while the
 * entry curtains are still closing, so the page stays hidden behind them (a first visit never flashes the trip).
 */
type BeforeRemove = { preventDefault(): void; data: { action: unknown } };
function useModCurtain(id: string, state: ReturnType<typeof useTripPage>["state"], live: { savedTrip: { trip: { name: string; start_date?: string | null } } } | null, maroonMod: boolean, enabled: boolean): boolean {
  const curtain = useTripCurtain();
  const phase = useTripCurtainPhase();
  // React Navigation's "beforeRemove" (this screen leaving the stack). expo-router's untyped root hook doesn't list it.
  const navigation = useNavigation() as unknown as {
    addListener(event: "beforeRemove", listener: (e: BeforeRemove) => void): () => void; dispatch(action: unknown): void;
    getState(): { routes: { name: string; params?: object }[] } | undefined;
  };
  // A notification tap inside the trip can stack a second copy of it: that copy never plays the curtain.
  const [on] = useState(() => enabled && !isRepeatTripVisit(navigation.getState()?.routes, id));
  const started = useRef(false);
  const settled = useRef(false);
  const modRef = useRef(maroonMod);
  modRef.current = maroonMod;
  useEffect(() => {
    if (on && curtain.isModTrip(id)) { started.current = true; curtain.closeIn(); }
    // Mount only: later reloads must never start the curtain again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!on || settled.current) return;
    if (live) {
      settled.current = true;
      curtain.rememberModTrip(id, maroonMod);
      if (maroonMod) {
        if (!started.current) { started.current = true; curtain.closeIn(); }
        curtain.ready(curtainTitle(live.savedTrip.trip.name, live.savedTrip.trip.start_date), curtainEdition(live.savedTrip.trip.name, live.savedTrip.trip.start_date));
      } else if (started.current) curtain.cancel();
    } else if (state.kind === "not-found" || state.kind === "signed-out" || state.kind === "error") {
      settled.current = true;
      if (started.current) curtain.cancel();
    }
  }, [on, id, live, maroonMod, state.kind, curtain]);
  // Always listening (also while loading, e.g. Android Back), so the curtains are never left over the main screen.
  // The screen waits until the cover is painted (two frames), then leaves behind it.
  useEffect(() => {
    if (!on) return;
    return navigation.addListener("beforeRemove", (e) => {
      if (!modRef.current && !started.current) return;
      e.preventDefault();
      curtain.coverOut();
      requestAnimationFrame(() => requestAnimationFrame(() => navigation.dispatch(e.data.action)));
    });
  }, [on, navigation, curtain]);
  // Also the very render the trip arrives in, before the effect above has started the curtains.
  return on && ((phase.phase === "closing" && phase.dir === "in") || (maroonMod && !settled.current));
}

/** The trip page itself; also shown by Building blocks → Simulators → Trip simulator on its made-up trip. */
export function TripPage({ id, name, start, round: fromIsland, chat, pins, openBet = null, curtain: curtainOn = true }: { id: string; name?: string; start?: string; round?: string; /** "1" = open the pin setter card (from the notification). */ pins?: string; /** "1" = open the Trip chat on arrival (from Messages → Trip messages). */ chat?: string; openBet?: { key: string; outcome: number } | null; /** false = the Trip simulator (it plays the curtain from its own buttons). */ curtain?: boolean }) {
  useLightStatusBar();
  const { state, refreshing, reload } = useTripPage(id);
  // reload() is quiet. reload(true) is only for a real pull-down (and the error screen's Try again): it turns the
  // pull-to-refresh spinner on, which slides the page down. Coming back from Trip Settings, a room or a sheet must not
  // do that (owner 2026-12-31), so every reload the app starts itself is the quiet one.
  const live = state.kind === "live" ? state.data : null;
  // Deleted by the organizer = retired (owner 2026-12-23): read-only, no Trip Settings (supabase/trip_folders.sql).
  const retired = Boolean(live?.savedTrip.trip.retired_at);
  // Maroon colors on every Maroon Masters year, played or imported (owner 2026-12-24); the curtain only on the trip that
  // owns the Mod (owner picked A: old years open straight away).
  const maroonMod = pageMaroonMod(state);
  const curtainMod = tripModForCode(live?.savedTrip.trip.trip_code) === "maroon-masters";
  const behindCurtain = useModCurtain(id, state, live, curtainMod, curtainOn);
  const momentum = useTripMomentum(live ? id : null);
  const invite = useInviteLink(live ? id : null);
  const [tab, setTab] = useState<Tab>(openBet ? "Golf" : "Home");
  useEffect(() => { if (openBet) setTab("Golf"); }, [openBet]);
  const [sheet, setSheet] = useState<"feed" | "chat" | null>(chat === "1" ? "chat" : null);
  // Part 2e: the draft rooms open over the trip page.
  const [selectionRound, setSelectionRound] = useState<string | null>(null);
  const [room, setRoom] = useState<"draft" | "selection" | "mock" | null>(null);
  // Part 2f: my plans (Itinerary, Venue → Add to itinerary), Flights, and a place being added.
  const plans = useTripPlans(id, live?.planSnapshot ?? null);
  const [flightsOpen, setFlightsOpen] = useState(false);
  const [addingPlace, setAddingPlace] = useState<{ place: Place; done: () => void } | null>(null);
  /** Venue → Add to itinerary → Save & Invite / Save & Assign: the people picker for that plan. */
  const [invitingPlan, setInvitingPlan] = useState<{ itemId: string; mode: "invite" | "assign" } | null>(null);
  // Home keeps time (owner 2026-12-31): "now" moves on by the minute, and when the app comes back to the front, so the
  // round box moves along through the day (a round's result, then the afternoon round, then tomorrow) without closing
  // and opening the trip. It used to be read once when Home opened, which froze the box after a round.
  const [now, setNow] = useState(() => localNow(new Date()));
  useEffect(() => {
    const tick = () => setNow(localNow(new Date())); // the same minute = the same text, so nothing redraws
    const timer = setInterval(tick, 20_000);
    const front = AppState.addEventListener("change", (state) => { if (state === "active") tick(); });
    return () => { clearInterval(timer); front.remove(); };
  }, []);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [coCaptains, setCoCaptains] = useState<{ team: number; profileId: string }[]>([]);
  const [coOrganizers, setCoOrganizers] = useState<string[]>([]);
  useEffect(() => {
    if (!live || settingsOpen) return;
    let active = true;
    void apiRaw<{ memberIds?: string[] }>(`/api/app/golf-trips/${id}/co-organizers`).then(reply => {
      if (active && reply.status === 200) setCoOrganizers(reply.body?.memberIds ?? []);
    }).catch(() => {});
    void apiRaw<{ roles?: { team: number; profileId: string }[] }>(`/api/app/golf-trips/${id}/co-captains`).then(reply => {
      if (active && reply.status === 200) setCoCaptains(reply.body?.roles ?? []);
    }).catch(() => {});
    return () => { active = false; };
  }, [id, live, settingsOpen]);
  const view = useMemo(() => live ? tripHomeView(live, now, momentum.events, coCaptains, coOrganizers) : null, [live, now, momentum.events, coCaptains, coOrganizers]);
  // Balata Press round (owner 2026-12-17): today's Press matches, so the scorecard asks Bank or Press.
  const pressMatches = useMemo(() => {
    if (!live?.scoring) return [];
    try { return pressMatchesFor(live.savedTrip, live.setupSnapshot, live.scoring.scoring, live.netInputs ?? {}); } catch { return []; }
  }, [live]);
  // Press and hold a player on Home: Assign / Remove Captain, Co-captain, Co-Organizer (same rules as Trip Settings).
  const roleActionsFor = useTripRoleMenu({ trip: live?.savedTrip ?? null, values: (live?.setupSnapshot.values as Record<string, unknown> | undefined) ?? null,
    viewer: live ? { profileId: live.viewer.profileId, isOrganizer: live.viewer.isOrganizer } : null, coCaptains, onChanged: () => void reload() });
  // Each accepted member's account id by trip name, for the player sheets (TripPlayerLive).
  const members = live?.savedTrip.members;
  const draft = view?.draft;
  // Each round's Indi / Team format, by the Settings schedule's own keys (same as Comp Info and the Golf tab).
  const setupSnapshot = live?.setupSnapshot, compTypes = view?.competitionTypes;
  const formatsByRound = useMemo(() => {
    if (!setupSnapshot || !compTypes) return null;
    const values = { ...(setupSnapshot.values as Record<string, unknown>), localCompetitionType: compTypes };
    return new Map(tripSchedule(values, setupSnapshot.basis).slots.map((slot) => [slot.number, roundCompParts(values, slot.key)]));
  }, [setupSnapshot, compTypes]);
  // Each round's date / tee / yardage / rating / slope for the player's round sheet (owner 2026-12-23), same as Play's.
  const teeByRound = useMemo(() => {
    if (!setupSnapshot) return null;
    const values = setupSnapshot.values as Record<string, unknown>;
    return new Map(tripSchedule(values, setupSnapshot.basis).slots.map((slot) => [slot.number, roundSheetTee(values, slot.key, slot.date)]));
  }, [setupSnapshot]);
  // Each round's course search handle, for the round sheet's scorecard-with-yardages pop-up (owner 2026-12-24).
  const courseRefByRound = useMemo(() => {
    if (!setupSnapshot) return null;
    const values = setupSnapshot.values as Record<string, unknown>;
    const picked = values.pickedCourses as Record<string, { ref?: unknown }> | undefined;
    return new Map(tripSchedule(values, setupSnapshot.basis).slots.map((slot) => { const ref = picked?.[slot.key]?.ref; return [slot.number, typeof ref === "string" && ref ? ref : null]; }));
  }, [setupSnapshot]);
  const playerLive = useMemo(() => members ? { tripId: id, profileIdOf: (name: string) => members.find((m) => m.displayName === name && m.invitationStatus === "accepted")?.profileId ?? null,
    courseOf: (round: number) => draft?.[`round${round}Course`] || null, formatsOf: (round: number) => formatsByRound?.get(round) ?? null,
    teeOf: (round: number) => teeByRound?.get(round) ?? null, paint: teamPaint(setupSnapshot?.values as Record<string, unknown> | undefined),
    shotsOf: (name: string, round: number) => {
      const profileId = members.find((m) => m.displayName === name && m.invitationStatus === "accepted")?.profileId;
      return profileId ? { kind: "player" as const, profileId, key: `trip:${id}:${round}` } : null;
    },
    courseRefOf: (round: number) => courseRefByRound?.get(round) ?? null } : null, [id, members, draft, formatsByRound, teeByRound, setupSnapshot, courseRefByRound]);
  // Predict's match bets (owner 2026-12-07): the trip's saved matches by round. Keyed on the setup so the odds don't re-run on every refresh.
  const setupJson = live ? JSON.stringify([live.setupSnapshot.values, live.setupSnapshot.basis, live.savedTrip.members.map((m) => [m.profileId, m.displayName, m.role, m.invitationStatus]), live.savedTrip.rounds.map((r) => !!r.turnedOnAt)]) : "";
  const predictMatches = useMemo(() => live ? savedTripMatchesByName(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, live.savedTrip.members, startedRounds(live.savedTrip.rounds)) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setupJson]);
  // Team wins by strokes (owner 2026-12-10): Predict's Team Winner / Spread go by the team stroke totals.
  const predictTeamStrokes = useMemo(() => live ? savedTeamStrokes(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, live.savedTrip.members) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setupJson]);
  // Stats are part of every trip from the start (owner 2026-12-06): everyone listed, blank until rounds are submitted.
  // Player Stats counts as on unless the organizer turned it off (same as the website).
  // Real numbers from the played scorecards (owner 2026-12-16), plus each round's trip handicaps for the player sheet.
  const tripStats = useMemo(() => {
    if (!live) return undefined;
    const members = live.savedTrip.members.flatMap((m) => m.profileId && m.invitationStatus === "accepted" ? [{ profileId: m.profileId, name: m.displayName }] : []);
    const played = [...(live.played ?? []), ...(live.scoring ? [live.scoring.scoring] : [])];
    if (!played.length) return emptyTripStats(members);
    const handicaps = Object.fromEntries(Object.entries(live.netInputs ?? {}).map(([round, net]) => [Number(round), net.handicapById]));
    // A shared-ball round (Alternate Shot, Scramble, Chapman) is the side's score, never a player's own round.
    const ownBall = (round: number) => tripBallFormat(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, round) === null;
    return { ...liveTripStats(live.savedTrip.trip.id, played, members, ownBall), handicaps, started: tripStarted(played) };
  }, [live]);
  const title = view?.tripName ?? (state.kind === "imported" ? state.name : name || "Golf trip");
  // Golf Schedule's competition Edit opens Trip Settings straight on that competition (owner 2026-11-30).
  const [settingsStart, setSettingsStart] = useState<"Competition" | "Golf Schedule" | "Golf Schedule and Competition" | "Individual Competition" | "Match Selection" | "Teams" | "Trip Control" | undefined>(undefined);
  const settings = () => { setSettingsStart(undefined); setSettingsOpen(true); };
  // Trip Settings → Trip Control, optionally straight into one round's page (the ☰ Golf Schedule's link to it, owner 2026-12-31).
  const [controlRound, setControlRound] = useState<string | null>(null);
  const tripControl = (roundKey: string | null = null) => { setControlRound(roundKey); setSettingsStart("Trip Control"); setSettingsOpen(true); };
  const matchSettings = () => { setSettingsStart("Match Selection"); setSettingsOpen(true); };
  // The ☰ app menu replaces the back arrow; Exit trip lives inside it (owner 2026-11-26).
  const [menuOpen, setMenuOpen] = useState(false);
  // Imported trip → Lobby in the menu (owner 2026-12-14), only for the person who imported it (the lobby answers 200).
  const [canLobby, setCanLobby] = useState(false);
  const [canEditResults, setCanEditResults] = useState(false);
  const importedId = state.kind === "imported" ? state.data.savedTrip.trip.id : null;
  useEffect(() => {
    if (!importedId) return;
    let live = true;
    void apiRaw<{ ok?: boolean }>(`/api/golf-trips/${importedId}/lobby`).then((r) => { if (live) setCanLobby(r.status === 200 && !!r.body?.ok); });
    // Edit Results only for the person who can save it (owner 2026-12-24: the trip's own organizer).
    void apiRaw<{ ok?: boolean; canEdit?: boolean }>(`/api/golf-trips/${importedId}/imported-results`).then((r) => { if (live) setCanEditResults(r.status === 200 && r.body?.canEdit === true); });
    return () => { live = false; };
  }, [importedId]);
  const [scoringOpen, setScoringOpen] = useState(false);
  // Start round (spec "Start round"): the screen, opened from the bar, a notification (?start=1) or the 5-minute prompt.
  const [startOpen, setStartOpen] = useState(start === "1");
  // Open my scorecard once (a tapped Live Activity, Start Round's Open scorecard): the round it's for, cleared once it opens,
  // so nothing opens it again by itself (owner 2026-12-20).
  const [openFor, setOpenFor] = useState<string | null>(null);
  const onScoringVisible = useCallback((open: boolean) => { setScoringOpen(open); if (open) setOpenFor(null); }, []);
  // Home's My Day tapped on my live round: opens my scoring (each tap opens it again, without remounting the sheet).
  const [scorecardOpens, setScorecardOpens] = useState(0);
  useEffect(() => onStartPrompt((tripId) => { if (tripId !== id) return false; setStartOpen(true); return true; }), [id]);
  const seated = live?.scoring && live.scoring.profileId === live.viewer.profileId ? live.scoring.scoring : null;
  const startView = useMemo(() => seated && view ? startRoundView({ scoring: seated, meId: live!.viewer.profileId, tripId: id, tripName: view.tripName,
    course: live!.savedTrip.rounds.find((r) => r.roundNumber === seated.roundNumber)?.courseName ?? null, match: view.match, structure: view.structure,
    setup: live!.setupSnapshot.values as Record<string, unknown>, me: view.viewerName }) : null, [seated, view, live, id]);
  const myGroup = seated?.groups.find((g) => g.players.some((p) => p.profileId === live!.viewer.profileId)) ?? null;
  const myGroupStarted = !myGroup || playerStarted(myGroup, live!.viewer.profileId);
  // The organizer or a co-organizer (Round Moments Step 2): their Start also turns the round on for everyone.
  // Round Moments Step 5c: press and hold a player → Withdraw (WD) / Undo WD (organizer + co-organizers).
  /** A team change from Home: says why it didn't save, else re-reads the trip. */
  const teamSaved = (error: string | null): boolean => {
    if (error) { showToast(`Couldn't change teams. ${error}`); return false; }
    void reload();
    return true;
  };
  // Balata Live → View on Home (owner 2026-12-31): this trip's in-app Balata Live, the same watch screen everyone else
  // gets (TV + Board). A Private trip has no live site, so View keeps opening the Golf tab there.
  const liveCode = live && liveSettingsFrom(live.savedTrip.trip.live_visibility, live.savedTrip.trip.live_players_can_share, "link").visibility !== "private"
    ? tapInPath(live.savedTrip.trip.watch_code)?.split("/").pop() ?? null : null;
  // `withCaptains` false = Trip Home (owner 2026-12-31): Captain / Co-captain are set in Trip Settings → Team Selection.
  const holdActionsFor = (name: string, withCaptains = true): HoldAction[] => {
    const base = roleActionsFor(name, withCaptains);
    const trip = live?.savedTrip;
    const member = trip?.members.find((m) => m.displayName === name && m.invitationStatus === "accepted" && !!m.profileId && m.role !== "organizer");
    if (!trip || !member?.profileId || !runsRounds) return base;
    const profileId = member.profileId;
    if (isWithdrawn(trip, profileId)) return [...base, { label: "Undo WD", icon: "arrow.uturn.backward", onPress: () => void undoWithdraw(id, profileId).then((ok) => { if (ok) void reload(); }) }];
    return [...base, { label: "Withdraw (WD)", icon: "person.badge.minus", destructive: true,
      onPress: () => askWithdraw({ tripId: id, name, profileId, info: withdrawInfo(trip, live?.scoring?.scoring ?? null, profileId), onDone: (saved) => { if (saved) void reload(); },
        counting: live ? { trip, values: live.setupSnapshot.values as Record<string, unknown>, basis: live.setupSnapshot.basis } : undefined }) }];
  };
  // Today's round as the server loaded it (the organizer may not be playing it): Live Round settings + "Play suspended".
  const todayScoring = live?.scoring?.scoring ?? null;
  const runsRounds = !!live && (live.viewer.isOrganizer || coOrganizers.includes(live.savedTrip.members.find((member) => member.profileId === live.viewer.profileId)?.id ?? ""));
  // GPS Scoring (owner 2026-12-30): whether today's round is covered, and who may move a saved tee or pin or pick the setters.
  const course3d = useCourse3dList(), gpsValues = live?.setupSnapshot.values, gpsBasis = live?.setupSnapshot.basis, gpsMe = live?.viewer.profileId ?? "", gpsNumber = live?.scoring?.scoring.roundNumber ?? 0;
  const gpsToday = useMemo(() => {
    const covered = gpsValues && gpsBasis && course3d ? gpsRound(gpsValues, gpsBasis, course3d, gpsNumber) : null;
    return covered && gpsValues ? { required: covered.required, mayMove: runsRounds || tripGpsSettings(gpsValues).pinSetters.includes(gpsMe) } : null;
  }, [gpsValues, gpsBasis, course3d, gpsNumber, runsRounds, gpsMe]);
  const mayPickPins = runsRounds || Object.values((gpsValues?.draftCaptains ?? {}) as Record<string, string>).includes(gpsMe);
  // The organizer's row in Home's golf box (owner 2026-12-31): each of today's rounds that isn't finished yet, with
  // "Turn On Round n" until it is on and "End Round n" after. Both of a day's rounds can be on at once; a player still
  // has to submit their card for the first before they get into the second. (Worked out below, once the finish list is read.)
  // Finish Round (owner 2026-12-31): the rounds waiting for the organizer to make them official. Read again when a card
  // goes in on today's round, or a round is finished or reopened; otherwise at most once a minute.
  const finishStamp = runsRounds && live ? JSON.stringify([todayScoring?.roundNumber ?? null, todayScoring?.turnedOnAt ?? null,
    todayScoring?.groups.flatMap((g) => g.players.map((p) => (p.submittedAt ? 1 : 0))) ?? [], live.setupSnapshot.values.roundsFinal ?? null,
    live.setupSnapshot.values.compStarted ?? null, live.setupSnapshot.values.compEnded ?? null]) : "";
  const finishQueue = useFinishQueue(id, runsRounds && !retired, finishStamp, live);
  // On Home: every round whose cards are all in, and a round with a card still out when it isn't the one being played
  // now (that one is finished from its gear).
  const finishRounds = finishQueue.rounds.filter((r) => !r.waiting.length || r.roundNumber !== todayScoring?.roundNumber);
  // Start Trip Comp (owner 2026-12-31): on a trip with a competition no round starts before the organizer has started
  // the competition. Not read yet = allowed here (the server still refuses).
  const compAllowsRounds = !finishQueue.comp?.has || finishQueue.comp.started;
  // How the team competition stands, for End Trip Comp's warning.
  const compResult = view?.structure.team && view.match.sides.every((s) => !!s.name && !!s.score) ? view.match.sides.map((s) => `${s.name} ${s.score}`).join(", ") : null;
  const roundControls = useMemo((): RoundControl[] => {
    if (!runsRounds || !live) return [];
    const values = live.setupSnapshot.values as Record<string, unknown>, today = now.slice(0, 10);
    const keyOf = new Map(tripSchedule(values, live.setupSnapshot.basis).slots.map((slot) => [slot.number, slot.key]));
    const finished = (values.roundsFinal ?? {}) as Record<string, boolean>;
    return live.savedTrip.rounds.filter((r) => r.playDate === today).sort((a, b) => a.roundNumber - b.roundNumber).flatMap((r) => {
      if (finished[keyOf.get(r.roundNumber) ?? ""]) return []; // already finished by the organizer: nothing left to run
      const finish = finishQueue.rounds.find((q) => q.roundNumber === r.roundNumber) ?? null;
      return [{ number: r.roundNumber, on: !!finish || (todayScoring?.roundNumber === r.roundNumber && !!todayScoring.turnedOnAt), finish }];
    });
  }, [runsRounds, live, now, finishQueue.rounds, todayScoring]);
  // The live scoring pull-up sits over the bottom of Home / Golf: the page ends just above it so every tab scrolls fully into view.
  const insets = useSafeAreaInsets();
  // Owner 2026-12-20: on every tab (Home, Golf, Venue, Itinerary) once my round has started.
  // Only while the scorecard bar is really on screen (owner 2026-12-31): it goes away once my round is submitted, and
  // someone not playing never has one, so no empty strip is held at the bottom.
  const [barShowing, setBarShowing] = useState(false);
  const bottomBar = barShowing && !!live?.scoring && live.scoring.profileId === live.viewer.profileId && !!myGroup && myGroupStarted ? TUCKED_HEIGHT + insets.bottom : 0;
  // A tapped Live Activity (?round=1, spec "Live Activity S4b"): once the round has loaded, my scorecard if my group has
  // started, otherwise the Start round screen; once per tap.
  const islandHandled = useRef<string | null>(null);
  useEffect(() => {
    if (fromIsland !== "1" || !seated || islandHandled.current === seated.roundId) return;
    islandHandled.current = seated.roundId;
    if (myGroup && playerStarted(myGroup, live!.viewer.profileId)) setOpenFor(seated.roundId);
    else if (startView) setStartOpen(true);
  }, [fromIsland, seated, myGroup, startView]);
  const [menuArea, setMenuArea] = useState<"schedule" | "competition" | "highlights" | null>(null);
  const returnToMenu = () => { setMenuArea(null); setMenuOpen(true); };
  // After-round recap: my card went in → the trip reloads (so my match has my last holes), then the recap opens with
  // my match result and, with Predict on, the chance-to-win graph. Worked out once per recap (the graph is heavy).
  const [recapRound, setRecapRound] = useState<string | null>(null);
  const [recapGames, setRecapGames] = useState<TripGame[]>([]);
  // Two rounds in one day (owner 2026-12-24): after my morning card goes in, the page moves on to the afternoon round.
  // The recap is still about the round I just finished, so it reads the page with that round put back as the live one.
  const [recapTripRound, setRecapTripRound] = useState<string | null>(null);
  const recapExtra = useMemo(() => {
    if (!recapRound || !view?.viewerName) return undefined;
    const movedOn = !!live && !!recapTripRound && !!live.scoring && live.scoring.scoring.roundId !== recapTripRound;
    const match = movedOn ? tripHomeView(pinnedToRound(live!, recapTripRound!), now, momentum.events, coCaptains, coOrganizers).match : view.match;
    const found = tripMatchRecap(match, view.viewerName, view.predict.on);
    return { match: found?.outcome ?? null, curve: found?.curve ?? null,
      games: tripGameRecaps(match, recapGames, view.viewerName),
      // The round's real format (the saved card always says "Stroke play"): e.g. "Alternate Shot", "Four-Ball".
      format: resolveGolfFormat(match.formatDef?.key ?? match.format).label };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recapRound, recapGames]);
  const cardSubmitted = async (tripRoundId: string) => {
    // The games are read before the recap opens, so the GAME page is there from the start (no games = no page).
    const [, games] = await Promise.all([reload(), apiRaw<{ ok?: boolean; games?: unknown }>(`/api/golf-trips/${id}/games`).catch(() => null)]);
    const list = games && games.status === 200 && games.body?.ok ? savedTripGamesFromJson(games.body.games) : null;
    setRecapGames(list ? list.map(tripGameFromSaved) : []);
    setRecapTripRound(tripRoundId);
    setRecapRound(recapIds.trip(id, tripRoundId));
  };
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), (Boolean(live) || state.kind === "imported") && !(scoringOpen && barShowing) && !menuOpen && !menuArea && !sheet && !room && !settingsOpen && !flightsOpen && !addingPlace && !invitingPlan);
  // Scroll down on any tab: the top row tucks away and the tabs shrink a little under the Dynamic Island; scroll up: back.
  // minRange 120: tucking makes the list ~60pt taller; a page that can scroll less than that would snap back to the top and
  // bring the header straight back (it flicked in and out, owner 2026-12-24), so short pages just don't tuck.
  const collapse = useTripCollapse({ revealAtTop: true, minRange: 120, native: true });
  const [titleOpen, setTitleOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(BAR_HEIGHT);
  // The top row's own height (for tucking it away) and whether it's tucked right now (taps off while it's hidden).
  const [barHeight, setBarHeight] = useState(0);
  const tuckedOut = collapse.tucked;
  const [stillTabs] = useState(() => new Animated.Value(0));
  const { expand } = collapse;
  useEffect(() => { expand(); }, [tab, expand]);

  // Part 2g slice 3: an imported past trip shows its results, read only.
  if (state.kind === "imported") {
    // A past trip looks exactly like a built trip's Golf tab (owner 2026-12-14): the same header, then the Golf tab,
    // with no Predict or Games. The gear opens the Lobby for the person who imported it.
    const past = state.data.savedTrip.trip;
    return <TripModContext.Provider value={maroonMod}><SafeAreaView style={[styles.page, maroonMod && { backgroundColor: maroonMastersColors.page }]} edges={["top"]} {...menuSwipe}>
      <NoSwipeBack onBack={() => setMenuOpen(true)} />
      <View style={styles.gutter} onLayout={(e) => setHeaderBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
        <View style={styles.bar}>
          <GlassCircle label="Open Menu" expanded={menuOpen} onPress={() => setMenuOpen(true)}>
            <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
          </GlassCircle>
          <Pressable accessibilityRole="button" accessibilityLabel={`${title}, trip details`} accessibilityState={{ expanded: titleOpen }}
            onPress={() => setTitleOpen((open) => !open)} style={({ pressed }) => [styles.titleButton, pressed && { opacity: 0.6 }]}>
            <Text style={styles.barTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} accessibilityRole="header">{title}</Text>
          </Pressable>
          {canLobby && importedId ? <GlassCapsule>
            <HeaderIcon icon="gearshape" label="Lobby" onPress={() => router.push({ pathname: "/trips/lobby", params: { id: importedId, name: state.name } })} />
          </GlassCapsule> : <View style={{ width: 44 }} />}
        </View>
      </View>
      <ImportedTrip data={state.data} />
      {titleOpen && <TitleMenu top={headerBottom} name={title} destination={past.destination || null} dates={tripDateRange(past.start_date, past.end_date)} onClose={() => setTitleOpen(false)} />}
      <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)}
        tripShortcuts={canLobby && importedId ? [{ label: "Lobby", icon: "people-outline", card: true, onPress: () => { setMenuOpen(false); router.push({ pathname: "/trips/lobby", params: { id: importedId, name: state.name } }); } },
          // Edit Results (owner 2026-12-24): each round's format, points and Nassau, and match winners.
          ...(!canEditResults ? [] : [{ label: "Edit Results", icon: "square.and.pencil" as const, card: true, onPress: () => { setMenuOpen(false); router.push({ pathname: "/trips/edit-results", params: { id: importedId, name: state.name } }); } }])] : undefined}
        exit={{ label: "Exit Trip", onPress: () => { setMenuOpen(false); router.back(); } }} />
    </SafeAreaView></TripModContext.Provider>;
  }

  const teamsInPlay = !!live && (runningBoxIds(live.setupSnapshot.values).length > 0 || compLocks(live.setupSnapshot.values, live.setupSnapshot.basis, live.savedTrip.rounds.filter((round) => !!round.turnedOnAt).map((round) => round.roundNumber)).team);
  return (
    <TripModContext.Provider value={maroonMod}><SafeAreaView style={[styles.page, maroonMod && { backgroundColor: maroonMastersColors.page }]} edges={["top"]} {...menuSwipe}>
      {live && <NoSwipeBack onBack={() => setMenuOpen(true)} />}
      {/* Scroll down on any tab: the top row (menu, name, gear) slides up out of sight, leaving just Home through Itinerary
          (owner 2026-12-24); back at the top it slides down again. The whole page slides as one piece (a move, not a
          resize), so the list under your finger never changes size mid-scroll: no glitching. */}
      <Animated.View style={[{ flex: 1 }, live && barHeight ? { marginBottom: tuckedOut ? -(barHeight + 6) : 0,
        transform: [{ translateY: collapse.progress.interpolate({ inputRange: [0, 1], outputRange: [0, -(barHeight + 6)] }) }] } : null]}>
      <Animated.View style={live && barHeight ? { opacity: collapse.progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0] }) } : null}
        pointerEvents={tuckedOut ? "none" : "auto"}>
      <View style={styles.gutter} onLayout={(e) => { setHeaderBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height); setBarHeight(e.nativeEvent.layout.height); }}>
        {live ? (
          <>
            <View style={styles.bar}>
              <GlassCircle label="Open Menu" expanded={menuOpen} onPress={() => setMenuOpen(true)}>
                <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
              </GlassCircle>
              <Pressable accessibilityRole="button" accessibilityLabel={`${title}, trip details`} accessibilityState={{ expanded: titleOpen }}
                onPress={() => setTitleOpen((open) => !open)} style={({ pressed }) => [styles.titleButton, pressed && { opacity: 0.6 }]}>
                {/* No chevron (owner 2026-12-14): the whole name gets the room. It shrinks a little to fit, and only shows "…" if it still can't. */}
                <Text style={styles.barTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} accessibilityRole="header">{title}</Text>
              </Pressable>
              {/* Trip simulator only: its SIM pill sits here, in the header row (nothing in the real app). */}
              <SimPillSlot />
              {!retired && <GlassCapsule>
                <HeaderIcon icon="gearshape" label="Trip settings" onPress={settings} />
              </GlassCapsule>}
            </View>
            {retired && <Text style={styles.retiredNote} accessibilityRole="text">Deleted by the organizer. Saved read-only.</Text>}
          </>
        ) : <PageHeader title={title} back onBack={() => router.back()} tone="dark" />}
      </View>
      </Animated.View>
      {/* 6pt more room under the menu and trip name (owner 2026-12-24). The tabs keep one size (no shrinking mid-scroll). */}
      {live && <View style={{ marginTop: 6 }}>
        <AreaTabBar tabs={GOLF_TRIP_TABS} tab={tab} onChange={setTab} progress={stillTabs} label="Trip sections" />
      </View>}
      <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} tripShortcuts={view ? [
        { label: "Golf Schedule", icon: "calendar-outline", onPress: () => { setMenuOpen(false); setMenuArea("schedule"); } },
        ...(view.competitive ? [{ label: "Comp Info", icon: "trophy-outline" as const, onPress: () => { setMenuOpen(false); setMenuArea("competition"); } }] : []),
        { label: "Highlights", icon: "sparkles-outline", onPress: () => { setMenuOpen(false); setMenuArea("highlights"); } },
        { label: "Feed", icon: "newspaper-outline", onPress: () => { setMenuOpen(false); setSheet("feed"); } },
      ] : undefined} exit={{ label: "Exit Trip", onPress: () => { setMenuOpen(false); router.back(); } }} />
      {state.kind === "loading" && <StateSlot state={{ kind: "loading" }} height={240} tone="dark" />}
      {state.kind === "not-found" && <Problem text="Trip not found. It may have been deleted, or you're not on it." action="Back to Golf Trips" onPress={() => router.back()} />}
      {state.kind === "signed-out" && <Problem text="You're signed out. Sign in again to see this trip." action="Sign in" onPress={() => router.replace("/start/log-in")} />}
      {state.kind === "error" && <Problem text={state.message} action="Try again" onPress={() => void reload(true)} />}
      <TripScrollContext.Provider value={collapse.onScroll}>
      {/* Player sheets anywhere on the trip: their live round + reactions (owner 2026-12-13, Play's live sheet is the blueprint). */}
      <TripPlayerLive.Provider value={playerLive}>
      {/* Golf (owner 2026-12-31): the list runs to the bottom of the screen, under the tucked scorecard bar, instead of
          stopping at a plain strip above it; its last box still scrolls clear of the bar (bottomPad). */}
      <View style={{ flex: 1, marginBottom: tab === "Golf" ? 0 : bottomBar }}>
      {view && (tab === "Home" ? (
        <TeamDragArea><TeamDragScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll} onScroll={collapse.onScroll} scrollEventThrottle={16} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void reload(true)} tintColor={colors.goldBright} />}>
          <>{/* Asked to take over (Penalty Area, owner 2026-12-24). */}
          {live?.handoff && <TripHandoffBox tripId={id} fromName={live.handoff.fromName} onAnswered={() => void reload()} />}
          <TripFinishBox tripId={id} rounds={finishRounds} onFinished={() => { finishQueue.refresh(); void reload(); }} />
          <TripHome profileIdOf={(name) => live?.savedTrip.members.find((m) => m.displayName === name && m.invitationStatus === "accepted")?.profileId ?? null} view={view} invite={invite} setup={live?.setupSnapshot.values as Record<string, unknown> | undefined} basis={live?.setupSnapshot.basis} playerStats={live?.setupSnapshot.values.playerStats !== false} tripStats={tripStats}
            onOpenItinerary={() => setTab("Itinerary")}
            onOpenFlights={() => setFlightsOpen(true)} onSettings={settings} onMatchSettings={matchSettings}
            onRoom={(which, roundKey) => { setSelectionRound(roundKey ?? null); setRoom(which); }} onOpenLive={() => setTab("Golf")} roleActionsFor={(name) => holdActionsFor(name, false)}
            onEditTeams={live ? () => { setSettingsStart("Teams"); setSettingsOpen(true); } : undefined}
            onViewLive={liveCode ? () => router.push({ pathname: "/live/[code]", params: { code: liveCode, name: live!.savedTrip.trip.name } }) : undefined}
            startRound={startView?.round ?? null} startRoundReady={!!startView?.ready && (startView.turnedOn || (runsRounds && compAllowsRounds)) && !myGroupStarted} onStartRound={startView ? () => setStartOpen(true) : undefined}
            suspended={todayScoring?.delay ? delayLabel(todayScoring.delay) : null}
            // The organizer's row (owner 2026-12-31): Start Trip Comp before Round 1, each round's Turn On / End on its
            // day with the settings wheel, then End Trip Comp. With no round today there is no wheel (nothing to delay).
            liveSettings={runsRounds
              ? <LiveRoundSettings button today={roundControls} comp={finishQueue.comp} compResult={compResult}
                // The wheel opens the full controls: Trip Settings → Trip Control (owner 2026-12-31).
                onOpenControls={() => tripControl()}
                tripId={id} round={todayScoring?.roundNumber ?? 0} delay={todayScoring?.delay ?? null} onChanged={() => { finishQueue.refresh(); void reload(); }}
                finish={todayScoring ? finishQueue.rounds.find((r) => r.roundNumber === todayScoring.roundNumber) ?? null : null}
                slotKey={todayScoring ? tripSchedule(live!.setupSnapshot.values as Record<string, unknown>, live!.setupSnapshot.basis).slots.find((slot) => slot.number === todayScoring.roundNumber)?.key ?? null : null}
                onOpenSchedule={() => setMenuArea("schedule")} started={!!todayScoring && todayScoring.turnedOnAt !== null} /> : null}
            // Open Scorecard only while there is a scorecard to open (owner 2026-12-31): once my round is submitted it's gone.
            scoringRound={barShowing && seated && myGroup && playerStarted(myGroup, live!.viewer.profileId) ? seated.roundNumber : null} onOpenScoring={barShowing && seated && myGroup && playerStarted(myGroup, live!.viewer.profileId) ? () => setScorecardOpens((n) => n + 1) : undefined} /></>
        </TeamDragScrollView></TeamDragArea>
      ) : tab === "Golf" ? (
        <PredictCovered.Provider value={menuOpen}><TurnedOnRound.Provider value={seated?.turnedOnAt ? seated.roundNumber : null}><TripGolf bottomPad={bottomBar} tripName={view.tripName} openBet={openBet} match={view.match} schedule={view.draft} basis={live!.setupSnapshot.basis} structure={view.structure} viewerName={view.viewerName} roundLive={view.roundLive}
          playerStats={live!.setupSnapshot.values.playerStats !== false} tripStats={tripStats} predict={view.predict} games={view.games} setup={live!.setupSnapshot.values as Record<string, unknown>} manager={runsRounds} predictMatches={predictMatches} predictTeamStrokes={predictTeamStrokes}
          onCompSettings={runsRounds ? () => { setSettingsStart("Competition"); setSettingsOpen(true); } : undefined}
          teams={view.roster.slots} selectionRounds={view.drafts?.match?.rounds.map((item) => item.number)} onMatchSelection={(round, mock = false) => { const selection = view.drafts?.match?.rounds.find((item) => item.number === round); if (selection) { setSelectionRound(selection.key); setRoom(mock ? "mock" : "selection"); } }}
          notice={live!.scoring?.profileId === live!.viewer.profileId ? tripScoringNote(live!.scoring.scoring, live!.viewer.profileId) : null} /></TurnedOnRound.Provider></PredictCovered.Provider>
      ) : tab === "Venue" ? (
        <TripVenue tripId={id} destination={view.draft.destination ?? ""}
          center={Number.isFinite(Number(view.draft.destinationLatitude)) && Number.isFinite(Number(view.draft.destinationLongitude)) && view.draft.destinationLatitude && view.draft.destinationLongitude
            ? { latitude: Number(view.draft.destinationLatitude), longitude: Number(view.draft.destinationLongitude) } : null}
          onAddToItinerary={plans.available ? (place, done) => setAddingPlace({ place, done }) : undefined}
          meId={live?.viewer.profileId}
          members={(live?.savedTrip.members ?? []).flatMap((m) => m.profileId && m.invitationStatus === "accepted" ? [{ profileId: m.profileId, name: m.displayName, photoUrl: m.avatarUrl }] : [])} />
      ) : (
        <TripItinerary destination={view.draft.destination ?? ""} photoOf={(memberId) => live?.savedTrip.members.find((m) => m.id === memberId)?.avatarUrl} tripId={id} plans={plans} rounds={view.rounds} tripDays={tripDates(view.draft.startDate, view.draft.endDate)}
          activeRound={view.roundLive ? view.match.round : undefined} refreshing={refreshing} onRefresh={() => void reload(true)} />
      ))}
      </View>
      </TripPlayerLive.Provider>
      </TripScrollContext.Provider>
      </Animated.View>
      {/* The title menu (owner 2026-12-13): the whole trip name + where and when, floating over the page (nothing moves). */}
      {titleOpen && <TitleMenu top={headerBottom} name={title} destination={view?.destination ?? null} dates={view?.dateRange ?? ""} onClose={() => setTitleOpen(false)} />}
      {live && view && <>
        {menuArea === "schedule" && <TripGolfSchedule values={live.setupSnapshot.values} basis={live.setupSnapshot.basis} names={live.savedTrip.members.filter((member) => member.invitationStatus === "accepted").map((member) => member.displayName)} competitive={view.competitive} available={live.setupSnapshot.available} onClose={returnToMenu}
          trip={live.savedTrip} scoring={live.scoring?.scoring ?? null}
          onChanged={runsRounds ? () => void reload() : undefined}
          onCompSettings={runsRounds ? () => { setSettingsStart("Competition"); setSettingsOpen(true); } : undefined}
          // Golf Schedule sets a round's course up; its tee times, comp, matches and scorecards are run in Trip Control.
          onTripControl={runsRounds ? (roundKey) => { setMenuArea(null); tripControl(roundKey); } : undefined} />}
        {menuArea === "competition" && <TripCompetitionInfo summary={view.competition} note={view.competitionNote} onClose={returnToMenu} />}
        {menuArea === "highlights" && <TripHighlights events={momentum.events} status={momentum.status} onClose={returnToMenu} />}
        <TripFeed open={sheet === "feed"} onClose={() => setSheet(null)} />
        <TripChat open={sheet === "chat"} onClose={() => setSheet(null)} tripName={view.tripName}
          photoOf={(name) => live.savedTrip.members.find((m) => m.displayName === name)?.avatarUrl}
          members={view.roster.players.map((p) => p.name).filter((n) => n !== live.savedTrip.members.find((m) => m.profileId === live.viewer.profileId)?.displayName)} />
        <TripTips profileId={live.viewer.profileId} isOrganizer={live.viewer.isOrganizer} />
        <RatePlaces tripId={id} visits={view.rateVisits} />
        {settingsOpen && <TripSettings canEditSchedule={runsRounds} runsTrip={runsRounds} startPage={settingsStart} controlRound={settingsStart === "Trip Control" ? controlRound : null} trip={live.savedTrip} draft={view.draft} invite={invite} viewer={{ profileId: live.viewer.profileId, memberId: live.savedTrip.members.find((m) => m.profileId === live.viewer.profileId)?.id ?? "", isOrganizer: live.viewer.isOrganizer, isOwner: live.viewer.isOwner === true }}
          setupValues={live.setupSnapshot.values as Record<string, unknown>} basis={live.setupSnapshot.basis} scoring={live.scoring?.scoring ?? null} onChanged={() => void reload()}
          onClose={() => { setSettingsOpen(false); void reload(); }} onLeft={() => { setSettingsOpen(false); router.replace("/(tabs)/golf-trips"); }}
          onOpenSelection={(roundKey) => { setSettingsOpen(false); void reload().then(() => { setSelectionRound(roundKey); setRoom("selection"); }); }}
          teamsArea={<TripTeamsArea view={view} setup={live.setupSnapshot.values as Record<string, unknown>} playerStats={live.setupSnapshot.values.playerStats !== false} tripStats={tripStats}
            profileIdOf={(name) => live.savedTrip.members.find((m) => m.displayName === name && m.invitationStatus === "accepted")?.profileId ?? null} roleActionsFor={holdActionsFor}
            onPlace={!teamsInPlay && canPlaceOnTeam(live.setupSnapshot.values as Record<string, unknown>) ? async (name, team) => teamSaved(await placeOnTeam(live.savedTrip, name, team, coCaptains)) : undefined}
            onEditTeam={!teamsInPlay ? async (team, edit) => teamSaved(await editTeam(live.savedTrip.trip.id, team, edit)) : undefined}
            onLockTeams={!teamsInPlay ? async (lock) => teamSaved(await lockTeams(live.savedTrip, lock)) : undefined} />} />}
        {flightsOpen && <TripFlights tripId={id} onClose={() => setFlightsOpen(false)} />}
        {addingPlace && <TripTravelForm kind="other" initial={{ name: addingPlace.place.name, place: addingPlace.place.address, placeId: addingPlace.place.id, placeCategory: addingPlace.place.category }} canAssign={plans.isOrganizer} onClose={() => setAddingPlace(null)}
          onSave={(details, startsAt, endsAt, share) => {
            const planId = `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
            plans.change({ type: "add", item: { id: planId, kind: "other", details: { ...details, placeId: addingPlace.place.id }, startsAt, endsAt, joinPolicy: "none" } });
            addingPlace.done(); setAddingPlace(null);
            if (share !== "none") setInvitingPlan({ itemId: planId, mode: share });
          }} />}
        {invitingPlan && <InvitePeople photoOf={(memberId) => live.savedTrip.members.find((m) => m.id === memberId)?.avatarUrl} travel={plans.travel} itemId={invitingPlan.itemId} mode={invitingPlan.mode} onClose={() => setInvitingPlan(null)}
          onSend={(memberIds) => { void plans.sharePlan(invitingPlan.itemId, memberIds, invitingPlan.mode).then(() => setInvitingPlan(null)); }} />}
        {room === "draft" && <TripDraftRoom tripId={id} teamNames={live.setupSnapshot.values.teamNames}
          when={view.drafts?.team?.kind === "board" ? view.drafts.team.countdown.when : null} target={view.drafts?.team?.kind === "board" ? view.drafts.team.countdown.target : null}
          onClose={() => { setRoom(null); void reload(); }} />}
        {(room === "selection" || room === "mock") && <TripSelectionRoom key={room} mock={room === "mock"} tripId={id} rounds={view.drafts?.match?.rounds ?? []} initialRound={selectionRound ?? view.drafts?.match?.next?.key ?? null}
          teamNames={live.setupSnapshot.values.teamNames} teamColors={live.setupSnapshot.values.teamColors} onSettings={() => { setRoom(null); setSettingsStart("Match Selection"); setSettingsOpen(true); }} onGoToMatches={() => { setRoom(null); setTab("Golf"); void reload(); }}
          onClose={() => { setRoom(null); void reload(); }} />}
        {/* Player & Attest (part 2d slice 3): today's round, for a seated member only; the sheet tucks into the bottom of every tab. */}
        {/* Until the group starts, Start Round is available in Trip Home's MOM box. */}
        {live.scoring && live.scoring.profileId === live.viewer.profileId && (myGroupStarted
          ? <TripScoringSheet onBarChange={setBarShowing} onVisibilityChange={onScoringVisible} key={`${live.scoring.scoring.roundId}:${live.viewer.profileId}`} tripId={id} profileId={live.viewer.profileId} initial={live.scoring.scoring} initialCorrections={live.scoring.corrections} openAtStart={openFor === live.scoring.scoring.roundId} openSignal={scorecardOpens} onSubmitted={(roundId) => void cardSubmitted(roundId)} match={view?.match ?? null} sideGames={sideGamesOn(live.setupSnapshot.values as Record<string, unknown>, tripSchedule(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis).slots.find((slot) => slot.number === live.scoring!.scoring.roundNumber)?.key ?? null)}
            statsOn={roundStatsOn(live.setupSnapshot.values as Record<string, unknown>, live.scoring.scoring.roundNumber)} press={pressMatches}
            ballRound={tripBallFormat(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, live.scoring.scoring.roundNumber) !== null}
            gps={gpsToday}
            withdrawn={(live.savedTrip?.withdrawals ?? []).map((w) => w.profileId)} />
          : null)}
        {live && <PinSetterReminder trip={live.savedTrip} open={pins === "1"} watch={mayPickPins && live.setupSnapshot.values.gpsScoring === true && !tripGpsSettings(live.setupSnapshot.values).pinSetters.length} onSaved={() => void reload(true)} />}
        {startOpen && startView && <TripStartRound photoOf={(profileId) => live?.savedTrip.members.find((m) => m.profileId === profileId)?.avatarUrl} view={startView} tripId={id} onClose={() => setStartOpen(false)}
          runsRounds={runsRounds}
          rundown={runsRounds && live ? rundownFor(live.savedTrip, live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, startView.round) : null} onRefresh={() => reload()}
          onOpenScorecard={() => { setStartOpen(false); setOpenFor(seated?.roundId ?? null); }} />}
        <RoundRecapFor roundId={recapRound} extra={recapExtra} onClose={() => setRecapRound(null)} />
      </>}
      {/* First visit: the trip stays under a plain green page until the entry curtains have shut over it. */}
      {behindCurtain && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.darkBackground }]} />}
    </SafeAreaView></TripModContext.Provider>
  );
}

function HeaderIcon({ icon, label, onPress }: { icon: "newspaper" | "message" | "gearshape"; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.capsuleIcon, pressed && { opacity: 0.6 }]}>
    <SymbolView name={icon} size={20} tintColor={colors.white} />
  </Pressable>;
}

/** Apple's round glass bar button (iOS 26); a soft see-through circle on older phones. */
function GlassCircle({ label, expanded, onPress, children }: { label: string; expanded?: boolean; onPress: () => void; children: React.ReactNode }) {
  const glass = useGlass();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} onPress={onPress} style={styles.headerIcon}>
    {({ pressed }) => <View style={[styles.glassCircle, !glass && styles.glassFallback, pressed && { opacity: 0.7 }]}>
      <GlassBacking radius={20} />
      {children}
    </View>}
  </Pressable>;
}

/** The trip's destination in Apple Maps (Google Maps on Android). */
function openInMaps(place: string) {
  Linking.openURL(mapsUrl(place, Platform.OS)).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`).catch(() => {}));
}

/** Drops down under the bar: the full trip name, where and when. Tap it or anywhere outside to close. */
function TitleMenu({ top, name, destination, dates, onClose }: { top: number; name: string; destination: string | null; dates: string; onClose: () => void }) {
  const glass = useGlass();
  // Maroon Masters: the same panel in its own colors (owner 2026-12-13).
  const trip = useTripColors();
  return <>
    {/* Catches a tap anywhere on the page so it closes like Apple's menus. */}
    <Pressable accessibilityRole="button" accessibilityLabel="Close trip details" onPress={onClose} style={styles.titleScrim} />
    <Pressable accessibilityRole="button" accessibilityLabel="Close trip details" onPress={onClose}
      style={[styles.titleMenu, { top: top + 6 }, glass ? styles.titleMenuGlass : [styles.titleMenuSolid, { backgroundColor: trip.page }]]}>
      <GlassBacking radius={20} />
      <Text style={styles.titleMenuName}>{name}</Text>
      {/* Tap the place: Apple Maps (Phase 1 moved here from Home, owner 2026-12-13). */}
      {!!destination && <Pressable accessibilityRole="link" accessibilityLabel={`${destination}, open in Maps`} onPress={() => { onClose(); openInMaps(destination); }}
        style={({ pressed }) => [styles.titleMenuRow, pressed && { opacity: 0.6 }]}>
        <SymbolView name="mappin.and.ellipse" size={14} tintColor={trip.goldBright} /><Text style={[styles.titleMenuText, styles.titleMenuLink]}>{destination}</Text>
        <SymbolView name="arrow.up.right" size={12} weight="semibold" tintColor={withAlpha(colors.cream, 0.6)} />
      </Pressable>}
      {!!dates && <View style={styles.titleMenuRow}><SymbolView name="calendar" size={14} tintColor={trip.goldBright} /><Text style={styles.titleMenuText}>{dates}</Text></View>}
    </Pressable>
  </>;
}

/** Several bar buttons sharing one glass capsule, the way iOS 26 groups them. */
function GlassCapsule({ children }: { children: React.ReactNode }) {
  const glass = useGlass();
  return <View style={[styles.capsule, !glass && styles.glassFallback]}>
    <GlassBacking radius={20} />
    {children}
  </View>;
}

function Problem({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <View style={[styles.gutter, { marginTop: 24 }]}>
      <Card tone="dark">
        <Text style={styles.problem}>{text}</Text>
        <Pressable accessibilityRole="button" onPress={onPress} style={styles.problemAction}><Text style={styles.problemActionText}>{action}</Text></Pressable>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  scroll: { paddingBottom: 48 },
  bar: { height: BAR_HEIGHT, flexDirection: "row", alignItems: "center" },
  titleButton: { flex: 1, minWidth: 0, minHeight: minTap, marginLeft: 4, marginRight: 8, flexDirection: "row", alignItems: "center", gap: 6 },
  titleScrim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 20 },
  titleMenu: { position: "absolute", zIndex: 21, left: gutter, right: gutter, borderRadius: 20, overflow: "hidden", padding: 16, gap: 8 },
  titleMenuGlass: { borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.22) },
  titleMenuSolid: { backgroundColor: colors.page, borderWidth: 1, borderColor: withAlpha(colors.cream, 0.18) },
  titleMenuName: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 27, color: colors.white },
  titleMenuRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleMenuLink: { textDecorationLine: "underline" },
  titleMenuText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  retiredNote: { marginTop: 6, fontFamily: fonts.regular, fontSize: 13, color: withAlpha(colors.cream, 0.7), textAlign: "center" },
  barTitle: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.4, color: colors.white, ...spectralCapCenter(22) },
  headerIcon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  glassCircle: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 4 },
  capsule: { height: 40, borderRadius: 20, overflow: "hidden", flexDirection: "row", alignItems: "center", paddingHorizontal: 4 },
  capsuleIcon: { width: 38, height: 40, alignItems: "center", justifyContent: "center" },
  // Phones without Liquid Glass: the same see-through circle as the Back button.
  glassFallback: { backgroundColor: withAlpha(colors.cream, 0.12), borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.cream, 0.2) },
  menuLine: { width: 17, height: 2, borderRadius: 1, backgroundColor: colors.white },
  laterHeading: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, marginBottom: 6 },
  laterBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.boardInk },
  problem: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.cream },
  problemAction: { marginTop: 10, minHeight: minTap, justifyContent: "center" },
  problemActionText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
});
