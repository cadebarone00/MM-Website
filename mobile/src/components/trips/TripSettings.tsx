import { GpsSettings, useGpsRounds } from "./TripGps.tsx";
import { gpsSwitchValues } from "@/lib/platform/tripGpsRounds";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useEffect, useRef, useState } from "react";
import { MatchGroupsSheet, type GroupRound } from "./MatchGroupsSheet.tsx";
import { matchDraftRounds } from "@/lib/platform/matchDraft";
import { selectionSourceRounds } from "@/lib/platform/matchSelectionSetup";
import { TeamDragArea, TeamDragScrollView } from "./TeamDrag.tsx";
import { PREDICT_DISCLAIMER } from "@/lib/platform/predictBets";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { router } from "expo-router";
import { archiveBoxes, canSetEditionName } from "@/lib/platform/tripFolders";
import { TripRecords } from "./TripRecords.tsx";
import { Text } from "~/components/Text.tsx";
import * as Clipboard from "expo-clipboard";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { shareLink, SHARE_ICON } from "~/lib/shareLink.ts";
import { SearchBar } from "~/components/Search.tsx";
import { useTripFollowers } from "~/lib/useTripFollowers.ts";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import * as SecureStore from "expo-secure-store";
import type { GolfTripSummary, SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { penaltyState } from "@/lib/platform/tripHandoff";
import type { GolfTripDraft } from "@/lib/platform/golfTripDraft";
import { golfTripJoinPath } from "@/lib/platform/golfTripJoinLinks";
import { acceptedMembers, memberState, type MemberState } from "@/lib/platform/golfTripMembers";
import { draftBoardFor, type TeamDraftResponse } from "@/lib/platform/teamDraftPicks";
import { teamsAreSaved } from "@/lib/platform/teamsSaved";
import { captainPatch, tripRoleOptions } from "~/lib/tripRoleOptions.ts";
import { teamDraftTeamCount } from "@/lib/platform/teamDraft";
import { canShareLiveLink, LIVE_VISIBILITIES, LIVE_VISIBILITY_COPY, liveSettingsFrom } from "@/lib/platform/liveVisibility";
import { BET_CATEGORIES, betAllowed, BETS } from "@/lib/platform/predictBets";
import { tapInPath } from "@/lib/platform/tapIn";
import { tripCorrectionListFromJson, type TripCorrectionList } from "@/lib/platform/tripCorrections";
import { predictSettingsFrom } from "@/lib/platform/tripHome";
import { GENERAL_CARDS } from "@/lib/platform/tripSettingsSections";
import { competitionIsOn, defaultCompetitionPatch, setCompetitionTypeEnabled, enableCompetitionType } from "@/lib/platform/competitionToggle";
import { dayDate } from "~/lib/setupHelpers.ts";
import { tripTeeSheet } from "@/lib/platform/tripTeeSheet";
import { FormatSlider } from "./FormatSlider.tsx";
import { GlassSegments } from "./GlassSegments.tsx";
import { travelFromFlightPlan } from "@/lib/platform/golfTripDetails";
import { TripScorecards } from "./TripScorecards.tsx";
import { InviteFriends } from "~/components/InviteFriendsSheet.tsx";
import { clearSeen, TIPS_SEEN_KEY } from "@/lib/platform/tripTour";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { Competition, ScheduleCompetition, TripDetailsEditor, PlayerAmountSetting, Games, PairsMatchups, Skins, TeamsEditor } from "./TripSetupEditors.tsx";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { askWithdraw, competitionBegun, withdrawInfo } from "~/lib/tripWithdraw.ts";
import { TripAttesterSettings } from "./TripAttesterSettings.tsx";
import { TripAreaHeader } from "./TripAreaHeader.tsx";
import { GlassBacking, glassGoldTint } from "~/components/Glass.tsx";
import { GoldBox } from "./GoldBox.tsx";
import { apiRaw, shareUrl } from "~/lib/api.ts";
import { useTripSetup } from "~/lib/useTripSetup.ts";
import { TripTimeZone } from "./TripTimeZone.tsx";
import type { useInviteLink } from "~/lib/tripPage.ts";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { SaveButton } from "~/components/SaveButton.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, spectralCapCenter, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { TripSettingsDetailContext } from "~/lib/tripSettingsDetail.ts";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import * as Haptics from "expo-haptics";
import { showToast } from "~/components/Toast.tsx";

type Member = SavedGolfTrip["members"][number];
// "Trip Control" (owner 2026-12-31; it was "Scorecards"): the full controls for the trip competition and its rounds.
const APP_SECTIONS = ["General", "Competition", "Trip Control"] as const;
// Competition tab (owner 2026-11-30): Overview = Individual Comp + Team Comp boxes side by side; Specific = these rows.
const EDITORS = ["Games", "Individual Competition", "Golf Schedule and Competition", "Teams", "Skins", "Match Selection"] as const;
// Balata Live is its own General row in the app, organizer only, right under Players (owner 2026-12-06). The website keeps its shared list.
// Golf Schedule sits between them (owner 2026-12-31), organizers and co-organizers only: the one place the schedule is changed.
const APP_GENERAL_CARDS = GENERAL_CARDS.flatMap((name) => name === "Players" ? [name, "Golf Schedule", "Balata Live"] : [name]);
type Page = "Golf Schedule" | "Team Settings" | "Indi Settings" | "home" | "Players" | "Balata Live" | "Notifications" | "Scorecard View" | "Player Scoring" | "Predict" | "GPS Scoring" | "Penalty Area" | "Archive" | (typeof EDITORS)[number] | { later: string };
const BADGE: Record<MemberState, string> = { organizer: "Organizer", accepted: "Member", pending: "Invited", declined: "Declined" };
const SCORING_FIELDS = ["Opponent's score", "Putts", "Fairway", "Greens in regulation"];
const tipsStore = { getItem: (k: string) => { try { return SecureStore.getItem(k); } catch { return null; } }, setItem: (k: string, v: string) => { try { SecureStore.setItem(k, v); } catch { /* this visit only */ } } };
const setOf = (value: unknown): string[] => Array.isArray(value) ? value.filter((x): x is string => typeof x === "string")
  : value && typeof value === "object" && Array.isArray((value as { $set?: unknown }).$set) ? (value as { $set: unknown[] }).$set.filter((x): x is string => typeof x === "string") : [];

/**
 * Trip Settings in the app (project_specs.md Golf Trips part 2g, slice 1): trip identity, organizer section tabs and grouped rows.
 * Built here: main-page trip details and sharing, Players (invite friends, members, cancel / remove, leave), Balata Live (organizer only)
 * (shown), Notifications and Scorecard View (what the app does), Trip Tutorials, Player Scoring (stats + fields + the
 * trip's corrections), Predict, Delete Trip. (Golf Schedule lives in the trip's ☰ menu, owner 2026-11-30.) Games, competitions, Skins, Match Selection and History come in
 * slices 2-3. Organizer-only changes; players see read only.
 */
export function TripSettings({ trip, draft, invite, viewer, setupValues, basis, scoring, onClose, onChanged, onLeft, startPage, onOpenSelection, runsTrip = false, teamsArea, canEditSchedule = false, controlRound = null }: {
  /** With startPage "Trip Control": open this round's page there straight away (Golf Schedule's link, owner 2026-12-31). */ controlRound?: string | null;
  /** Organizer or co-organizer: General shows Golf Schedule, and its page can be changed (owner 2026-12-31). */ canEditSchedule?: boolean;
  /** Team Selection (owner 2026-12-31): Trip Home's Teams area, built by the trip page from the same data Home shows. */
  teamsArea?: React.ReactNode;
  trip: SavedGolfTrip; draft: GolfTripDraft; viewer: { profileId: string; memberId: string; isOrganizer: boolean; isOwner?: boolean }; setupValues: Record<string, unknown>; basis: SetupBasis;
  /** Today's round's scoring groups (Start round: who has started, the organizer's Start group). */
  scoring?: TripRoundScoring | null;
  onClose: () => void; onChanged: () => void; onLeft: () => void;
  /** Open straight on one page (Golf Schedule's competition Edit → "Team Competition" / "Individual Competition"). */
  /** "Competition" = the home page on its Competition tab (a round's Competition Settings button, owner 2026-12-31). */
  startPage?: "Competition" | "Golf Schedule" | "Golf Schedule and Competition" | "Individual Competition" | "Match Selection" | "Teams" | /** The Trip Control tab (Home's settings wheel opens it). */ "Trip Control";
  /** Match Selection boxes: save, close Settings and open this round's Selection Room (a Manual box's "Make selections"). */
  onOpenSelection?: (roundKey: string) => void;
  invite: ReturnType<typeof useInviteLink>;
  /** Organizer or co-organizer (owner 2026-12-17): a co-organizer can change Match Selection too. */ runsTrip?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [page, setPage] = useState<Page>(startPage && startPage !== "Competition" && startPage !== "Trip Control" ? startPage : "home");
  // Settings → Competition → Match Selection (owner 2027-01-02): the Group Rounds slide-up, which rounds are picked
  // together in one selection (press, hold and slide a round). Each round's own match selection is on its Matches tab in
  // Trip Control. Pairs trips keep their matchups page.
  const [groupingRounds, setGroupingRounds] = useState<GroupRound[] | null>(null);
  const openGroupRounds = () => {
    const accepted = trip.members.filter((m) => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted")).length;
    let list: GroupRound[] = [];
    try {
      list = matchDraftRounds(setup.values, selectionSourceRounds(trip), accepted).map((r) => ({ key: r.key, number: r.number, course: r.course, date: r.date, box: r.box ?? null,
        locked: !!(r.locked || (r as { live?: boolean }).live), format: r.format }));
    } catch { list = []; }
    setGroupingRounds(list);
  };
  const organizer = viewer.isOrganizer;
  // Co-organizers have the same Trip Settings controls as the organizer (owner 2026-12-31 Competition, 2027-01-01
  // everything): only deleting or handing off the trip, adding / removing the co-organizer, and the edition name
  // (a trip-folder setting, set_trip_edition_name) stay the organizer's.
  const runs = organizer || canEditSchedule;
  // Owner 2026-11-30: nothing in Settings saves until the organizer taps Save (top right). Leaving with unsaved changes asks first.
  const setup = useTripSetup(trip.trip.id, setupValues, { manualSave: runs });
  const savedDetails = { name: trip.trip.name, destination: trip.trip.destination ?? "" };
  const [details, setDetails] = useState(savedDetails);
  const [detailsBase, setDetailsBase] = useState(savedDetails);
  const [editingDetails, setEditingDetails] = useState(false);
  const [inviteBase, setInviteBase] = useState<boolean | null>(null);
  const [invitePermission, setInvitePermission] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void apiRaw<{ on?: boolean }>(`/api/app/invites/setting?kind=trip&id=${encodeURIComponent(trip.trip.id)}`).then(r => {
      if (active && r.status === 200 && typeof r.body?.on === "boolean") { setInviteBase(r.body.on); setInvitePermission(r.body.on); }
    });
    return () => { active = false; };
  }, [trip.trip.id]);
  // This year's edition name (trip folders, owner 2026-12-23): shown under the trip name, edited in Edit trip, saved by Save.
  // Only the trip's own organizer can change it (set_trip_edition_name). null = not loaded (older server or offline): no line, no field.
  const [editionBase, setEditionBase] = useState<{ value: string; editable: boolean } | null>(null);
  const [edition, setEdition] = useState("");
  useEffect(() => {
    let active = true;
    void apiRaw<FolderReply>(`/api/golf-trips/${trip.trip.id}/folder`).then(r => {
      const folder = r.status === 200 ? r.body?.folder : undefined;
      if (!active || !folder) return;
      const value = folder.editions.find((e) => e.id === trip.trip.id)?.editionName ?? "";
      setEditionBase({ value, editable: canSetEditionName(viewer) }); setEdition(value);
    });
    return () => { active = false; };
  }, [trip.trip.id]);
  const editionDirty = editionBase !== null && editionBase.editable && edition.trim() !== editionBase.value;
  const detailsDirty = details.name !== detailsBase.name || details.destination !== detailsBase.destination;
  const inviteDirty = invitePermission !== null && inviteBase !== null && invitePermission !== inviteBase;
  const dirty = runs && (setup.dirty || detailsDirty || inviteDirty || (organizer && editionDirty));
  const [saving, setSaving] = useState(false);
  // Team Selection's teams area saves each move itself (the trip page then re-reads the trip): read the saved settings
  // again so this page's own controls never work from teams that are out of date.
  const refreshSetup = setup.refresh;
  const firstSetup = useRef(true);
  useEffect(() => {
    if (firstSetup.current) { firstSetup.current = false; return; }
    if (page === "Teams") void refreshSetup();
  }, [setupValues]); // eslint-disable-line react-hooks/exhaustive-deps
  const [detailsError, setDetailsError] = useState("");
  // Home's Teams → Edit opens straight on Team Selection (owner 2026-12-31): Back from there goes back to the trip's
  // Home, not to the Settings list. Opened from the Settings list, Back goes to the list as always.
  const [fromTrip, setFromTrip] = useState(startPage === "Teams");
  const toTrip = fromTrip && page === "Teams";
  const back = () => { setFromTrip(false); setPage("home"); };
  const title = typeof page === "string" ? (page === "home" ? "Trip Settings" : page === "Golf Schedule and Competition" ? "Golf Schedule" : page) : page.later;
  const [draftSwitchConfirmed, setDraftSwitchConfirmed] = useState(false);
  const editorProps = { values: setup.values, write: setup.write, writeMany: setup.writeMany, saveWith: setup.saveWith, saveProblem: setup.lastProblem, basis, trip, readOnly: !runs, scoring, onReload: onChanged, onDraftSwitchConfirmed: setDraftSwitchConfirmed };

  const openCard = (name: string) => {
      if (name === "Trip Tutorials") { clearSeen(TIPS_SEEN_KEY, viewer.profileId, tipsStore); showToast("Tips are back. They'll show the next time you open the trip page."); return; }
      if (["Players", "Balata Live", "Notifications", "Scorecard View", "Player Scoring", "Predict", "Penalty Area", "Archive", "Golf Schedule", ...EDITORS].includes(name)) setPage(name as Page);
      else setPage({ later: name });
  };
  // Organizers get General · Competition · Scorecards tabs; players get a Trip Settings heading and the General rows.
  // History + Delete Trip remain at the bottom of General. (The website keeps its shared lists.)
  const [section, setSection] = useState<(typeof APP_SECTIONS)[number]>(startPage === "Trip Control" ? "Trip Control" : startPage && startPage !== "Golf Schedule" ? "Competition" : "General");
  const lct = setup.values.localCompetitionType as { individual?: unknown; team?: unknown } | undefined;
  // Team and Indi can be independently enabled, so keep their controls visible even when both are off.
  const compOn = competitionIsOn(setup.values);
  // GPS Scoring (owner 2026-12-30): only when a round is on a course with a finished 3D model.
  const gpsList = useGpsRounds(setup.values, basis);
  let roundsNeedingCourse = 0;
  try {
    roundsNeedingCourse = tripTeeSheet(setup.values, basis, acceptedMembers(trip.members).map((member) => member.displayName), compOn)
      .filter((round) => !round.course?.trim() || round.course === "Course TBD").length;
  } catch { /* Keep the settings row clear if the schedule can't be read. */ }
  const slideCompetitionType = (kind: "team" | "individual", value: string) =>
    setup.writeMany(value === "On" && setup.values.competitionParked ? enableCompetitionType(setup.values, kind) : setCompetitionTypeEnabled(setup.values, kind, value === "On"));
  const restoreDefaults = () => Alert.alert("Restore defaults?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Restore", style: "destructive", onPress: () => void setup.writeMany(defaultCompetitionPatch()) },
    ]);

  /** Save (top right): the trip's name / destination (if changed) and every changed setting. True when it all saved. */
  const saveAll = async (): Promise<boolean> => {
    if (saving) return false;
    if (setup.needsDraftConfirmation && !draftSwitchConfirmed) {
      const confirmed = await new Promise<boolean>(resolve => Alert.alert("Create team draft?", "Creating this team draft will remove players already placed on teams. Continue?", [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: "Create draft", style: "destructive", onPress: () => resolve(true) },
      ], { cancelable: false }));
      if (!confirmed) return false;
    }
    setSaving(true); setDetailsError("");
    let ok = true;
    if (detailsDirty) {
      const unchanged = details.destination.trim() === (trip.trip.destination ?? "");
      const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${trip.trip.id}/details`, { method: "PATCH", body: {
        tripName: details.name, destination: details.destination, travelMode: travelFromFlightPlan(trip.trip.flight_plan),
        ...(unchanged ? { destinationPlaceId: draft.destinationPlaceId ?? "", destinationLatitude: draft.destinationLatitude ?? "", destinationLongitude: draft.destinationLongitude ?? "" } : {}) } });
      if (r.status === 200 && r.body?.ok) setDetailsBase(details);
      else { ok = false; setDetailsError(r.status === 0 ? "You're offline. The trip name and destination weren't saved." : r.body?.error ?? "Couldn't save the trip name and destination."); }
    }
    if (editionDirty && editionBase) {
      const value = edition.trim();
      const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${trip.trip.id}/folder`, { method: "PATCH", body: { editionName: value } });
      if (r.status === 200 && r.body?.ok) { setEditionBase({ ...editionBase, value }); setEdition(value); }
      else { ok = false; setDetailsError(r.status === 0 ? "You're offline. The edition name wasn't saved." : r.body?.error ?? "Couldn't save the edition name. Try again."); }
    }
    if (!(await setup.save(draftSwitchConfirmed || setup.needsDraftConfirmation))) ok = false;
    if (inviteDirty && invitePermission !== null) {
      const r = await apiRaw<{ error?: string }>("/api/app/invites/setting", { method: "POST", body: { kind: "trip", id: trip.trip.id, on: invitePermission } });
      if (r.status === 200) setInviteBase(invitePermission);
      else { ok = false; setDetailsError(r.body?.error ?? "Couldn't save who can invite players. Try again."); }
    }
    setSaving(false);
    if (ok) { setDraftSwitchConfirmed(false); onChanged(); }
    return ok;
  };
  // Open a box's room after the next render, so the save includes the box that was just made.
  const [openRoom, setOpenRoom] = useState<string | null>(null);
  useEffect(() => {
    if (!openRoom || !onOpenSelection) return;
    const key = openRoom;
    setOpenRoom(null);
    void (dirty ? saveAll() : Promise.resolve(true)).then((ok) => { if (ok) onOpenSelection(key); });
  }, [openRoom]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Leaving Settings with unsaved changes: Save, Discard or stay (the iPhone's own pop-up). */
  const leave = () => {
    if (!dirty) return onClose();
    Alert.alert("Save your changes?", "You've made changes that aren't saved yet.", [
      { text: "Save", onPress: () => { void saveAll().then((ok) => { if (ok) onClose(); }); } },
      { text: "Exit Without Saving", style: "destructive", onPress: () => { setup.discard(); setDetails(detailsBase); setInvitePermission(inviteBase); setEdition(editionBase?.value ?? ""); onClose(); } },
      { text: "Cancel", style: "cancel" },
    ]);
  };
  const failed = !!detailsError || !!setup.status?.failed;
  const statusText = detailsError || (setup.status?.failed ? setup.status.text : saving ? "Saving…" : "");
  // The same Save as Edit profile (owner 2026-11-30): gold text, dim until something changes.
  // Owner 2026-12-31: no centered "Saved" line; the pill itself says Saved, greyed out, when there is nothing left to save.
  const saveButton = runs ? <View style={styles.saveAttentionWrap}>
    <SaveButton onPress={() => void saveAll()} disabled={!dirty} saving={saving} label={dirty ? "Save" : "Saved"} glass />
    {failed && <View accessibilityLabel="Settings save needs attention" style={styles.attentionBadge}><Text style={styles.attentionBadgeText}>!</Text></View>}
  </View> : undefined;

  const tripDate = (value: string) => {
    if (!value) return "Not set";
    const date = dayDate(value);
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };
  const tripDates = `${tripDate(draft.startDate)} – ${tripDate(draft.endDate)}`;
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={page === "home" || toTrip ? leave : back}>
      <FullScreenPage style={styles.page}>
        <TripAreaHeader title={page === "home" ? "" : title} backLabel={page === "home" || toTrip ? "Back to trip" : "Back to settings"} onBack={page === "home" || toTrip ? leave : back} right={saveButton} />
        {!!statusText && <Text style={[styles.status, failed && styles.bad]} accessibilityLiveRegion="polite">{statusText}</Text>}
        {page === "Archive" ? <TripArchivePage tripId={trip.trip.id} onLeave={onClose} /> : <TripSettingsDetailContext.Provider value={page !== "home"}><TeamDragArea><TeamDragScrollView contentContainerStyle={{ padding: gutter, paddingTop: page === "home" ? 4 : gutter, gap: page === "home" ? 14 : 8, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          {page === "home" && <>
            {/* Edit sits centered right over the trip name, organizer only (owner 2026-12-16). */}
            {runs && <Pressable accessibilityRole="button" accessibilityLabel="Edit trip name, location and dates" onPress={() => setEditingDetails(true)} style={styles.tripEdit}>
              <SymbolView name="square.and.pencil" size={17} tintColor={colors.goldBright} /><Text style={styles.tripEditText}>Edit</Text>
            </Pressable>}
            <View style={[styles.tripIdentity, !runs && styles.tripIdentityLower]}>
              <Text accessibilityRole="header" numberOfLines={2} style={styles.tripName}>{details.name}</Text>{!!edition.trim() && <Text numberOfLines={1} style={styles.tripEdition}>{edition.trim()}</Text>}<Text numberOfLines={1} style={styles.tripLocation}>{details.destination || "Location not set"}</Text><Text style={styles.tripDates}>{tripDates}</Text>
            </View>
            {/* Organizer only: a pop-up in the middle of the screen to edit the name, location and dates. Still saved by Save. */}
            {runs && editingDetails && <Modal visible transparent animationType="fade" onRequestClose={() => setEditingDetails(false)}>
              <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.detailsPopupBackdrop}>
                <View style={styles.detailsPopup} accessibilityViewIsModal>
                  <Text accessibilityRole="header" style={styles.detailsPopupTitle}>EDIT TRIP</Text>
                  <TripSettingsDetailContext.Provider value><TripDetailsEditor {...editorProps} details={details} onDetails={setDetails} afterLocation={runs ? <TripTimeZone tripId={trip.trip.id} destination={details.destination} /> : undefined} edition={editionBase ? { value: edition, editable: editionBase.editable, onChange: setEdition } : undefined} /></TripSettingsDetailContext.Provider>
                  <Pressable accessibilityRole="button" onPress={() => setEditingDetails(false)} style={({ pressed }) => [styles.detailsPopupDone, pressed && { opacity: 0.8 }]}>
                    <Text style={styles.detailsPopupDoneText}>Done</Text>
                  </Pressable>
                </View>
              </KeyboardAvoidingView>
            </Modal>}
            {/* Organizer (owner 2026-12-16): the share box sits as far above the section slider (16) as the slider sits above what's under it; the slider doesn't move. */}
            <View style={runs && styles.tripShareLowered}><TripShareBoxes trip={trip} invite={invite} canInvite={runs || invitePermission === true} /></View>
            {runs ? <GlassSegments items={APP_SECTIONS.map((name) => ({ id: name, text: name }))} value={section}
              onPress={setSection} label="Settings sections" style={styles.tabs} /> : <Text style={styles.playerSettingsTitle}>Trip Settings</Text>}
            {(!runs || section === "General") && <>
              {(() => {
                const names = [...APP_GENERAL_CARDS.filter((name) => name !== "General Settings" && name !== "Show tips again"), ...(runs ? ["Player Scoring"] : []), "Trip Tutorials", ...(viewer.isOwner === true ? ["Penalty Area"] : [])]
                  .filter((name) => name !== "Watch the Golf Trips tour" && (organizer || canEditSchedule || name !== "Golf Schedule"));
                return <View style={styles.settingsGroup}>{names.map((name) => <Pressable key={name} accessibilityRole="button"
                  accessibilityLabel={name === "Golf Schedule" && roundsNeedingCourse ? `${name}, ${roundsNeedingCourse} rounds need a course` : name}
                  onPress={() => openCard(name)} style={({ pressed }) => [styles.settingsGroupRow, pressed && { opacity: 0.72 }]}>
                  <Text style={[styles.settingsGroupLabel, name === "Penalty Area" && styles.bad]}>{name}</Text>
                  {name === "Golf Schedule" && roundsNeedingCourse > 0 && <View style={styles.attentionBadge} accessibilityLabel={`${roundsNeedingCourse} rounds need a course`}><Text style={styles.attentionBadgeText}>{roundsNeedingCourse > 9 ? "9+" : roundsNeedingCourse}</Text></View>}
                </Pressable>)}</View>;
              })()}
            </>}
            {runs && section === "Competition" && <View style={styles.competitionDestinations}>
              <CompetitionTypeTile kind="team" active={!!lct?.team} onToggle={(value) => slideCompetitionType("team", value)} onOpen={() => setPage("Team Settings")} />
              <CompetitionTypeTile kind="individual" active={!!lct?.individual} onToggle={(value) => slideCompetitionType("individual", value)} onOpen={() => setPage("Indi Settings")} />
            </View>}
            {runs && section === "Competition" && compOn && <>
              <View style={styles.settingsGroup}>
                {["Match Selection", "Team Selection", "Skins", "Predict"].map((name) => {
                  const pageName = name === "Team Selection" ? "Teams" : name;
                  const pairs = (lct as { team?: string | null } | undefined)?.team === "Pairs";
                  return <Pressable key={name} accessibilityRole="button" onPress={() => name === "Match Selection" && !pairs ? openGroupRounds() : setPage(pageName as Page)}
                    style={({ pressed }) => [styles.settingsGroupRow, pressed && { opacity: 0.72 }]}>
                    <Text style={styles.settingsGroupLabel}>{name}</Text>
                  </Pressable>;
                })}
              </View>
            </>}
            {runs && section === "Competition" && gpsList.length > 0 && <View style={styles.settingsGroup}>
              <Pressable accessibilityRole="button" onPress={() => setPage("GPS Scoring")} style={({ pressed }) => [styles.settingsGroupRow, pressed && { opacity: 0.72 }]}>
                <Text style={styles.settingsGroupLabel}>GPS Scoring</Text>
              </Pressable>
            </View>}
            {runs && section === "Competition" && <Pressable accessibilityRole="button" onPress={restoreDefaults}
              style={({ pressed }) => [styles.restoreGlass, pressed && { opacity: 0.78 }]}>
              <GlassBacking radius={radius.control} tint={glassGoldTint} />
              <Text style={styles.restoreGlassText}>Restore to default</Text>
            </Pressable>}
            {runs && section === "Trip Control" && <TripScorecards viewer={{ profileId: viewer.profileId, isOrganizer: viewer.isOrganizer }} onChanged={onChanged} trip={trip} scoring={scoring ?? null} saveWith={setup.saveWith} saveProblem={setup.lastProblem} startKey={controlRound} onSetupChanged={() => void refreshSetup()}
              onOpenSelection={onOpenSelection} tripId={trip.trip.id} values={setup.values} basis={basis} members={trip.members}
              competitive={!!(lct && (lct.individual || lct.team))} />}
          </>}
          {page === "Games" && <Games {...editorProps} />}
          {page === "Individual Competition" && <Competition {...editorProps} kind="individual" />}
          {page === "Team Settings" && <Competition {...editorProps} kind="team" />}
          {page === "Indi Settings" && <Competition {...editorProps} kind="individual" />}
          {(page === "Golf Schedule and Competition" || page === "Golf Schedule") && <ScheduleCompetition {...editorProps} readOnly={!runs} onCompSettings={runs ? () => { setPage("home"); setSection("Competition"); } : undefined} />}
          {page === "Teams" && <TeamsEditor {...editorProps} teamsArea={teamsArea} />}
          {page === "Skins" && <Skins {...editorProps} />}
          {/* Pairs (owner 2026-12-08): pair-vs-pair matchups set by the organizer or drawn at random. */}
          {groupingRounds && <MatchGroupsSheet tripId={trip.trip.id} rounds={groupingRounds} onClose={() => { setGroupingRounds(null); void refreshSetup(); onChanged?.(); }} />}
          {page === "Match Selection" && (setup.values.localCompetitionType as { team?: string | null } | undefined)?.team === "Pairs"
            ? <PairsMatchups {...editorProps} />
            // Owner 2027-01-02: each round's match selection (Selection Room or Manual, its settings, Reopen Matches) is on
            // that round's Matches tab in Trip Control; this page only groups rounds together.
            : page === "Match Selection" && <View style={{ gap: 12 }}>
              <Note text="Each round's match selection (Selection Room or Manual) is on that round's Matches tab in Trip Control. Here you pick which rounds are picked together." />
              <SaveButton glass label="Group Rounds" onPress={openGroupRounds} />
            </View>}
          {page === "Players" && <><PlayerAmountSetting values={setup.values} write={setup.write} trip={trip} readOnly={!runs} /><Players manage={runs} scoring={scoring} basis={basis} trip={trip} viewer={viewer} values={setup.values} writeMany={setup.writeMany} saveWith={setup.saveWith} onChanged={onChanged} onLeft={onLeft} invitePermission={runs ? { value: invitePermission, onChange: setInvitePermission } : undefined} /></>}
          {page === "Balata Live" && <BalataLiveSettings trip={trip} onChanged={onChanged} canEdit={runs} />}
          {page === "Notifications" && <Note text="Push notifications aren't in the new app yet. Trip news shows in the trip's Feed, and the current Balata app still sends reminders." />}
          {page === "Scorecard View" && <Note text={`In the app, scoring opens from the bar at the bottom of the trip page on the day of a round. ${setup.values.playerStats !== false ? "Your organizer requires stats: putts, fairways and greens on every hole." : "Stats (putts, fairways and greens) are asked for when your organizer turns Player Stats on."}`} />}
          {page === "Player Scoring" && <><PlayerScoring tripId={trip.trip.id} profileId={viewer.profileId} values={setup.values} write={setup.write} />{runs && <TripAttesterSettings tripId={trip.trip.id} profileId={viewer.profileId} rounds={trip.rounds} scoring={scoring ?? null} onChanged={onChanged} />}</>}
          {page === "Predict" && <PredictSettings values={setup.values} write={setup.write} teamEvent={Boolean((setup.values.localCompetitionType as { team?: string | null } | undefined)?.team)} />}
          {page === "GPS Scoring" && runs && <GpsSettings values={setup.values} writeMany={setup.writeMany} rounds={gpsList} trip={trip} />}
          {page === "Penalty Area" && viewer.isOwner === true && <PenaltyArea trip={trip} profileId={viewer.profileId} onLeft={onLeft} onChanged={onChanged} />}
          {typeof page === "object" && <Note text={`${page.later} comes to the app in the next part of Golf Trips 2g. Until then, change it on the website's Trip Settings (or the current Balata app).`} />}
        </TeamDragScrollView></TeamDragArea></TripSettingsDetailContext.Provider>}
        {page === "home" && (!runs || section === "General") && <View style={styles.bottomButtons}>
          {/* Owner 2026-12-23: the bottom two are Archive (every year of this trip) and Records; Delete Trip moved into the General list. */}
          <Pressable accessibilityRole="button" onPress={() => setPage("Archive")} style={({ pressed }) => [styles.bottomButton, pressed && { opacity: 0.8 }]}><Text style={styles.bottomText}>Archive</Text></Pressable>
          <RecordsButton tripId={trip.trip.id} />
        </View>}
      </FullScreenPage>
    </Modal>
  );
}

function TripShareBoxes({ trip, invite, canInvite }: { trip: SavedGolfTrip; invite: ReturnType<typeof useInviteLink>; canInvite: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [note, setNote] = useState("");
  const shareInvite = async () => {
    const link = await invite.fresh();
    if (!link) { setNote("Couldn't load the trip link. Try again."); return; }
    setNote(await shareLink({ url: shareUrl(golfTripJoinPath(link.code)), text: `Join ${trip.trip.name} on Balata` }) ? "" : "Couldn't share the trip link.");
  };
  const copyId = async () => {
    const code = trip.trip.trip_code;
    if (!code) return;
    await Clipboard.setStringAsync(code);
    setNote("Trip ID copied");
  };
  // Shorter and in the same flat see-through style as the Players … Trip Tutorials list (owner 2026-12-16).
  return <View style={styles.tripShareBoxes}>
    <View style={styles.tripShareTile}>
      <Text style={styles.tripShareTileLabel}>Trip ID</Text>
      <View style={styles.tripShareTileAction}>
        <Text numberOfLines={1} selectable style={styles.tripShareTileValue}>{trip.trip.trip_code ?? "Unavailable"}</Text>
        {!!trip.trip.trip_code && <Pressable accessibilityRole="button" accessibilityLabel="Copy Trip ID" onPress={() => void copyId()} style={styles.tripShareIconButton}>
          <SymbolView name="doc.on.doc" size={18} tintColor={colors.goldBright} />
        </Pressable>}
      </View>
    </View>
    {/* The whole box shares the trip's join link; no Reset link here (owner 2026-12-16). Same layout as Trip ID:
        "Invite players" on top, "Share Link" bottom left (owner 2026-12-21). */}
    {canInvite && <Pressable accessibilityRole="button" accessibilityLabel="Invite players, share trip invite link" onPress={() => void shareInvite()}
      style={({ pressed }) => [styles.tripShareTile, pressed && { opacity: 0.78 }]}>
      <Text style={styles.tripShareTileLabel}>Invite players</Text>
      <View style={styles.tripShareTileAction}>
        <Text numberOfLines={1} style={styles.tripShareTileValue}>Share Link</Text>
        <View style={styles.tripShareIconButton}><SymbolView name={SHARE_ICON} size={19} tintColor={colors.goldBright} /></View>
      </View>
    </Pressable>}
    {!!note && <Text style={[styles.tripShareNote, !canInvite && styles.tripShareNoteWide]} accessibilityLiveRegion="polite">{note}</Text>}
  </View>;
}

function SettingsDestinationTile({ icon, first, second, onPress }: { icon: SFSymbol; first: string; second?: string; onPress: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <Pressable accessibilityRole="button" accessibilityLabel={second ? `${first} ${second}` : first} onPress={onPress}
    style={({ pressed }) => [styles.competitionTile, pressed && { opacity: 0.76 }]}>
    <LiftedBox outline="none" corner={24} style={styles.competitionIcon} contentStyle={styles.competitionIconContent}>
      <SymbolView name={icon} size={40} weight="medium" tintColor={colors.avatarGold} />
    </LiftedBox>
    <Text style={styles.competitionTileText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>{second ? `${first} ${second}` : first}</Text>
  </Pressable>;
}

export function CompetitionTypeTile({ kind, active, onToggle, onOpen }: { kind: "team" | "individual"; active: boolean; onToggle: (value: string) => Promise<boolean>; onOpen: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const title = kind === "team" ? "Team Comp" : "Indi Comp";
  // Tap the card: on (gold) or off; both can be on (owner 2026-12-16). Shown straight away so the highlight never
  // flickers while it saves; follows the saved value once that changes. Customize opens its settings.
  const [on, setOn] = useState(active);
  useEffect(() => { setOn(active); }, [active]);
  const toggle = () => { void Haptics.selectionAsync().catch(() => undefined); const was = on; setOn(!was); void onToggle(was ? "Off" : "On").then((saved) => { if (!saved) setOn(was); }); };
  return <View style={[styles.competitionTypeTile, styles.competitionFeatureRing, on && styles.competitionFeatureRingOn]}>
    <LiftedBox outline="none" corner={24} style={styles.competitionFeatureCard} contentStyle={[styles.competitionFeatureContent, on && styles.competitionFeatureOn]}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={title} onPress={toggle} style={styles.competitionFeaturePress}>
        <View style={styles.competitionFeatureTop}>
          <SymbolView name={kind === "team" ? "person.3.fill" : "person.2.fill"} size={30} weight="medium" tintColor={on ? colors.goldBright : colors.wizardMuted} />
          {/* Top-right circle (owner 2026-12-16): empty when off, filled gold with a check when on. */}
          <SymbolView name={on ? "checkmark.circle.fill" : "circle"} size={24} tintColor={on ? colors.goldBright : colors.wizardMuted} />
        </View>
        <Text style={[styles.competitionFeatureTitle, !on && styles.competitionFeatureTitleOff]}>{title}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Customize ${title}`} onPress={onOpen} style={({ pressed }) => [styles.competitionCustomize, on && styles.competitionCustomizeOn, pressed && { opacity: 0.76 }]}>
        <Text style={[styles.competitionCustomizeText, on && styles.competitionCustomizeTextOn]}>Customize</Text>
      </Pressable>
    </LiftedBox>
  </View>;
}

/**
 * Extras under the two comp cards (owner 2026-12-16): Predict (recommended) and Stats. Longest Drive / Closest to the Pin
 * are per round now, on the round's Comp tab.
 * Tap a box: on (gold, filled circle) or off, saved straight away.
 */
export function CompetitionExtras({ values, writeMany, basis, only }: { values: Record<string, unknown>; writeMany: (patch: Record<string, unknown>) => Promise<boolean>;
  /** With the schedule, GPS Scoring shows too once a round is on a 3D course (owner 2026-12-30). */ basis?: SetupBasis; /** Just the GPS box (the builder's Golf Schedule page, where the course is picked). */ only?: "gps" }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const predict = predictSettingsFrom(values);
  const gps = useGpsRounds(values, basis);
  type Extra = { id: string; label: string; icon: SFSymbol; note?: string; on: boolean; patch: (on: boolean) => Record<string, unknown> };
  const all: Extra[] = [
    { id: "predict", label: "Predict", note: "Recommended", icon: "chart.line.uptrend.xyaxis", on: predict.on, patch: (on) => ({ predictSettings: { ...predict, on } }) },
    { id: "stats", label: "Stats", icon: "chart.bar.fill", on: values.playerStats !== false, patch: (on) => ({ playerStats: on }) },
    ...(gps.length ? [{ id: "gps", label: "GPS Scoring", note: "Plot shots in 3D", icon: "flag.fill" as SFSymbol, on: values.gpsScoring === true, patch: gpsSwitchValues }] : []),
  ];
  const extras = all.filter((extra) => !only || extra.id === only);
  if (!extras.length) return null;
  return <View style={styles.extras}>
    <Text style={styles.extrasHeading}>Extras</Text>
    <View style={styles.extrasGrid}>
      {extras.map((extra) => <ExtraBox key={extra.id} {...extra} onToggle={(on) => writeMany(extra.patch(on))} />)}
    </View>
  </View>;
}

function ExtraBox({ label, note, icon, on: saved, onToggle }: { label: string; note?: string; icon: SFSymbol; on: boolean; onToggle: (on: boolean) => Promise<boolean> }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [on, setOn] = useState(saved);
  useEffect(() => { setOn(saved); }, [saved]);
  const toggle = () => { void Haptics.selectionAsync().catch(() => undefined); const was = on; setOn(!was); void onToggle(!was).then((ok) => { if (!ok) setOn(was); }); };
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={toggle}
    style={({ pressed }) => [styles.extraBox, on && styles.extraBoxOn, pressed && { opacity: 0.8 }]}>
    <View style={styles.competitionFeatureTop}>
      <SymbolView name={icon} size={22} weight="medium" tintColor={on ? colors.goldBright : colors.wizardMuted} />
      <SymbolView name={on ? "checkmark.circle.fill" : "circle"} size={20} tintColor={on ? colors.goldBright : colors.wizardMuted} />
    </View>
    <View>
      <Text style={[styles.extraLabel, !on && styles.competitionFeatureTitleOff]} numberOfLines={2}>{label}</Text>
      {note ? <Text style={styles.extraNote}>{note}</Text> : null}
    </View>
  </Pressable>;
}

function Players({ trip, viewer, values, writeMany, saveWith, onChanged, onLeft, invitePermission, scoring, basis, manage = viewer.isOrganizer }: { /** Organizer or co-organizer (owner 2027-01-01): remove players, cancel invites, set roles. Adding / removing the co-organizer stays the organizer's (tripRoleOptions). */ manage?: boolean; /** Today's round (WD round + match). */ scoring?: TripRoundScoring | null; /** For Counting Scores' "count one less". */ basis?: SetupBasis; trip: SavedGolfTrip; viewer: { profileId: string; memberId: string; isOrganizer: boolean }; values: Record<string, unknown>; writeMany: (patch: Record<string, unknown>) => Promise<boolean>; saveWith: (build: (latest: Record<string, unknown>) => Record<string, unknown> | null) => Promise<boolean>; onChanged: () => void; onLeft: () => void; invitePermission?: { value: boolean | null; onChange: (on: boolean) => void } }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const tripId = trip.trip.id;
  // A player removed as WD keeps a place on the trip but no account: not listed here (Round Moments Step 5c).
  const [members, setMembers] = useState<Member[]>(trip.members.filter((m) => !m.withdrawnProfileId));
  const [coOrganizers, setCoOrganizers] = useState<string[] | null>(null);
  const [coCaptains, setCoCaptains] = useState<{ team: number; profileId: string }[]>([]);
  const [draftRoom, setDraftRoom] = useState<TeamDraftResponse | null>(null);
  const refreshRoles = () => { void apiRaw<{ roles?: { team: number; profileId: string }[] }>(`/api/app/golf-trips/${tripId}/co-captains`).then(r => setCoCaptains(r.body?.roles ?? [])); };
  useEffect(() => { refreshRoles(); if (values.teamSelection === "Draft") void apiRaw<TeamDraftResponse>(`/api/golf-trips/${tripId}/team-draft`).then(r => { if (r.status === 200 && r.body?.draft) setDraftRoom(r.body); }); }, [tripId, values.teamSelection]);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  useEffect(() => { void apiRaw<{ memberIds?: string[] }>(`/api/app/golf-trips/${tripId}/co-organizers`).then(r => setCoOrganizers(r.body?.memberIds ?? null)); }, [tripId]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { setMembers(trip.members.filter((m) => !m.withdrawnProfileId)); }, [trip.members]);
  const send = sendJson;
  const remove = (m: Member) => {
    const unaccepted = ["pending", "declined"].includes(memberState(m));
    // Round Moments Step 5c (owner 2026-12-17): once the competition has begun, removing a player withdraws them (WD).
    if (!unaccepted && m.profileId && competitionBegun(trip, scoring ?? null)) {
      const profileId = m.profileId;
      askWithdraw({ tripId, name: m.displayName, profileId, info: withdrawInfo(trip, scoring ?? null, profileId), remove: true, counting: basis ? { trip, values, basis } : undefined, onDone: (saved) => {
        if (!saved) return;
        setMembers((list) => list.filter((x) => x.id !== m.id));
        setMessage(`${m.displayName} was removed from the trip and withdrawn (WD).`);
        onChanged();
      } });
      return;
    }
    Alert.alert(unaccepted ? `Cancel ${m.displayName}'s invitation?` : `Remove ${m.displayName}?`, unaccepted ? "Their link will stop working." : "Their flights on this trip are removed too.", [
      { text: "Keep", style: "cancel" },
      { text: unaccepted ? "Cancel invite" : "Remove", style: "destructive", onPress: async () => {
        setBusy(m.id); const r = await send(`/api/golf-trips/${tripId}/members/${m.id}`, "DELETE"); setBusy(null);
        if (r.ok) { setMembers((list) => list.filter((x) => x.id !== m.id)); setMessage(unaccepted ? `${m.displayName}'s invitation was cancelled.` : `${m.displayName} was removed from the trip.`); onChanged(); }
        else setMessage(r.body?.error ?? "We couldn't do that. Try again.");
      } }]);
  };
  const leave = () => Alert.alert("Leave this trip?", "You'll need a new invite to rejoin. Your flights on it are removed; your account and profile stay.", [
    { text: "Stay", style: "cancel" },
    { text: "Leave", style: "destructive", onPress: async () => { const r = await send(`/api/golf-trips/${tripId}/leave`, "POST"); if (r.ok) onLeft(); else setMessage(r.body?.error ?? "We couldn't take you off the trip. Try again."); } }]);
  const captainMap = values.draftCaptains && typeof values.draftCaptains === "object" && !Array.isArray(values.draftCaptains) ? values.draftCaptains as Record<string, string> : {};
  const teamNames = Array.isArray(values.teamNames) ? values.teamNames : [];
  const teamName = (i: number) => typeof teamNames[i] === "string" && teamNames[i].trim() ? teamNames[i].trim() : `Team ${String.fromCharCode(65 + i)}`;
  const joined = acceptedMembers(members);
  const teamType = (values.localCompetitionType as { team?: string } | undefined)?.team ?? null;
  const teamCount = teamType ? Math.max(2, teamDraftTeamCount(teamType, Number(values.playerTotal) || joined.length)) : 0;
  const submitted = Array.isArray(values.submittedTeams) ? values.submittedTeams as number[][] : [];
  const draftBoard = draftRoom ? draftBoardFor(draftRoom.members, Object.fromEntries(draftRoom.captains.flatMap((id, i) => id ? [[String(i), id]] : [])), draftRoom.settings, draftRoom.draft.picks) : null;
  const teamFor = (profileId: string | null, team: number) => !!profileId && (values.teamSelection === "Draft" && draftRoom?.draft.startedAt && !draftRoom.draft.completedAt ? !!draftBoard?.teams[team]?.includes(profileId) : !!submitted[team]?.some(i => joined[i]?.profileId === profileId));
  const players = joined.length;
  const playerTotal = Number(values.playerTotal) || trip.trip.expected_traveler_count || null;
  const teamsSaved = teamsAreSaved(values);

  return <>
    {/* Players (owner 2026-12-31): no box and no "Members" heading. Just the Invite in the app button, the Players can
        invite others switch under it (no line between), then the list under its "Players  3/3" line. */}
    <InviteFriends kind="trip" id={tripId} Box={InviteFriendsBox} stagedPermission={invitePermission} />
    {/* "Players" on the left, level with the joined count on the right, 12pt under the switch (owner 2026-12-31). */}
    <View style={[styles.sectionHeader, styles.playersHeader]}>
      <Text style={[styles.sectionTitle, styles.membersHeading]}>PLAYERS</Text>
      <Text style={styles.memberCount} accessibilityLabel={playerTotal ? `${players} of ${playerTotal} players joined` : `${players} players joined`}>{playerTotal ? `${players}/${playerTotal}` : players}</Text>
    </View>
    <View style={[styles.section, styles.borderless]}>
      {(() => {
      const renderMember = (m: Member) => {
        const state = memberState(m), isYou = m.id === viewer.memberId, unaccepted = state === "pending" || state === "declined";
        const captainTeam = Object.entries(captainMap).find(([, id]) => id === m.profileId)?.[0];
        const coTeam = coCaptains.find(c => c.profileId === m.profileId)?.team;
        const role = [state === "organizer" ? "Organizer" : coOrganizers?.includes(m.id) ? "Co-organizer" : null, captainTeam !== undefined ? `${teamName(Number(captainTeam))} Captain` : null, coTeam !== undefined ? `${teamName(coTeam)} Co-captain` : null].filter(Boolean).join(" & ") || (unaccepted ? BADGE[state] : "Player");
        // The little drop-down under a row (owner 2026-12-06): Assign {Team} Captain / Co-captain / Co-Organizer.
        const canOpen = (manage || Object.values(captainMap).includes(viewer.profileId)) && !unaccepted;
        const options: { key: string; label: string; onPress?: () => void }[] = [];
        if (expandedMember === m.id && !unaccepted && m.profileId) {
          // Captain / Co-captain / Co-Organizer: one set of rules, shared with Trip Home's press-and-hold (lib/tripRoleOptions.ts).
          const roleOptions = tripRoleOptions({
            viewer, member: { id: m.id, profileId: m.profileId, isOrganizer: state === "organizer", unaccepted }, captains: captainMap, coCaptains, coOrganizers,
            teamCount, teamName, teamsSaved, onTeam: teamFor, players: joined.flatMap(p => p.profileId ? [p.profileId] : []),
            draft: { locked: values.teamSelection === "Draft" && (!draftRoom || (!!draftRoom.draft.startedAt && !draftRoom.draft.completedAt)), before: values.teamSelection === "Draft" && !!draftRoom && !draftRoom.draft.startedAt },
          });
          for (const option of roleOptions) {
            const action = option.action;
            if (!action) { options.push({ key: option.key, label: option.label }); continue; }
            if (action.kind === "captain") options.push({ key: option.key, label: option.label, onPress: async () => { setBusy(m.id); const ok = await saveWith(latest => captainPatch(latest, action.team, m.profileId!)); setBusy(null); if (!ok) setMessage("Could not update captain. Try again."); else { onChanged(); refreshRoles(); } } });
            else if (action.kind === "coCaptain") options.push({ key: option.key, label: option.label, onPress: async () => { setBusy(m.id); const r = await send(`/api/app/golf-trips/${tripId}/co-captains`, "POST", { team: action.team, profileId: action.assign ? m.profileId : null }); setBusy(null); if (r.ok) { refreshRoles(); onChanged(); } else setMessage(r.body?.error ?? "Could not update co-captain."); } });
            else options.push({ key: option.key, label: option.label, onPress: async () => { const enabled = action.assign; setBusy(m.id); const result = await send(`/api/app/golf-trips/${tripId}/co-organizers`, "POST", { memberId: m.id, enabled }); setBusy(null); if (result.ok) setCoOrganizers(ids => enabled ? [...(ids ?? []), m.id] : (ids ?? []).filter(id => id !== m.id)); else setMessage(result.body?.error ?? "Could not update co-organizer."); } });
          }
        }
        return <View key={m.id} style={styles.member}>
          {/* Every row is one size (organizer too): name, @username 4px below, small Remove pill centered on the right. */}
          <View style={styles.memberLine}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedMember === m.id, disabled: !canOpen }} disabled={!canOpen} onPress={() => { setMessage(""); setExpandedMember(expandedMember === m.id ? null : m.id); }} style={styles.memberInfo}>
              <View style={styles.memberTop}><Text style={styles.memberName} numberOfLines={1}>{m.displayName}</Text><Text style={styles.badge} numberOfLines={1}>{role}</Text></View>
              <Text style={styles.memberUsername} numberOfLines={1}>{m.username ? `@${m.username}` : " "}</Text>
            </Pressable>
            {isYou ? <Text style={[styles.muted, styles.memberYou]}>You</Text> : manage && state !== "organizer" && <Pressable accessibilityRole="button" accessibilityLabel={`${unaccepted ? "Cancel invite for" : "Remove"} ${m.displayName}`} disabled={busy === m.id} onPress={() => remove(m)} hitSlop={8} style={[styles.removePill, { borderColor: colors.errorOnMaroon }]}><Text style={[styles.removePillText, styles.bad]}>{unaccepted ? "Cancel invite" : "Remove"}</Text></Pressable>}
          </View>
          {options.length > 0 && <View style={styles.dropdown}>
            {options.map((o, i) => <Pressable key={o.key} accessibilityRole={o.onPress ? "button" : "text"} disabled={!!busy || !o.onPress} onPress={o.onPress} style={({ pressed }) => [styles.dropdownRow, i > 0 && styles.dropdownDivider, pressed && { opacity: 0.7 }]}><Text style={o.onPress ? styles.dropdownText : styles.muted}>{o.label}</Text></Pressable>)}
          </View>}
          {/* Errors show right under the row you tapped, not at the bottom of the list where they were easy to miss. */}
          {expandedMember === m.id && !!message && <Text style={[styles.muted, styles.bad]} accessibilityRole="alert">{message}</Text>}
        </View>;
      };
      // Teams are picked on Trip Home (owner 2026-12-20): this page is just who's on the trip.
      return members.map(renderMember);
      })()}
    </View>
    {!manage && <Section title="Leave trip"><Text style={styles.muted}>Take yourself off this trip. Your flights on it are removed; your account and profile stay.</Text>
      <Pressable accessibilityRole="button" onPress={leave} style={[styles.button, { borderColor: colors.errorOnMaroon }]}><Text style={[styles.buttonText, styles.bad]}>Leave Trip</Text></Pressable></Section>}
    {!!message && !expandedMember && <Text style={styles.status} accessibilityRole="alert">{message}</Text>}
  </>;
}

async function sendJson(path: string, method: "POST" | "DELETE" | "PATCH", body?: unknown) {
  const r = await apiRaw<{ ok?: boolean; error?: string }>(path, { method, body });
  return { ok: r.status >= 200 && r.status < 300 && !!r.body?.ok, body: r.body, offline: r.status === 0 };
}

/**
 * General → Balata Live (organizer only, owner 2026-12-06; this layout owner 2026-12-31): the link to share on top, then
 * who can watch (Public / Link only / Private) with no title over it, then Followers: how many, a search bar, the 5 most
 * recent, and Show more. "Players can share the link" is gone: anyone with the link can pass it on, so it is always on.
 */
const RECENT_FOLLOWERS = 5;
function BalataLiveSettings({ trip, onChanged, canEdit }: { trip: SavedGolfTrip; onChanged: () => void;
  /** The organizer or a co-organizer (owner 2027-01-01). Everyone else on the trip (owner 2026-12-31) gets the link and the followers, without the choices. */ canEdit: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [live, setLive] = useState(liveSettingsFrom(trip.trip.live_visibility, trip.trip.live_players_can_share, "link"));
  const [message, setMessage] = useState("");
  const watchCode = trip.trip.watch_code;
  const saveLive = async (next: typeof live) => {
    const before = live; setLive(next); setMessage("");
    const r = await sendJson(`/api/golf-trips/${trip.trip.id}/live`, "PATCH", next);
    if (!r.ok) { setLive(before); setMessage(r.offline ? "Couldn't save. Check your connection." : r.body?.error ?? "Couldn't save. Try again."); } else onChanged();
  };
  // Sharing by players is always on now. A trip that had it switched off gets it back the first time this page opens.
  useEffect(() => { if (canEdit && !live.playersCanShare) void saveLive({ ...live, playersCanShare: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const url = watchCode && canShareLiveLink(live, true) ? shareUrl(tapInPath(watchCode) ?? "") : null;
  // Followers, newest first (the server's order). The number counts everyone, with or without an account.
  const followers = useTripFollowers(trip.trip.id, true);
  const data = followers && followers !== "off" ? followers : null;
  const everyone = data?.list ?? [];
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const words = query.trim().toLowerCase();
  const found = words ? everyone.filter((p) => p.name.toLowerCase().includes(words) || (p.username ?? "").toLowerCase().includes(words)) : everyone;
  const shown = words || showAll ? found : found.slice(0, RECENT_FOLLOWERS);
  const noAccount = data ? Math.max(0, data.count - everyone.length) : 0;
  return <>
    {url && <View style={styles.section} accessibilityLabel="Balata Live link">
      <Pressable accessibilityRole="button" accessibilityLabel="Share the Balata Live link" onPress={() => void shareLink({ url, text: "Follow along on Balata Live" })} style={({ pressed }) => [styles.liveLink, pressed && { opacity: 0.7 }]}>
        <Text style={styles.liveLinkText} numberOfLines={1}>{url.replace(/^https?:\/\//, "")}</Text>
        <SymbolView name={SHARE_ICON} size={18} weight="semibold" tintColor={colors.goldBright} />
      </Pressable>
    </View>}
    {canEdit && <View style={styles.section} accessibilityRole="radiogroup" accessibilityLabel="Who can watch">
      {LIVE_VISIBILITIES.map((v) => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: live.visibility === v }} onPress={() => void saveLive({ visibility: v, playersCanShare: true })} style={[styles.option, live.visibility === v && styles.optionOn]}>
        <Text style={styles.optionTitle}>{LIVE_VISIBILITY_COPY[v].label}</Text><Text style={styles.muted}>{LIVE_VISIBILITY_COPY[v].detail}</Text></Pressable>)}
    </View>}
    {!!message && <Text style={styles.status} accessibilityRole="alert">{message}</Text>}
    <View style={[styles.section, styles.borderless]}>
      <View style={styles.followersHead}>
        <Text accessibilityRole="header" style={styles.followersTitle}>Followers</Text>
        <Text style={styles.followersCount} accessibilityLabel={data ? `${data.count} following` : undefined}>{data ? data.count : ""}</Text>
      </View>
      <SearchBar value={query} onChange={setQuery} placeholder="Search followers" />
      {followers === null && <Text style={styles.muted}>Loading…</Text>}
      {followers === "off" && <Text style={styles.muted}>Followers can't be shown right now.</Text>}
      {data && !everyone.length && !noAccount && <Text style={styles.muted}>Nobody is following this trip yet.</Text>}
      {data && !!everyone.length && !shown.length && <Text style={styles.muted}>No followers match that search.</Text>}
      {shown.map((p) => <Pressable key={p.profileId} accessibilityRole="button" accessibilityLabel={`${p.name} profile`} disabled={!p.username}
        onPress={() => { if (p.username) router.push({ pathname: "/profile/[username]", params: { username: p.username } }); }} style={({ pressed }) => [styles.followerRow, pressed && { opacity: 0.7 }]}>
        <Avatar name={p.name} photoUrl={p.photoUrl} size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.memberName} numberOfLines={1}>{p.name}</Text>
          {!!p.username && <Text style={styles.muted} numberOfLines={1}>@{p.username}</Text>}
        </View>
      </Pressable>)}
      {!words && !showAll && found.length > RECENT_FOLLOWERS && <Pressable accessibilityRole="button" onPress={() => setShowAll(true)} style={({ pressed }) => [styles.showMore, pressed && { opacity: 0.7 }]}>
        <Text style={styles.showMoreText}>Show more</Text></Pressable>}
      {!words && noAccount > 0 && (showAll || found.length <= RECENT_FOLLOWERS) && <Text style={styles.muted}>{noAccount === 1 ? "1 more without an account" : `${noAccount} more without an account`}</Text>}
    </View>
  </>;
}

function PlayerScoring({ tripId, profileId, values, write }: { tripId: string; profileId: string; values: Record<string, unknown>; write: (field: string, value: unknown) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  // Same rule as the rest of the app: on unless switched off (owner 2026-12-09: it's the "all rounds" switch).
  const stats = values.playerStats !== false;
  const off = setOf(values.scoringFieldsOff);
  const [list, setList] = useState<TripCorrectionList | null | "loading">("loading");
  const load = async () => {
    const r = await apiRaw<{ ok?: boolean; corrections?: unknown }>(`/api/golf-trips/${tripId}/scoring/corrections?scope=trip`);
    setList(r.status === 200 && r.body?.ok ? tripCorrectionListFromJson(r.body.corrections) : null);
  };
  useEffect(() => { void load(); }, [tripId]); // eslint-disable-line react-hooks/exhaustive-deps -- loads once
  const decide = async (requestId: string, approve: boolean, note: string | null) => {
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${tripId}/scoring/corrections`, { method: "POST", body: { action: "decide", requestId, approve, note, expectedProfileId: profileId } });
    if (!(r.status === 200 && r.body?.ok)) showToast(`Couldn't save that. ${r.body?.error ?? "Try again."}`);
    await load();
  };
  return <>
    <Section title="What players enter">
      {SCORING_FIELDS.map((field) => {
        const on = !off.includes(field), stat = field !== "Opponent's score";
        return <View key={field}>
          {field === "Putts" && <Toggle label="Player Stats" value={stats} onChange={(v) => { write("playerStats", v); write("roundStats", {}); }} />}
          <Toggle label={field === "Opponent's score" ? "Attesting" : field} value={on} disabled={stat && !stats}
            onChange={() => write("scoringFieldsOff", { $set: on ? [...off, field] : off.filter((f) => f !== field) })} />
        </View>;
      })}
    </Section>
    <Section title="Corrections">
      {list === "loading" && <Text style={styles.muted}>Loading…</Text>}
      {list === null && <Text style={styles.muted}>Corrections aren't available for this trip yet.</Text>}
      {list && list !== "loading" && list.requests.length === 0 && <Text style={styles.muted}>No correction requests yet.</Text>}
      {list && list !== "loading" && list.requests.map((r) => <View key={r.id} style={styles.member}>
        <Text style={styles.memberName}>{r.golferName} · Round {r.roundNumber} · {r.holes.length === 1 ? `Hole ${r.holes[0]}` : `Holes ${r.holes.join(", ")}`}</Text>
        <Text style={styles.muted}>“{r.reason}” · {r.status === "pending" ? "Waiting for a decision" : r.status === "approved" ? "Approved" : r.status === "denied" ? "Denied" : "Corrected and resubmitted"}{r.decisionNote ? ` · Note: ${r.decisionNote}` : ""}</Text>
        {r.status === "pending" && r.canDecide && <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => void decide(r.id, true, null)} style={styles.small}><Text style={styles.smallText}>Approve</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => Alert.prompt?.("Deny this request?", "Say why. Their submitted card stays as it is.", (text) => { if (text?.trim()) void decide(r.id, false, text.trim()); })} style={[styles.small, { borderColor: colors.errorOnMaroon }]}><Text style={[styles.smallText, styles.bad]}>Deny</Text></Pressable>
        </View>}
      </View>)}
    </Section>
  </>;
}

function PredictSettings({ values, write, teamEvent }: { values: Record<string, unknown>; write: (field: string, value: unknown) => void; teamEvent: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const settings = predictSettingsFrom(values);
  const save = (next: { on: boolean; off: string[] }) => write("predictSettings", next);
  return <>
    <Section title="Prediction market">
      <Text style={styles.muted}>Players predict with Balata Coins: a play-only balance for this trip. No money changes hands, and coins can't be bought or cashed out.</Text>
      <Toggle label="Predict" value={settings.on} onChange={(on) => { save({ ...settings, on }); if (on) Alert.alert("Predict", PREDICT_DISCLAIMER); }} />
    </Section>
    {BET_CATEGORIES.map((category) => <Section key={category} title={category}>
      {BETS.filter((b) => b.category === category).map((b) => {
        const allowed = betAllowed(b.id, teamEvent), on = allowed && !settings.off.includes(b.id);
        return <Toggle key={b.id} label={b.title} note={allowed ? b.blurb : "Needs a team competition"} value={on} disabled={!allowed || !settings.on}
          onChange={() => save({ ...settings, off: on ? [...settings.off, b.id] : settings.off.filter((id) => id !== b.id) })} />;
      })}
    </Section>)}
  </>;
}

type FolderReply = { folder?: { id: string; name: string; organizer: boolean; editions: GolfTripSummary[]; canAdd: GolfTripSummary[] } };
/**
 * Trip Settings → Archive (owner 2026-12-23, docs/superpowers/specs/2026-12-23-trip-archive-page-design.md): the folder's
 * name, a box per year the viewer played (newest first; tap opens it, long-press takes it out of the history), and for
 * the folder's organizer two fixed buttons: Create Future Trip and Import Old Trip. The server checks every rule again.
 */
function TripArchivePage({ tripId, onLeave }: { tripId: string; onLeave: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [folder, setFolder] = useState<FolderReply["folder"] | null | "failed">(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const load = async () => {
    const r = await apiRaw<FolderReply>(`/api/golf-trips/${tripId}/folder`);
    setFolder(r.status === 200 && r.body?.folder ? r.body.folder : "failed");
  };
  useEffect(() => { void load(); }, [tripId]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async (method: "POST" | "DELETE", body: object, failText: string) => {
    setMessage("");
    const r = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${tripId}/folder`, { method, body });
    if (r.status === 200 && r.body?.ok) { await load(); return true; }
    setMessage(r.status === 0 ? "You're offline. Nothing changed." : r.body?.error ?? failText);
    return false;
  };
  if (folder === null) return <View style={styles.archiveFill}><Note text="Loading the Archive…" /></View>;
  if (folder === "failed" || !folder) return <View style={styles.archiveFill}><Note text="The Archive couldn't load. Try again later." /></View>;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  const boxes = archiveBoxes(folder.editions, today);
  const remove = (id: string, title: string) => Alert.alert(`Remove ${title} from this trip?`, "It becomes its own trip again. Nothing is deleted.", [{ text: "Keep", style: "cancel" },
    { text: "Remove", style: "destructive", onPress: () => void send("DELETE", { tripId: id }, "Couldn't remove it. Try again.") }]);
  const importOld = () => Alert.alert("Import Old Trip", undefined, [
    { text: "Import with scores", onPress: () => { onLeave(); router.push({ pathname: "/trips/import", params: { folder: folder.id } }); } },
    { text: "Already in the app", onPress: () => setAdding(true) },
    { text: "Cancel", style: "cancel" },
  ]);
  return <View style={styles.archiveFill}>
    <ScrollView contentContainerStyle={styles.archiveList} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" numberOfLines={2} style={styles.tripName}>{folder.name}</Text>
      {boxes.map((b) => {
        const canRemove = folder.organizer && !b.current;
        return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={[b.title, b.place, b.dates, b.current ? "Current" : "", b.deleted ? "Deleted" : ""].filter(Boolean).join(", ")}
          accessibilityActions={canRemove ? [{ name: "remove", label: "Remove from this trip" }] : undefined}
          onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === "remove") remove(b.id, b.title); }}
          onPress={() => { onLeave(); router.push({ pathname: "/trips/[id]", params: { id: b.id, name: b.name } }); }}
          onLongPress={canRemove ? () => { void Haptics.selectionAsync().catch(() => undefined); remove(b.id, b.title); } : undefined}
          style={({ pressed }) => [styles.archiveBox, pressed && { opacity: 0.78 }]}>
          <View style={styles.archiveBoxText}>
            <Text style={styles.archiveBoxTitle} numberOfLines={1}>{b.title}</Text>
            {!!b.place && <Text style={styles.archiveBoxSmall} numberOfLines={1}>{b.place}</Text>}
            {!!b.dates && <Text style={styles.archiveBoxSmall}>{b.dates}</Text>}
          </View>
          {(b.current || b.deleted) && <Text style={[styles.archiveTag, b.deleted && styles.bad]}>{b.deleted ? "Deleted" : "Current"}</Text>}
        </Pressable>;
      })}
      {folder.organizer && adding && <Section title="Already in the app" right={<Pressable accessibilityRole="button" onPress={() => setAdding(false)} hitSlop={8}><Text style={styles.smallText}>Cancel</Text></Pressable>}>
        {folder.canAdd.length === 0 ? <Note text="No trips in your Trip Archive to add." />
          : folder.canAdd.map((t) => <Pressable key={t.id} accessibilityRole="button" onPress={() => void send("POST", { tripId: t.id }, "Couldn't add it. Try again.").then((ok) => ok && setAdding(false))} style={styles.kv}>
            <Text style={styles.kvValue}>{t.name}</Text><Text style={styles.muted}>{t.startDate.slice(0, 4)}</Text></Pressable>)}
      </Section>}
      {!!message && <Text style={[styles.status, styles.bad]} accessibilityRole="alert">{message}</Text>}
    </ScrollView>
    {/* Fixed at the bottom (owner 2026-12-23): Create Future Trip on top of Import Old Trip. */}
    {folder.organizer && <View style={styles.archiveButtons}>
      <Pressable accessibilityRole="button" onPress={() => { onLeave(); router.push({ pathname: "/trips/new", params: { folder: folder.id } }); }} style={({ pressed }) => [styles.bottomButton, pressed && { opacity: 0.8 }]}><Text style={styles.bottomText}>Create Future Trip</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={importOld} style={({ pressed }) => [styles.bottomButton, pressed && { opacity: 0.8 }]}><Text style={styles.bottomText}>Import Old Trip</Text></Pressable>
    </View>}
  </View>;
}

/** Trip Settings bottom button: Records for this trip's folder (every year). Before trip_folders.sql is run, the trip is its own folder. */
function RecordsButton({ tripId }: { tripId: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [seriesKey, setSeriesKey] = useState<string | null>(null);
  const open = async () => {
    const r = await apiRaw<FolderReply>(`/api/golf-trips/${tripId}/folder`);
    setSeriesKey(r.status === 200 && r.body?.folder ? r.body.folder.id : tripId);
  };
  return <>
    <Pressable accessibilityRole="button" onPress={() => void open()} style={({ pressed }) => [styles.bottomButton, styles.recordsButton, pressed && { opacity: 0.8 }]}>
      <SymbolView name="rosette" size={18} tintColor={colors.page} /><Text style={styles.recordsText}>Records</Text>
    </Pressable>
    <TripRecords visible={seriesKey !== null} seriesKey={seriesKey ?? tripId} onClose={() => setSeriesKey(null)} />
  </>;
}

/**
 * Trip Settings → Penalty Area (owner 2026-12-24, docs/superpowers/specs/2026-12-24-penalty-area-handoff-design.md): the
 * true organizer only. Three buttons near the top: Hand Off Trip, Hand Off and Leave (each pulls up a slide-up of the joined
 * players to pick), and Delete Trip, only when nobody else has joined. The server checks every rule again.
 */
type HandoffReply = { handoff?: { toName: string; leave: boolean } | null };
function PenaltyArea({ trip, profileId, onLeft, onChanged }: { trip: SavedGolfTrip; profileId: string; onLeft: () => void; onChanged: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const tripId = trip.trip.id, name = trip.trip.name;
  const { canDelete, eligible } = penaltyState(trip.members, profileId);
  const avatarOf = (memberId: string) => trip.members.find((m) => m.id === memberId)?.avatarUrl ?? null;
  const [waiting, setWaiting] = useState<{ toName: string; leave: boolean } | null | undefined>(undefined);
  const [picking, setPicking] = useState<"stay" | "leave" | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = async () => {
    const r = await apiRaw<HandoffReply>(`/api/golf-trips/${tripId}/handoff`);
    setWaiting(r.status === 200 ? r.body?.handoff ?? null : null);
  };
  useEffect(() => { void load(); }, [tripId]); // eslint-disable-line react-hooks/exhaustive-deps
  const call = async (path: string, method: "POST" | "DELETE", body?: object) => {
    setBusy(true); setMessage("");
    const r = await apiRaw<{ ok?: boolean; error?: string }>(path, { method, ...(body ? { body } : {}) });
    setBusy(false);
    if (r.status === 200 && r.body?.ok) return true;
    setMessage(r.status === 0 ? "You're offline. Nothing changed." : r.body?.error ?? "That didn't save. Try again.");
    return false;
  };
  const ask = (memberId: string, who: string, leave: boolean) => Alert.alert(`Ask ${who} to take over ${name}?`,
    leave ? `Once ${who} accepts, they run the trip and you leave it.` : `Once ${who} accepts, they run the trip and you stay on it as a player.`,
    [{ text: "Cancel", style: "cancel" }, { text: "Ask", onPress: () => void call(`/api/golf-trips/${tripId}/handoff`, "POST", { memberId, leave }).then(async (ok) => { if (ok) { setPicking(null); await load(); onChanged(); } }) }]);
  // Owner 2026-12-23: Delete retires the trip; the pop-up says what that means.
  const remove = () => Alert.alert(`Delete ${name}?`, "It leaves everyone's Trips page and is saved read-only in each player's Trip Archive, with every score. Nobody can edit it again.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: () => void call(`/api/golf-trips/${tripId}`, "DELETE").then((ok) => { if (ok) onLeft(); }) }]);
  // A hand-off waits for an answer: both hand-off buttons wait with it (one request at a time).
  const handOffOff = busy || waiting === undefined || !!waiting || eligible.length === 0;
  const button = (label: string, onPress: () => void, off: boolean, danger = false) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ disabled: off }} disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.button, danger && { borderColor: colors.errorOnMaroon }, off && { opacity: 0.4 }, pressed && { opacity: 0.72 }]}>
      <Text style={[styles.buttonText, danger && styles.bad]}>{label}</Text>
    </Pressable>
  );
  return <>
    <Text style={[styles.muted, styles.bad]}>Can't be undone.</Text>
    <View style={{ gap: 10 }}>
      {button("Hand Off Trip", () => setPicking("stay"), handOffOff)}
      {button("Hand Off and Leave", () => setPicking("leave"), handOffOff)}
      {button(busy ? "Working…" : "Delete Trip", remove, busy || !canDelete, true)}
    </View>
    {waiting && <View style={styles.kv}>
      <Text style={styles.waitingText}>{waiting.leave ? "Hand off and leave" : "Hand off"}: waiting for {waiting.toName}</Text>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => void call(`/api/golf-trips/${tripId}/handoff`, "DELETE").then(async (ok) => { if (ok) { await load(); onChanged(); } })} hitSlop={8}><Text style={styles.smallText}>Withdraw</Text></Pressable>
    </View>}
    {eligible.length === 0 && <Text style={styles.muted}>Nobody else has joined yet, so there's nobody to hand it to.</Text>}
    {!canDelete && <Text style={styles.muted}>Players are on this trip. Hand it off to keep it going.</Text>}
    {!!message && <Text style={styles.status} accessibilityRole="alert">{message}</Text>}
    {picking && <SlideUp calm onClose={() => setPicking(null)}>
      <View style={{ paddingHorizontal: gutter, gap: 6, paddingBottom: 10 }}>
        <Text style={styles.sheetTitle} accessibilityRole="header">{picking === "leave" ? "Hand Off and Leave" : "Hand Off Trip"}</Text>
        <Text style={styles.muted}>{picking === "leave" ? "Pick who runs the trip. Once they accept, you leave it." : "Pick who runs the trip. Once they accept, you stay on it as a player."}</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 40 }}>
        {eligible.map((p) => <Pressable key={p.memberId} accessibilityRole="button" accessibilityLabel={`Ask ${p.name}`} disabled={busy} onPress={() => ask(p.memberId, p.name, picking === "leave")}
          style={({ pressed }) => [styles.pickRow, pressed && { opacity: 0.72 }]}>
          <Avatar name={p.name} photoUrl={avatarOf(p.memberId)} size={36} />
          <Text style={styles.pickName} numberOfLines={1}>{p.name}</Text>
          <SymbolView name="chevron.right" size={13} tintColor={colors.goldBright} />
        </Pressable>)}
      </ScrollView>
    </SlideUp>}
  </>;
}

function Section({ title, children, right, borderless = false }: { title: string; children: React.ReactNode; right?: React.ReactNode; borderless?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.section, borderless && styles.borderless]} accessibilityLabel={title}>{right ? <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{right}</View> : <Text style={styles.sectionTitle}>{title}</Text>}{children}</View>;
}
/** Trip Settings → Players: Invite friends (spec "Invite friends …", 2026-12-01) in the same box as the other sections. */
function InviteFriendsBox({ children }: { children: React.ReactNode }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.inviteBox}>{children}</View>;
}
function Note({ text }: { text: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles; return <Text style={styles.note}>{text}</Text>; }
function Toggle({ label, note, value, onChange, disabled = false }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={[styles.toggle, disabled && styles.dim]}>
    <View style={{ flex: 1 }}><Text style={styles.toggleLabel}>{label}</Text>{note && <Text style={styles.muted}>{note}</Text>}</View>
    <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: colors.goldBright }} accessibilityLabel={label} />
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  compBoxes: { flexDirection: "row", gap: 12, paddingTop: 4, paddingBottom: 6 },
  restoreGlass: { minHeight: 48, marginTop: 10, marginBottom: 12, borderRadius: radius.control, borderWidth: StyleSheet.hairlineWidth, borderColor: withAlpha(colors.avatarGold, 0.4), overflow: "hidden", alignItems: "center", justifyContent: "center" },
  restoreGlassText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  compBox: { flex: 1 },
  compInside: { minHeight: 76, paddingTop: 7, paddingBottom: 12, paddingHorizontal: 10, alignItems: "center", justifyContent: "space-between" },
  compTitle: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: colors.tripGold },
  compValue: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  compOff: { color: colors.boardInk },
  page: { flex: 1, backgroundColor: colors.page },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, minHeight: 52 },
  back: { width: minTap, height: minTap, justifyContent: "center" },
  backText: { fontFamily: fonts.regular, fontSize: 34, color: colors.cream, marginTop: -4 },
  title: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  status: { paddingHorizontal: gutter, fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  bad: { color: colors.errorOnMaroon },
  heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  // Archive + Records (owner 2026-12-24): no line above; both lifted off the page with a soft shadow.
  bottomButtons: { flexDirection: "row", gap: 10, paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 28 },
  bottomButton: { flex: 1, minHeight: 48, borderRadius: radius.control, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.page, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  // Records: solid gold with its rosette, like the Trip Archive's Records button.
  recordsButton: { flexDirection: "row", gap: 8, backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  recordsText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
  archiveFill: { flex: 1 },
  archiveList: { padding: gutter, gap: 10, paddingBottom: 32 },
  archiveBox: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  archiveBoxText: { flex: 1, minWidth: 0, gap: 2 },
  archiveBoxTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  archiveBoxSmall: { fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  archiveTag: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  archiveButtons: { gap: 10, paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 28, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.avatarGold, 0.25) },
  bottomText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  bottomDanger: { borderColor: colors.errorOnMaroon },
  bottomDangerText: { color: colors.errorOnMaroon },
  // Organizer sections use the same Liquid Glass capsule as the Golf tab's segmented selector.
  tabs: { marginTop: 2, marginBottom: 10 }, // what's under the slider sits a bit lower (owner 2026-12-16)
  tripShareLowered: { marginTop: 14 },
  tripIdentity: { minHeight: 0, alignItems: "stretch", justifyContent: "center", paddingHorizontal: 0, paddingVertical: 0 },
  tripName: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.cream, textAlign: "center", ...spectralCapCenter(24) },
  tripEdition: { marginTop: 4, fontFamily: fonts.semibold, fontSize: 17, color: colors.goldBright, textAlign: "center" },
  tripLocation: { marginTop: 5, fontFamily: fonts.regular, fontSize: 16, color: colors.wizardMuted, textAlign: "center" },
  tripDates: { marginTop: 3, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted, textAlign: "center" },
  tripEdit: { alignSelf: "center", marginBottom: 4, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.card, backgroundColor: colors.wizardFill },
  // Players have no Edit button above it, so the name still moves down a bit for them too.
  tripIdentityLower: { marginTop: 20 },
  detailsPopupBackdrop: { flex: 1, justifyContent: "center", paddingHorizontal: gutter, backgroundColor: colors.sheetBackdrop },
  detailsPopup: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16, gap: 8, borderRadius: radius.sheet, backgroundColor: colors.page, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: withAlpha(colors.cream, 0.14) },
  // The popup's all-caps header (owner 2026-12-31): centered at the top, bigger, with room under it.
  detailsPopupTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: 1.6, color: colors.gold, textAlign: "center", marginBottom: 12 },
  detailsPopupDone: { minHeight: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", backgroundColor: colors.wizardFill },
  detailsPopupDoneText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  tripEditText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  playerSettingsTitle: { marginTop: 16, marginBottom: 4, fontFamily: fonts.bold, fontSize: 20, color: colors.cream, ...spectralCapCenter(20) },
  settingsGroup: { overflow: "hidden", paddingHorizontal: 16, borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  settingsGroupRow: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  settingsGroupLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  saveAttentionWrap: { flexDirection: "row", alignItems: "center", gap: 5 },
  attentionBadge: { minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#e7444e" },
  attentionBadgeText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.white },
  competitionDestinations: { flexDirection: "row", gap: 16, marginBottom: 12 },
  competitionTypeTile: { flex: 1 },
  competitionFeatureCard: { minHeight: 176 },
  competitionFeatureFlat: { overflow: "hidden", borderRadius: radius.sheet, backgroundColor: colors.wizardFill },
  competitionFeatureContent: { flex: 1, padding: 14 },
  competitionFeaturePress: { flex: 1, minHeight: 104, justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  competitionFeatureOn: { backgroundColor: "rgba(227,194,127,0.12)" },
  extras: { gap: 8, marginTop: 16 },
  extrasHeading: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.2, color: colors.boardInk, opacity: 0.7, marginLeft: 4, textTransform: "uppercase" },
  extrasGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  extraBox: { width: "48%", flexGrow: 1, minHeight: 92, padding: 12, justifyContent: "space-between", borderRadius: radius.predict, borderWidth: 2, borderColor: "transparent", backgroundColor: withAlpha(colors.white, 0.07) },
  extraBoxOn: { borderColor: colors.goldBright, backgroundColor: "rgba(227,194,127,0.12)" },
  extraLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  extraNote: { fontFamily: fonts.regular, fontSize: 11, color: colors.goldBright, marginTop: 1 },
  competitionFeatureTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", alignSelf: "stretch" },
  competitionFeatureRing: { borderRadius: 26, borderWidth: 2, borderColor: "transparent" },
  competitionFeatureRingOn: { borderColor: colors.goldBright },
  competitionFeatureTitleOff: { color: colors.wizardMuted },
  competitionCustomize: { marginTop: 12, minHeight: 36, borderRadius: radius.predict, alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth, borderColor: colors.wizardMuted },
  competitionCustomizeOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  competitionCustomizeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  competitionCustomizeTextOn: { color: colors.page },
  competitionFeatureLabel: { gap: 4 },
  competitionFeatureTitle: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: colors.cream },
  competitionFeatureDetail: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  competitionTile: { flex: 1, minHeight: 118, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  competitionIcon: { width: "100%", height: 76, marginBottom: 8 },
  competitionIconContent: { alignItems: "center", justifyContent: "center" },
  competitionTileText: { width: "100%", fontFamily: fonts.semibold, fontSize: 18, lineHeight: 23, color: colors.cream, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { width: "48%", flexGrow: 1, minHeight: 84, padding: 14, justifyContent: "flex-end", borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  section: { gap: 6, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  borderless: { borderBottomWidth: 0 },
  playersOverview: { padding: 16, gap: 8 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.1, color: colors.gold },
  membersHeading: { fontSize: 14 },
  teamNameInput: { fontFamily: fonts.bold, fontSize: 19, color: colors.avatarGold, borderBottomWidth: 1, borderBottomColor: colors.avatarGold, paddingVertical: 2, marginTop: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  inviteBox: { paddingTop: 10 },
  playersHeader: { marginTop: 12 },
  memberCount: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  strong: { fontFamily: fonts.semibold, color: colors.cream },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.boardInk },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 4 },
  kvValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  // Penalty Area's hand-off slide-up (owner 2026-12-24): a title, then one row per joined player.
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.cream, 0.14) },
  pickName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  waitingText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  option: { padding: 10, gap: 2, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.white, 0.08) },
  optionOn: { borderColor: colors.goldBright },
  // Balata Live settings (owner 2026-12-31): the link on top, then Followers.
  liveLink: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  liveLinkText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  followersHead: { flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 2 },
  followersTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  followersCount: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  followerRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12 },
  showMore: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  showMoreText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  optionTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap, paddingVertical: 4 },
  toggleLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  dim: { opacity: 0.45 },
  button: { minHeight: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  buttonText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink, paddingVertical: 6 },
  code: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 1, color: colors.goldBright },
  tripShareBoxes: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 },
  // Same flat look as settingsGroup (the Players … Trip Tutorials box), just shorter.
  tripShareTile: { flex: 1, minWidth: 0, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8, gap: 2, borderRadius: 20, backgroundColor: colors.wizardFill },
  tripShareTileLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.avatarGold },
  tripShareTileAction: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  tripShareTileValue: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  tripShareIconButton: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: colors.tripFill },
  tripShareNote: { flexBasis: "100%", marginTop: -4, fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  tripShareNoteWide: { flexBasis: "100%" },
  member: { gap: 6, paddingVertical: 8 },
  memberLine: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 42 },
  memberYou: { textAlign: "right", paddingHorizontal: 8 },
  memberInfo: { flex: 1, gap: 4 },
  memberTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  memberUsername: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 14, color: colors.boardInk },
  removePill: { minHeight: 24, paddingHorizontal: 8, borderRadius: radius.pill, borderWidth: 1, justifyContent: "center" },
  removePillText: { fontFamily: fonts.semibold, fontSize: 11 },
  dropdown: { alignSelf: "flex-start", borderRadius: 6, borderWidth: 1, borderColor: colors.boardBorder, backgroundColor: withAlpha(colors.black, 0.18), overflow: "hidden" },
  dropdownRow: { paddingVertical: 8, paddingHorizontal: 12 },
  dropdownDivider: { borderTopWidth: 1, borderTopColor: colors.boardBorder },
  dropdownText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  memberName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  badge: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  small: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center" },
  shareInline: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  smallText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  input: { minHeight: 44, paddingHorizontal: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine, color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  inviteLink: { gap: 6, padding: 10, borderRadius: radius.control, borderWidth: 1, borderColor: colors.goldBright },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
