import { savedTeamStrokes, savedTripMatchesByName } from "@/lib/platform/predictFromSaved";
import { useEffect, useMemo, useRef, useState } from "react";
import { decodeBetKey } from "@/lib/platform/predictBetLink";
import { emptyTripStats } from "~/components/trips/TripStats.tsx";
import { router, useLocalSearchParams } from "expo-router";
import { useMenuEdgeSwipe } from "~/lib/menuEdgeSwipe.ts";
import { AccessibilityInfo, Animated, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { localNow } from "@/lib/platform/golfTripItinerary";
import { GOLF_TRIP_TABS } from "@/lib/platform/golfTripNavigation";
import { tripDates } from "@/lib/platform/golfTripDraft";
import type { Place } from "@/lib/platform/venuePlaces";
import { roundStatsOn, tripHomeView } from "@/lib/platform/tripHome";
import { tripGameRecaps, tripMatchRecap } from "@/lib/platform/roundRecap";
import { resolveGolfFormat } from "@/lib/platform/formats";
import type { TripGame } from "@/lib/platform/tripGames";
import { savedTripGamesFromJson, tripGameFromSaved } from "@/lib/platform/tripGamesRows";
import { apiRaw } from "~/lib/api.ts";
import { RoundRecapFor } from "~/components/RoundRecap.tsx";
import { recapIds } from "~/lib/roundRecap.ts";
import { Card } from "~/components/Card.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { TripHome } from "~/components/trips/TripHome.tsx";
import { TripDraftRoom } from "~/components/trips/TripDraftRoom.tsx";
import { ImportedTrip } from "~/components/trips/ImportedTrip.tsx";
import { TripFlights } from "~/components/trips/TripFlights.tsx";
import { TripCompetitionInfo, TripHighlights } from "~/components/trips/TripMenuAreas.tsx";
import { TripGolfSchedule } from "~/components/trips/TripGolfSchedule.tsx";
import { SimPillSlot } from "~/components/dev/SimulatorShell.tsx";
import { TUCKED_HEIGHT } from "~/components/round/TuckSheet.tsx";
import { START_BAR_SPACE } from "~/components/trips/TripStartRound.tsx";
import { TripGolf } from "~/components/trips/TripGolf.tsx";
import { TripItinerary } from "~/components/trips/TripItinerary.tsx";
import { InvitePeople, TripTravelForm } from "~/components/trips/TripTravelForm.tsx";
import { TripSettings } from "~/components/trips/TripSettings.tsx";
import { TripVenue } from "~/components/trips/TripVenue.tsx";
import { TripSelectionRoom } from "~/components/trips/TripSelectionRoom.tsx";
import { TripScoringSheet, tripScoringNote } from "~/components/trips/TripScoringSheet.tsx";
import { StartRoundBar, TripStartRound } from "~/components/trips/TripStartRound.tsx";
import { startRoundView } from "@/lib/platform/startRoundView";
import { groupStarted } from "@/lib/platform/tripScoring";
import { onStartPrompt } from "~/lib/liveActivityNudge.ts";
import { TripChat } from "~/components/trips/TripChat.tsx";
import { RatePlaces, TripTips } from "~/components/trips/TripExtras.tsx";
import { TripFeed } from "~/components/trips/TripFeed.tsx";
import { SymbolView } from "expo-symbols";
import { NoSwipeBack } from "~/components/NoSwipeBack.tsx";
import { PlayMenu } from "~/components/play/PlayMenu.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { TripScrollContext, useTripCollapse } from "~/lib/tripScroll.ts";
import { colors, maroonMastersColors, fonts, gutter, minTap, spectralCapCenter } from "~/lib/theme.ts";
import { TripModContext } from "~/lib/tripModContext.ts";
import { tripModForCode } from "@/lib/platform/tripMods";
import { useInviteLink, useTripMomentum, useTripPage } from "~/lib/tripPage.ts";
import { useTripPlans } from "~/lib/useTripPlans.ts";

type Tab = (typeof GOLF_TRIP_TABS)[number];
// Just the 44pt buttons: the tab words then sit about 10pt under the menu / trip name / icons (owner 2026-11-26).
const HEADER_HEIGHT = 44;


/**
 * The trip page (project_specs.md Golf Trips part 2c): header (← · name · gear), the Home · Golf · Venue · Itinerary tabs and
 * the Home tab. Data from /api/app/golf-trips/<id>, the same loader the website's trip page uses.
 */
export default function TripScreen() {
  const { id, name, start, round, predict: predictBet, outcome: predictOutcome } = useLocalSearchParams<{ id: string; name?: string; start?: string; round?: string; predict?: string; outcome?: string }>();
  // A tapped Predict notification (owner 2026-12-08): Golf → Predict on that bet.
  const openBet = useMemo(() => { const key = predictBet ? decodeBetKey(predictBet) : null; return key ? { key, outcome: Number(predictOutcome) || 0 } : null; }, [predictBet, predictOutcome]);
  return <TripPage id={id} name={name} start={start} round={round} openBet={openBet} />;
}

/** The trip page itself; also shown by Building blocks → Simulators → Trip simulator on its made-up trip. */
export function TripPage({ id, name, start, round: fromIsland, openBet = null }: { id: string; name?: string; start?: string; round?: string; openBet?: { key: string; outcome: number } | null }) {
  useLightStatusBar();
  const { state, refreshing, reload } = useTripPage(id);
  const live = state.kind === "live" ? state.data : null;
  const maroonMod = tripModForCode(live?.savedTrip.trip.trip_code) === "maroon-masters";
  const momentum = useTripMomentum(live ? id : null);
  const invite = useInviteLink(live ? id : null);
  const [tab, setTab] = useState<Tab>(openBet ? "Golf" : "Home");
  useEffect(() => { if (openBet) setTab("Golf"); }, [openBet]);
  const [sheet, setSheet] = useState<"feed" | "chat" | null>(null);
  // Part 2e: the draft rooms open over the trip page.
  const [selectionRound, setSelectionRound] = useState<string | null>(null);
  const [room, setRoom] = useState<"draft" | "selection" | "mock" | null>(null);
  // Part 2f: my plans (Itinerary, Venue → Add to itinerary), Flights, and a place being added.
  const plans = useTripPlans(id, live?.planSnapshot ?? null);
  const [flightsOpen, setFlightsOpen] = useState(false);
  const [addingPlace, setAddingPlace] = useState<{ place: Place; done: () => void } | null>(null);
  /** Venue → Add to itinerary → Save & Invite / Save & Assign: the people picker for that plan. */
  const [invitingPlan, setInvitingPlan] = useState<{ itemId: string; mode: "invite" | "assign" } | null>(null);
  // "Now" is read once, when Home opens (website rule), so plans don't jump while you look at them.
  const [now] = useState(() => localNow(new Date()));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [coCaptains, setCoCaptains] = useState<{ team: number; profileId: string }[]>([]);
  useEffect(() => {
    if (!live || settingsOpen) return;
    let active = true;
    void apiRaw<{ roles?: { team: number; profileId: string }[] }>(`/api/app/golf-trips/${id}/co-captains`).then(reply => {
      if (active && reply.status === 200) setCoCaptains(reply.body?.roles ?? []);
    }).catch(() => {});
    return () => { active = false; };
  }, [id, live, settingsOpen]);
  const view = useMemo(() => live ? tripHomeView(live, now, momentum.events, coCaptains) : null, [live, now, momentum.events, coCaptains]);
  // Predict's match bets (owner 2026-12-07): the trip's saved matches by round. Keyed on the setup so the odds don't re-run on every refresh.
  const setupJson = live ? JSON.stringify([live.setupSnapshot.values, live.setupSnapshot.basis, live.savedTrip.members.map((m) => [m.profileId, m.displayName, m.role, m.invitationStatus])]) : "";
  const predictMatches = useMemo(() => live ? savedTripMatchesByName(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, live.savedTrip.members) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setupJson]);
  // Team wins by strokes (owner 2026-12-10): Predict's Team Winner / Spread go by the team stroke totals.
  const predictTeamStrokes = useMemo(() => live ? savedTeamStrokes(live.setupSnapshot.values as Record<string, unknown>, live.setupSnapshot.basis, live.savedTrip.members) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setupJson]);
  // Stats are part of every trip from the start (owner 2026-12-06): everyone listed, blank until rounds are submitted.
  // Player Stats counts as on unless the organizer turned it off (same as the website).
  const tripStats = useMemo(() => live ? emptyTripStats(live.savedTrip.members.flatMap((m) => m.profileId && m.invitationStatus === "accepted" ? [{ profileId: m.profileId, name: m.displayName }] : [])) : undefined, [live]);
  const title = view?.tripName ?? (state.kind === "imported" ? state.name : name || "Golf trip");
  // Golf Schedule's competition Edit opens Trip Settings straight on that competition (owner 2026-11-30).
  const [settingsStart, setSettingsStart] = useState<"Golf Schedule and Competition" | "Individual Competition" | "Match Selection" | undefined>(undefined);
  const settings = () => { setSettingsStart(undefined); setSettingsOpen(true); };
  // The ☰ app menu replaces the back arrow; Exit trip lives inside it (owner 2026-11-26).
  const [menuOpen, setMenuOpen] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(false);
  // Start round (spec "Start round"): the screen, opened from the bar, a notification (?start=1) or the 5-minute prompt.
  const [startOpen, setStartOpen] = useState(start === "1");
  const [scorecardNow, setScorecardNow] = useState(false);
  useEffect(() => onStartPrompt((tripId) => { if (tripId !== id) return false; setStartOpen(true); return true; }), [id]);
  const seated = live?.scoring && live.scoring.profileId === live.viewer.profileId ? live.scoring.scoring : null;
  const startView = useMemo(() => seated && view ? startRoundView({ scoring: seated, meId: live!.viewer.profileId, tripId: id, tripName: view.tripName,
    course: live!.savedTrip.rounds.find((r) => r.roundNumber === seated.roundNumber)?.courseName ?? null, match: view.match, structure: view.structure,
    setup: live!.setupSnapshot.values as Record<string, unknown>, me: view.viewerName }) : null, [seated, view, live, id]);
  const myGroup = seated?.groups.find((g) => g.players.some((p) => p.profileId === live!.viewer.profileId)) ?? null;
  const myGroupStarted = !myGroup || groupStarted(myGroup);
  // The scoring pull-up (tucked) or the Start round bar sits over the bottom of Home / Golf: the page ends just above it,
  // so every tab scrolls all the way into view (owner 2026-11-30).
  const insets = useSafeAreaInsets();
  const bottomBar = !!live?.scoring && live.scoring.profileId === live.viewer.profileId && (tab === "Home" || tab === "Golf")
    ? myGroupStarted ? TUCKED_HEIGHT + insets.bottom : startView ? START_BAR_SPACE : 0 : 0;
  // A tapped Live Activity (?round=1, spec "Live Activity S4b"): once the round has loaded, my scorecard if my group has
  // started, otherwise the Start round screen; once per tap.
  const islandHandled = useRef<string | null>(null);
  useEffect(() => {
    if (fromIsland !== "1" || !seated || islandHandled.current === seated.roundId) return;
    islandHandled.current = seated.roundId;
    if (myGroup && groupStarted(myGroup)) setScorecardNow(true);
    else if (startView) setStartOpen(true);
  }, [fromIsland, seated, myGroup, startView]);
  const [menuArea, setMenuArea] = useState<"schedule" | "competition" | "highlights" | null>(null);
  const returnToMenu = () => { setMenuArea(null); setMenuOpen(true); };
  // After-round recap: my card went in → the trip reloads (so my match has my last holes), then the recap opens with
  // my match result and, with Predict on, the chance-to-win graph. Worked out once per recap (the graph is heavy).
  const [recapRound, setRecapRound] = useState<string | null>(null);
  const [recapGames, setRecapGames] = useState<TripGame[]>([]);
  const recapExtra = useMemo(() => {
    if (!recapRound || !view?.viewerName) return undefined;
    const found = tripMatchRecap(view.match, view.viewerName, view.predict.on);
    return { match: found?.outcome ?? null, curve: found?.curve ?? null,
      games: tripGameRecaps(view.match, recapGames, view.viewerName),
      // The round's real format (the saved card always says "Stroke play"): e.g. "Alternate Shot", "Four-Ball".
      format: resolveGolfFormat(view.match.formatDef?.key ?? view.match.format).label };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recapRound, recapGames]);
  const cardSubmitted = async (tripRoundId: string) => {
    // The games are read before the recap opens, so the GAME page is there from the start (no games = no page).
    const [, games] = await Promise.all([reload(), apiRaw<{ ok?: boolean; games?: unknown }>(`/api/golf-trips/${id}/games`).catch(() => null)]);
    const list = games && games.status === 200 && games.body?.ok ? savedTripGamesFromJson(games.body.games) : null;
    setRecapGames(list ? list.map(tripGameFromSaved) : []);
    setRecapRound(recapIds.trip(id, tripRoundId));
  };
  const menuSwipe = useMenuEdgeSwipe(() => setMenuOpen(true), (Boolean(live) || state.kind === "imported") && !scoringOpen && !menuOpen && !menuArea && !sheet && !room && !settingsOpen && !flightsOpen && !addingPlace && !invitingPlan);
  // Scroll down on any tab: the top row tucks away and the tabs shrink a little under the Dynamic Island; scroll up: back.
  const collapse = useTripCollapse();
  const { expand } = collapse;
  useEffect(() => { expand(); }, [tab, expand]);
  const headerHeight = collapse.progress.interpolate({ inputRange: [0, 1], outputRange: [HEADER_HEIGHT, 0] });
  const headerOpacity = collapse.progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" });

  // Part 2g slice 3: an imported past trip shows its results, read only.
  if (state.kind === "imported") return <SafeAreaView style={styles.page} edges={["top"]} {...menuSwipe}>
    <NoSwipeBack />
    <ImportedTrip data={state.data} onMenu={() => setMenuOpen(true)} />
    <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} exit={{ label: "Exit Trip", onPress: () => { setMenuOpen(false); router.back(); } }} />
  </SafeAreaView>;

  return (
    <TripModContext.Provider value={maroonMod}><SafeAreaView style={[styles.page, maroonMod && { backgroundColor: maroonMastersColors.maroon900 }]} edges={["top"]} {...menuSwipe}>
      {live && <NoSwipeBack />}
      <View style={styles.gutter}>
        {live ? (
          <Animated.View style={[styles.header, { height: headerHeight, opacity: headerOpacity }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Menu" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.headerIcon}>
                <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
              </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">{title}</Text>
            {/* Trip simulator only: its SIM pill sits here, in the header row (nothing in the real app). */}
            <SimPillSlot />
            <View style={styles.headerSide}>
              <HeaderIcon icon="newspaper" label="Trip feed" onPress={() => setSheet("feed")} />
              <HeaderIcon icon="message" label="Trip chat" onPress={() => setSheet("chat")} />
              <HeaderIcon icon="gearshape" label="Trip settings" onPress={settings} />
            </View>
          </Animated.View>
        ) : <PageHeader title={title} back onBack={() => router.back()} tone="dark" />}
      </View>
      {live && <TabBar tab={tab} onChange={setTab} progress={collapse.progress} />}
      <PlayMenu visible={menuOpen} onClose={() => setMenuOpen(false)} tripShortcuts={view ? [
        { label: "Golf Schedule", icon: "calendar-outline", onPress: () => { setMenuOpen(false); setMenuArea("schedule"); } },
        ...(view.competitive ? [{ label: "Comp Info", icon: "trophy-outline" as const, onPress: () => { setMenuOpen(false); setMenuArea("competition"); } }] : []),
        { label: "Highlights", icon: "sparkles-outline", onPress: () => { setMenuOpen(false); setMenuArea("highlights"); } },
      ] : undefined} exit={{ label: "Exit Trip", onPress: () => { setMenuOpen(false); router.back(); } }} />
      {state.kind === "loading" && <StateSlot state={{ kind: "loading" }} height={240} tone="dark" />}
      {state.kind === "not-found" && <Problem text="Trip not found. It may have been deleted, or you're not on it." action="Back to Golf Trips" onPress={() => router.back()} />}
      {state.kind === "signed-out" && <Problem text="You're signed out. Sign in again to see this trip." action="Sign in" onPress={() => router.replace("/start/log-in")} />}
      {state.kind === "error" && <Problem text={state.message} action="Try again" onPress={() => void reload(true)} />}
      <TripScrollContext.Provider value={collapse.onScroll}>
      <View style={{ flex: 1, marginBottom: bottomBar }}>
      {view && (tab === "Home" ? (
        <ScrollView contentContainerStyle={styles.scroll} onScroll={collapse.onScroll} scrollEventThrottle={16} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void reload(true)} tintColor={colors.goldBright} />}>
          <TripHome view={view} invite={invite} strokesTripId={live ? id : null} setup={live?.setupSnapshot.values as Record<string, unknown> | undefined} playerStats={live?.setupSnapshot.values.playerStats !== false} tripStats={tripStats}
            onOpenItinerary={() => setTab("Itinerary")}
            onOpenFlights={() => setFlightsOpen(true)} onSettings={settings}
            onRoom={(which, roundKey) => { setSelectionRound(roundKey ?? null); setRoom(which); }} onOpenLive={() => setTab("Golf")} />
        </ScrollView>
      ) : tab === "Golf" ? (
        <TripGolf openBet={openBet} match={view.match} schedule={view.draft} basis={live!.setupSnapshot.basis} structure={view.structure} viewerName={view.viewerName} roundLive={view.roundLive}
          playerStats={live!.setupSnapshot.values.playerStats !== false} tripStats={tripStats} predict={view.predict} games={view.games} setup={live!.setupSnapshot.values as Record<string, unknown>} predictMatches={predictMatches} predictTeamStrokes={predictTeamStrokes}
          selectionRounds={view.drafts?.match?.rounds.map((item) => item.number)} onMatchSelection={(round) => { const selection = view.drafts?.match?.rounds.find((item) => item.number === round); if (selection) { setSelectionRound(selection.key); setRoom("selection"); } }}
          notice={live!.scoring?.profileId === live!.viewer.profileId ? tripScoringNote(live!.scoring.scoring, live!.viewer.profileId) : null} />
      ) : tab === "Venue" ? (
        <TripVenue tripId={id} destination={view.draft.destination ?? ""}
          center={Number.isFinite(Number(view.draft.destinationLatitude)) && Number.isFinite(Number(view.draft.destinationLongitude)) && view.draft.destinationLatitude && view.draft.destinationLongitude
            ? { latitude: Number(view.draft.destinationLatitude), longitude: Number(view.draft.destinationLongitude) } : null}
          onAddToItinerary={plans.available ? (place, done) => setAddingPlace({ place, done }) : undefined}
          meId={live?.viewer.profileId}
          members={(live?.savedTrip.members ?? []).flatMap((m) => m.profileId && m.invitationStatus === "accepted" ? [{ profileId: m.profileId, name: m.displayName, photoUrl: m.avatarUrl }] : [])} />
      ) : (
        <TripItinerary photoOf={(memberId) => live?.savedTrip.members.find((m) => m.id === memberId)?.avatarUrl} tripId={id} plans={plans} rounds={view.rounds} tripDays={tripDates(view.draft.startDate, view.draft.endDate)}
          activeRound={view.roundLive ? view.match.round : undefined} refreshing={refreshing} onRefresh={() => void reload(true)} />
      ))}
      </View>
      </TripScrollContext.Provider>
      {live && view && <>
        {menuArea === "schedule" && <TripGolfSchedule values={live.setupSnapshot.values} basis={live.setupSnapshot.basis} names={live.savedTrip.members.filter((member) => member.invitationStatus === "accepted").map((member) => member.displayName)} competitive={view.competitive} available={live.setupSnapshot.available} onClose={returnToMenu} />}
        {menuArea === "competition" && <TripCompetitionInfo summary={view.competition} note={view.competitionNote} onClose={returnToMenu} />}
        {menuArea === "highlights" && <TripHighlights events={momentum.events} status={momentum.status} onClose={returnToMenu} />}
        <TripFeed open={sheet === "feed"} onClose={() => setSheet(null)} />
        <TripChat open={sheet === "chat"} onClose={() => setSheet(null)} tripName={view.tripName}
          photoOf={(name) => live.savedTrip.members.find((m) => m.displayName === name)?.avatarUrl}
          members={view.roster.players.map((p) => p.name).filter((n) => n !== live.savedTrip.members.find((m) => m.profileId === live.viewer.profileId)?.displayName)} />
        <TripTips profileId={live.viewer.profileId} isOrganizer={live.viewer.isOrganizer} />
        <RatePlaces tripId={id} visits={view.rateVisits} />
        {settingsOpen && <TripSettings startPage={settingsStart} trip={live.savedTrip} draft={view.draft} invite={invite} viewer={{ profileId: live.viewer.profileId, memberId: live.savedTrip.members.find((m) => m.profileId === live.viewer.profileId)?.id ?? "", isOrganizer: live.viewer.isOrganizer }}
          setupValues={live.setupSnapshot.values as Record<string, unknown>} basis={live.setupSnapshot.basis} scoring={live.scoring?.scoring ?? null} onChanged={() => void reload(true)}
          onClose={() => { setSettingsOpen(false); void reload(true); }} onLeft={() => { setSettingsOpen(false); router.replace("/(tabs)/golf-trips"); }}
          onOpenSelection={(roundKey) => { setSettingsOpen(false); void reload(true).then(() => { setSelectionRound(roundKey); setRoom("selection"); }); }} />}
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
        {room === "draft" && <TripDraftRoom tripId={id} teamNames={live.setupSnapshot.values.teamNames} onSettings={() => { setRoom(null); settings(); }}
          when={view.drafts?.team?.kind === "board" ? view.drafts.team.countdown.when : null} target={view.drafts?.team?.kind === "board" ? view.drafts.team.countdown.target : null}
          onClose={() => { setRoom(null); void reload(true); }} />}
        {(room === "selection" || room === "mock") && <TripSelectionRoom key={room} mock={room === "mock"} tripId={id} rounds={view.drafts?.match?.rounds ?? []} initialRound={selectionRound ?? view.drafts?.match?.next?.key ?? null}
          teamNames={live.setupSnapshot.values.teamNames} teamColors={live.setupSnapshot.values.teamColors} onSettings={() => { setRoom(null); setSettingsStart("Match Selection"); setSettingsOpen(true); }} onGoToMatches={() => { setRoom(null); setTab("Golf"); void reload(true); }}
          onClose={() => { setRoom(null); void reload(true); }} />}
        {/* Player & Attest (part 2d slice 3): today's round, for a seated member only; the sheet tucks into the bottom. */}
        {/* Start round: the only way in. Until my group starts, a Start round bar sits where the scorecard goes. */}
        {live.scoring && live.scoring.profileId === live.viewer.profileId && (tab === "Home" || tab === "Golf") && (myGroupStarted
          ? <TripScoringSheet onVisibilityChange={setScoringOpen} key={`${live.scoring.scoring.roundId}:${live.viewer.profileId}:${scorecardNow}`} tripId={id} profileId={live.viewer.profileId} initial={live.scoring.scoring} initialCorrections={live.scoring.corrections} openAtStart={scorecardNow} onSubmitted={(roundId) => void cardSubmitted(roundId)} match={view?.match ?? null}
            statsOn={roundStatsOn(live.setupSnapshot.values as Record<string, unknown>, live.scoring.scoring.roundNumber)} />
          : startView && <StartRoundBar label={`Round ${startView.round} · ${startView.teeClock ? `Tee time ${startView.teeClock}` : startView.groupLabel}`} onPress={() => setStartOpen(true)} />)}
        {startOpen && startView && <TripStartRound photoOf={(profileId) => live?.savedTrip.members.find((m) => m.profileId === profileId)?.avatarUrl} view={startView} tripId={id} onClose={() => setStartOpen(false)} onRefresh={() => reload()}
          onOpenScorecard={() => { setStartOpen(false); setScorecardNow(true); }} />}
        <RoundRecapFor roundId={recapRound} extra={recapExtra} onClose={() => setRecapRound(null)} />
      </>}
    </SafeAreaView></TripModContext.Provider>
  );
}

function HeaderIcon({ icon, label, onPress }: { icon: "newspaper" | "message" | "gearshape"; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.headerIcon}><SymbolView name={icon} size={24} tintColor={colors.white} /></Pressable>;
}

/** Home · Golf · Venue · Itinerary (TestFlight look): plain words, the chosen one cream with a soft glow and a gold line
 * under it, a faint line edge to edge under all four. A tap gives a small bump (none with Reduce Motion). */
function TabBar({ tab, onChange, progress }: { tab: Tab; onChange: (tab: Tab) => void; progress: Animated.Value }) {
  // Tucked: a little shorter (44 → 36) with slightly smaller words (15 → 13).
  // Words at the top of each tab, 13pt above the gold line (10pt when tucked); 6pt of room above the row (about 16pt under
  // the menu / trip name, owner 2026-11-26; and under the island when tucked).
  const height = progress.interpolate({ inputRange: [0, 1], outputRange: [31, 26] });
  const room = 6;
  const fontSize = progress.interpolate({ inputRange: [0, 1], outputRange: [15, 13] });
  const [bump] = useState(() => new Animated.Value(1));
  const [bumped, setBumped] = useState<Tab | null>(null);
  const press = async (name: Tab) => {
    onChange(name);
    if (await AccessibilityInfo.isReduceMotionEnabled()) return;
    setBumped(name);
    bump.setValue(1);
    Animated.sequence([Animated.timing(bump, { toValue: 1.05, duration: 110, useNativeDriver: true }), Animated.timing(bump, { toValue: 1, duration: 110, useNativeDriver: true })]).start();
  };
  return (
    <Animated.View style={[styles.tabs, { marginTop: room }]} accessibilityRole="tablist" accessibilityLabel="Trip sections">
      {GOLF_TRIP_TABS.map((name) => (
        <Animated.View key={name} style={{ flex: 1, transform: [{ scale: bumped === name ? bump : 1 }] }}>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: tab === name }} onPress={() => void press(name)} hitSlop={{ top: 4, bottom: 4 }}>
            <Animated.View style={[styles.tab, { height }]}>
              <Animated.Text style={[styles.tabText, tab === name && styles.tabTextOn, { fontSize }]}>{name}</Animated.Text>
              <View style={[styles.tabLine, tab === name && styles.tabLineOn]} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      ))}
    </Animated.View>
  );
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
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  scroll: { paddingBottom: 48 },
  header: { height: HEADER_HEIGHT, flexDirection: "row", alignItems: "center", overflow: "hidden" },
  headerSide: { width: minTap * 3, flexDirection: "row", alignItems: "center" },
  headerIcon: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center", gap: 4 },
  menuLine: { width: 20, height: 2, borderRadius: 1, backgroundColor: colors.white },
  headerTitle: { flex: 1, textAlign: "left", fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, color: colors.white, ...spectralCapCenter(24) },
  // The faint line runs edge to edge; the gold line of the chosen tab sits right on top of it.
  tabs: { flexDirection: "row", paddingHorizontal: gutter, borderBottomWidth: 2, borderBottomColor: "rgba(251,248,241,0.18)" },
  tab: { alignItems: "center", justifyContent: "flex-start", marginBottom: -2 },
  tabText: { fontFamily: fonts.capsBold, fontSize: 15, lineHeight: 18, letterSpacing: 0.3, color: "rgba(255,255,255,0.55)" },
  tabTextOn: { color: colors.cream, textShadowColor: "rgba(251,248,241,0.55)", textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  tabLineOn: { backgroundColor: colors.avatarGold },
  laterHeading: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, marginBottom: 6 },
  laterBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.boardInk },
  problem: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.cream },
  problemAction: { marginTop: 10, minHeight: minTap, justifyContent: "center" },
  problemActionText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
});
