import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { isCustomRef } from "@/lib/platform/golfGps/courseRefs";
import { scheduledPlayInstant } from "@/lib/platform/scheduledPlayTime";
import { ALL_STATS, customCourse, holeRange, nineHoleCourse, type PersonalRoundSetup, type ScoringCourse } from "@/lib/platform/personalRound";
import { allowsDoubles, GAMES, gameDef, hasBonuses, stakeUnit, type GameId } from "@/lib/platform/roundGames";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import {
  buildRoundSetup, dollars, emptyRoundSetupForm, firstName, formatCompetes, handicapValue, playersLabel, roundSetupFormFromPresets, SETUP_PAGES,
  stakeText, startErrorMessage, type RoundSetupForm,
} from "@/lib/platform/roundSetupForm";
import { golfPresetsFrom, type Preferences } from "@/lib/profile/preferences";
import { PageHeader } from "~/components/PageHeader.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { BallMarker } from "~/components/BallMarker.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { GlassSegments } from "~/components/trips/GlassSegments.tsx";
import { HolePicker } from "~/components/setup/HolePicker.tsx";
import { TeamSettings } from "~/components/setup/TeamSettings.tsx";
import { OrderList } from "~/components/setup/OrderList.tsx";
import { StablefordPoints } from "~/components/setup/StablefordPoints.tsx";
import { orderMatters } from "@/lib/platform/roundBoard";
import { useAuth } from "~/lib/auth.tsx";
import { PlayersEditor } from "~/components/setup/PlayersEditor.tsx";
import { StartRoundPage } from "~/components/round/StartRoundPage.tsx";
import { playStartRoundData } from "~/lib/startRoundData.ts";
import { attestPartner, type AttestPair } from "@/lib/platform/playAttest";
import { Wizard, WizardChoices, WizardField, WizardNote } from "~/components/setup/Wizard.tsx";
import { DateRow, holesFrom, Segments, SetupSection, SetupSheet, TeeDropdown, type ScoreType } from "~/components/setup/RoundSetupTop.tsx";
import { ShotgunHolePicker } from "~/components/setup/ShotgunHolePicker.tsx";
import { startChoiceOf, startHoleNote } from "~/lib/startHoleChoice.ts";
import { apiGet, apiJson } from "~/lib/api.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { builtPars, readPhoneRound, savePhoneRound, takePickedCourse, type PhoneRound, type PickedCourse } from "~/lib/roundStore.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import { nudgeMyLiveActivity } from "~/lib/liveActivityNudge.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { SymbolView } from "expo-symbols";
import type { RoundPlayer } from "@/lib/platform/personalRound";
import { personalChannelFrom, useLiveSignal } from "~/lib/liveSignal.ts";
import { checkEveryMs } from "@/lib/platform/liveSignals";

type LobbyPlayer = { profileId: string; name: string; status: string; photo: string | null };
type LobbyReply = { lobby: { id: string; scheduled_at?: string | null; time_zone?: string | null; setup: { form?: RoundSetupForm; pairs?: AttestPair[]; attesting?: boolean }; players: LobbyPlayer[] } | null };

type CourseLoad = { status: "none" } | { status: "loading" } | { status: "ready" } | { status: "error"; message: string };
/** Betting games (Skins, Nassau, Wolf…) are off in Play setup for now (owner 2026-12-06); flip to bring them back. */
const SHOW_GAMES = true;
const HAS_LIQUID_GLASS = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
const withoutGames = (f: RoundSetupForm): RoundSetupForm => ({ ...f, gameId: "", teams: [], greenies: { on: false, value: "" }, longest: { on: false, value: "", holes: null }, closest: { on: false, value: "", holes: null } });
/** Building blocks → Play simulator: start on Round details / Group with this course; Start Round hands the setup back. */
export type PlaySetupSim = { course: ScoringCourse; page: "details" | "group"; onStart: (setup: PersonalRoundSetup) => void;
  /** Pretend friends already in the group (Play simulator: a sample friend to attest with). */
  players?: RoundSetupForm["players"] };

/**
 * Play → Start a round (project_specs.md "Round setup as one settings page + Golf Settings presets", 2026-11-28): one
 * settings page, top to bottom — Course · Tees · Holes · Starting hole · Competition · Stats — and Start round at the
 * bottom. It opens filled in from my Golf Settings presets (☰ menu). Every choice is turned into the round by the shared
 * rules (lib/platform/roundSetupForm.ts), the same ones the website uses. Opened from course search (?ref&name&place).
 */
export default function NewRound() {
  return <NewRoundPage />;
}

/**
 * Round Setup flow (owner 2026-12-06): page 1 is course search (for=play), then this screen's two pages —
 * Round details (course · date · holes · starting hole · score type · tee) → Group (card · stats · players) → Start Round.
 */
export function NewRoundPage({ sim }: { sim?: PlaySetupSim } = {}) {
  useLightStatusBar();
  const params = useLocalSearchParams<{ ref?: string; name?: string; place?: string; inviteId?: string; inviteName?: string; inviteHcp?: string; lobbyId?: string }>();
  const [form, setForm] = useState<RoundSetupForm>(() => ({ ...emptyRoundSetupForm(dayText(new Date())), startHole: 1, scoring: "everyone", statsTracked: { ...ALL_STATS }, ...(sim ? { course: sim.course, players: sim.players ?? [] } : {}) }));
  // The Shotgun pop-up (Starting Hole). Up here with the other state: a hook below the early returns crashes the page.
  const [shotgunOpen, setShotgunOpen] = useState(false);
  const [picked, setPicked] = useState<PickedCourse | null>(sim ? { ref: sim.course.ref, name: sim.course.name, place: sim.course.place } : null);
  const [load, setLoad] = useState<CourseLoad>(sim ? { status: "ready" } : { status: "none" });
  const [page, setPage] = useState<"group" | "start">("group");
  const [settingsTab, setSettingsTab] = useState<"course" | "scoring" | "comp">("course");
  const [timeOpen, setTimeOpen] = useState(false);
  const [keyboardUp, setKeyboardUp] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", () => setKeyboardUp(true));
    const hide = Keyboard.addListener("keyboardWillHide", () => setKeyboardUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  // Attesting (owner 2026-12-07): pairs who attest each other, set with the switches between people on the Group page.
  const [pairs, setPairs] = useState<AttestPair[]>([]);
  // Group Scoring (owner 2026-12-10): Individual (everyone on their own phone) · Scorekeeper (one phone) · Attesting (pairs keep each other's score).
  const [attesting, setAttesting] = useState(false);
  // Whether the server has attesting set up (supabase/shared_round_attest.sql); the simulator always does.
  const [attestReady, setAttestReady] = useState(Boolean(sim));
  // Home / Away / Competition (handicap score type): saved on every player's round.
  const scoreType: ScoreType = "home"; // Score Type removed from setup (owner 2026-12-09); rounds save as Home.
  // My live round with friends (one open round at a time): course, start day, and whether I keep score.
  const [live, setLive] = useState<{ id: string; course: string; startedAt: string; host: boolean } | null>(null);
  const [ending, setEnding] = useState(false);
  const [myName, setMyName] = useState("You");
  const [myPhoto, setMyPhoto] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void apiGet<MyProfileReply>("/api/app/profile").then((reply) => {
      if (live && reply.ok && reply.data?.page?.status === "ok") setMyPhoto(reply.data.page.profile.identity.avatarSrc ?? null);
    });
    return () => { live = false; };
  }, []);
  const [unfinished, setUnfinished] = useState<PhoneRound | null>(null);
  const [starting, setStarting] = useState(false);
  const [lobbyId, setLobbyId] = useState<string | null>(null);
  const [savedTeeAt, setSavedTeeAt] = useState<string | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const lobbyWrites = useRef<Promise<unknown>>(Promise.resolve());
  const lobbyLoaded = useRef(false);
  const [startError, setStartError] = useState<string | null>(null);
  // My Golf Settings presets fill the page in once, unless I've already changed something.
  const touched = useRef(false);
  // The line above Next on Round details: the tee drop-down's list stops there (owner 2026-12-10).
  const set = useCallback((part: Partial<RoundSetupForm>) => { touched.current = true; setForm((current) => ({ ...current, ...part })); }, []);
  // Setup → Order (owner 2026-12-01): me, players and guests in playing order (people added later go to the end).
  const myId = useAuth().session?.user.id ?? "me";
  const [scrollOk, setScrollOk] = useState(true);
  // Round Setup look (owner 2026-12-06): Who's playing and Competition open in slide-ups from chevron rows.
  const [sheet, setSheet] = useState<null | "players" | "competition">(null);
  const [competitionSide, setCompetitionSide] = useState<"individual" | "partners">("individual");
  const orderPeople = useMemo(() => {
    const all = [{ key: myId, name: myName }, ...form.players.flatMap((p) => p.profileId ? [{ key: p.profileId, name: p.name }] : []), ...form.guests.map((g) => ({ key: g.id, name: g.name }))];
    const at = (key: string) => { const i = form.playerOrder?.indexOf(key) ?? -1; return i < 0 ? 100 + all.findIndex((x) => x.key === key) : i; };
    return [...all].sort((a, b) => at(a.key) - at(b.key));
  }, [myId, myName, form.players, form.guests, form.playerOrder]);
  const built = useMemo(() => buildRoundSetup(SHOW_GAMES ? form : withoutGames(form)), [form]);

  // Answers arrive as "invites" on my secret channel (docs/architecture/scaling.md); the timer is the backup.
  const [lobbyChannel, setLobbyChannel] = useState<string | null>(null);
  const lobbyAgain = useRef<(() => void) | null>(null);
  const lobbyEvery = checkEveryMs(useLiveSignal(useMemo(() => lobbyChannel ? { channel: lobbyChannel, event: "invites" as const } : null, [lobbyChannel]), () => lobbyAgain.current?.()), 10_000);
  // Restore the host's open setup and refresh responses while this screen is open.
  useEffect(() => {
    if (sim) return;
    let active = true;
    const loadLobby = async () => {
      const reply = await apiJson<LobbyReply & { signalChannel?: unknown }>(`/api/app/play-lobby${params.lobbyId ? `?id=${encodeURIComponent(params.lobbyId)}` : ""}`);
      if (!active || !reply.ok) return;
      setLobbyChannel(personalChannelFrom(reply.body.signalChannel));
      const lobby = reply.body.lobby;
      if (!lobbyLoaded.current) {
        lobbyLoaded.current = true;
        if (lobby?.setup.form && !touched.current) {
          const saved = { ...lobby.setup.form, scheduledAt: lobby.scheduled_at ?? null, scheduleTimeZone: lobby.time_zone ?? null };
          setForm(saved);
          setPairs(lobby.setup.pairs ?? []);
          setAttesting(lobby.setup.attesting === true);
          if (saved.course) { setPicked({ ref: saved.course.ref, name: saved.course.name, place: saved.course.place }); setLoad({ status: "ready" }); }
          touched.current = true;
        }
      }
      if (!lobby) return;
      setLobbyId(lobby.id);
      setSavedTeeAt(lobby.scheduled_at ?? null);
      setLobbyPlayers(lobby.players);
      setForm(current => {
        const active = lobby.players.filter(p => p.status === "invited" || p.status === "joined");
        const players = active.map(p => current.players.find(old => old.profileId === p.profileId) ?? { profileId: p.profileId, name: p.name, handicap: null });
        return players.length === current.players.length && players.every((p, i) => p.profileId === current.players[i]?.profileId) ? current : { ...current, players, teams: [] };
      });
    };
    lobbyAgain.current = () => void loadLobby();
    void loadLobby();
    const timer = setInterval(() => void loadLobby(), lobbyEvery);
    return () => { active = false; lobbyAgain.current = null; clearInterval(timer); };
  }, [sim, params.lobbyId, lobbyEvery]);

  // Writes are serialized so a slower earlier setup cannot overwrite a later choice.
  const saveLobby = (next: RoundSetupForm) => {
    const write = lobbyWrites.current.then(() => apiJson<{ id: string }>("/api/app/play-lobby", { method: "POST", body: { action: "save", ...(lobbyId ? { id: lobbyId } : {}), setup: { form: next, pairs, attesting } } }));
    lobbyWrites.current = write;
    return write;
  };
  useEffect(() => {
    if (!lobbyId || sim || starting) return;
    if ((form.scheduledAt ?? null) !== savedTeeAt) return;
    const timer = setTimeout(() => { void saveLobby(form); }, 500);
    return () => clearTimeout(timer);
  }, [form, lobbyId, sim, starting, pairs, attesting, savedTeeAt]);

  async function saveScheduled() {
    if (sim) { showToast("Scheduled rounds require a signed-in account."); return; }
    if (!lobbyLoaded.current) { showToast("Could not load your setups. Check your connection and try again."); return; }
    if (params.lobbyId && !lobbyId) { showToast("Could not load the round. Return to Play and try opening it again."); return; }
    const scheduledAt = form.scheduledAt ?? null;
    if (scheduledAt && (!Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())) { showToast("Choose a future time: a tee time in the future, or Now."); return; }
    if (!built.setup || !fits) { showToast("Finish your setup: choose a course and a competition that fits your group."); return; }
    setStarting(true);
    await lobbyWrites.current;
    let targetId = lobbyId;
    if (!targetId && scheduledAt) {
      const draft = await saveLobby(form);
      if (!draft.ok) { setStarting(false); showToast(`Could not save the round. ${draft.error}`); return; }
      targetId = draft.body.id;
      setLobbyId(targetId);
    }
    if (!targetId) { setStarting(false); showToast("Could not save the round. Please try again."); return; }
    const body = scheduledAt
      ? { action: "schedule", id: targetId, setup: { form, pairs, attesting }, scheduledAt, timeZone: form.scheduleTimeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone }
      : { action: "unschedule", id: targetId, setup: { form, pairs, attesting } };
    const reply = await apiJson<{ id: string }>("/api/app/play-lobby", { method: "POST", body });
    setStarting(false);
    if (!reply.ok) { showToast(`Could not save the round. ${reply.error}`); return; }
    setLobbyId(reply.body.id); setSavedTeeAt(scheduledAt); router.back();
  }

  async function invitePlayer(player: RoundPlayer): Promise<boolean> {
    if (sim) return true;
    if (!player.profileId) return false;
    if (!lobbyLoaded.current) { showToast("Couldn't load your setups. Check your connection and try again."); return false; }
    if (params.lobbyId && !lobbyId) { showToast("Couldn't load the round. Return to Play and try opening it again."); return false; }
    if (savedTeeAt && (form.scheduledAt ?? null) !== savedTeeAt) { showToast("Save the updated tee time before inviting another player."); return false; }
    const saved = await saveLobby(form);
    if (!saved.ok) { showToast(`Couldn't send the invite. ${saved.error}`); return false; }
    setLobbyId(saved.body.id);
    const sent = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "invite", id: saved.body.id, profileId: player.profileId } });
    if (!sent.ok) { showToast(`Couldn't send the invite. ${sent.error}`); return false; }
    setLobbyPlayers(current => [...current.filter(p => p.profileId !== player.profileId), { profileId: player.profileId!, name: player.name, status: "invited", photo: null }]);
    return true;
  }

  useEffect(() => {
    let live = true;
    apiGet<{ preferences: Preferences | null; name?: string | null }>("/api/app/profile?view=settings").then((reply) => {
      if (live && reply.ok && reply.data.name) setMyName(reply.data.name);
      const prefs = reply.ok ? reply.data.preferences : null;
      if (!live || !prefs) return;
      if (touched.current) return;
      setForm((current) => {
        const preset = roundSetupFormFromPresets(current.datePlayed, golfPresetsFrom(prefs.golf));
        // Keep anyone already added (Invite → Play round from a profile).
        // No usual tees any more (owner 2026-12-10): the tee isn't pre-picked from settings.
        return { ...preset, course: current.course, tee: current.tee, scoring: current.scoring ?? "everyone",
          ...(nineHoleCourse(current.course) ? { holes: "front" as const, startHole: 1 as const } : {}),
          ...(current.players.length ? { players: current.players, teams: [] } : {}) };
      });
    });
    return () => { live = false; };
  }, []);

  /** A course was picked: load its scorecard (a course added by hand is built while playing). */
  const pick = useCallback(async (next: PickedCourse) => {
    setPicked(next);
    // A new course keeps my choices, but hole picks for side games start over.
    setForm((current) => ({ ...current, course: null, tee: 0, longest: { ...current.longest, holes: null }, closest: { ...current.closest, holes: null } }));
    if (isCustomRef(next.ref)) {
      const course = customCourse(next.ref, next.name, next.place, await builtPars(next.ref));
      setForm((current) => ({ ...current, course }));
      setLoad({ status: "ready" });
      return;
    }
    setLoad({ status: "loading" });
    const reply = await apiJson<{ course?: ScoringCourse }>(`/api/rounds/course/${encodeURIComponent(next.ref)}`);
    if (reply.ok && reply.body.course) {
      const course = reply.body.course;
      // A 9-hole course: holes 1–9 only (owner 2026-12-09).
      setForm((current) => ({ ...current, course, tee: 0, ...(nineHoleCourse(course) ? { holes: "front" as const, startHole: 1 as const } : {}) }));
      setLoad({ status: "ready" });
      return;
    }
    setLoad({ status: "error", message: !reply.ok && reply.code === "no_scorecard" ? "This course doesn't have a scorecard on file yet." : !reply.ok && !reply.code ? "Couldn't reach the course. Check your connection." : "Couldn't load this course's scorecard right now." });
  }, []);

  // The course from Play home's search, once.
  useEffect(() => {
    if (params.ref && params.name) void pick({ ref: params.ref, name: params.name, place: params.place ?? "" });
  }, [params.ref, params.name, params.place, pick]);

  // Invite → Play round on someone's profile (owner 2026-11-30): they start in Who's playing.
  useEffect(() => {
    const { inviteId, inviteName, inviteHcp } = params;
    if (!inviteId || !inviteName) return;
    const handicap = inviteHcp ? Number(inviteHcp) : NaN;
    setForm((current) => current.players.some((p) => p.profileId === inviteId) ? current
      : { ...current, players: [...current.players, { profileId: inviteId, name: inviteName, handicap: Number.isFinite(handicap) ? handicap : null }], teams: [] });
  }, [params.inviteId, params.inviteName, params.inviteHcp]);

  // Back from "Change" course search with a new pick.
  useFocusEffect(useCallback(() => {
    const next = takePickedCourse();
    if (next) void pick(next);
  }, [pick]));

  // A live round with friends (offer to rejoin) or an unfinished round kept on this phone (ask before starting over).
  const findLive = useCallback(async () => {
    const mine = await apiJson<{ id?: string | null; attestReady?: boolean }>("/api/rounds/shared");
    setAttestReady(mine.ok && mine.body.attestReady === true);
    if (!mine.ok || !mine.body.id) { setLive(null); return; }
    const id = mine.body.id;
    const reply = await apiJson<{ round?: SharedRound; me?: string }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    const round = reply.ok ? reply.body.round : undefined, me = reply.ok ? reply.body.me : undefined;
    setLive({ id, course: courseDisplayName(round?.setup.course.name) || "Your round", startedAt: round?.startedAt ?? "", host: !!round && round.host === me });
  }, []);
  useEffect(() => {
    if (sim) return; // the simulator never looks for (or rejoins) a real round
    let mounted = true;
    void findLive();
    readPhoneRound().then((round) => { if (mounted && round) setUnfinished(round); });
    return () => { mounted = false; };
  }, [findLive, sim]);

  /** Delete (scorekeeper) or leave (friend's round) my live round, then look again: older test rounds show one by one. */
  function endLive() {
    if (!live) return;
    const action = live.host ? "delete" : "leave";
    Alert.alert(live.host ? "Delete This Round?" : "Leave This Round?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: live.host ? "Delete" : "Leave", style: "destructive", onPress: async () => {
        setEnding(true);
        const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(live.id)}`, { method: "POST", body: { action } });
        if (reply.ok) await findLive();
        setEnding(false);
        if (!reply.ok) showToast(`Couldn't ${action} the round. ${reply.error || "Try again."}`);
      } },
    ]);
  }

  /** The round as it will start (also what the Start Round page shows). */
  function finalSetup(): PersonalRoundSetup | null {
    if (!built.setup) return null;
    // Stats On / Off on the Group page (owner 2026-12-06): on = every player can enter putts / fairways / greens / penalties.
    // Attest pairs (only people still in the group) make it an Everyone round: each player enters their own score.
    return { ...built.setup, ...(form.scheduledAt ? { datePlayed: dayText(new Date()) } : {}), stats: form.stats, playerStats: form.stats, statsTracked: undefined, scoreType,
      ...(livePairs.length ? { attestPairs: livePairs, scoring: "everyone" as const } : {}) };
  }

  async function start() {
    if (params.lobbyId && !lobbyId) { showToast("Couldn't load the round. Return to Play and try opening it again."); return; }
    const setup = finalSetup();
    if (!setup) return;
    setStarting(true);
    setStartError(null);
    // Every round starts in the database, so there's always a code to share and friends can join any time.
    if (sim) { setStarting(false); sim.onStart(setup); return; }
    await lobbyWrites.current;
    const reply = lobbyId
      ? await apiJson<{ id?: string }>("/api/app/play-lobby", { method: "POST", body: { action: "start", id: lobbyId, setup } })
      : await apiJson<{ id?: string }>("/api/rounds/shared", { method: "POST", body: { setup, invites: form.players.flatMap((p) => p.profileId ? [p.profileId] : []) } });
    setStarting(false);
    if (reply.ok && reply.body.id) {
      nudgeMyLiveActivity();
      // I already saw You're Scoring For here, so the round screen doesn't show it again.
      // I started from the Start Round page here, so the round screen doesn't show it again.
      await AsyncStorage.setItem(`balata-start-round:${reply.body.id}:${myId}`, "1").catch(() => {});
      router.replace({ pathname: "/rounds/[id]", params: { id: reply.body.id } });
      return;
    }
    // Rounds with friends not set up in this database yet: a round on my own still works (kept on this phone).
    if (!reply.ok && reply.code === "not_installed" && !form.players.length && !form.guests.length) {
      await savePhoneRound({ setup, startedAt: new Date().toISOString() });
      router.replace({ pathname: "/rounds/[id]", params: { id: "phone" } });
      return;
    }
    // A round opened meanwhile (another phone, an invite): show the Round in progress screen.
    if (!reply.ok && /already in a round/.test(reply.error)) { void findLive(); return; }
    // Same wording as the website (startErrorMessage); "signed_out" shows the sign-in note.
    setStartError(reply.ok ? startErrorMessage(undefined, undefined) : startErrorMessage(reply.code ?? "offline", reply.code === null ? undefined : reply.error));
  }

  const { course } = form;
  const { def, fits, size, names, teamOf, longestHoles, closestHoles } = built;
  /** Holes: 18 or 9; a 9-hole round picks Front or Back (the starting hole follows the nine). */
  const setHoles = (holes: RoundSetupForm["holes"]) => set({ holes, longest: { ...form.longest, holes: null }, closest: { ...form.closest, holes: null } });

  if (live) {
    return (
      <Wizard step={0} steps={SETUP_PAGES.length} title="Round In Progress" onBack={() => router.back()} nextLabel="Go To My Round"
        onNext={() => router.replace({ pathname: "/rounds/[id]", params: { id: live.id } })}>
        <WizardNote>{live.startedAt ? `${live.course} · ${new Date(live.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : live.course}</WizardNote>
        <Pressable accessibilityRole="button" disabled={ending} style={styles.textButton} onPress={endLive}>
          <Text style={styles.textButtonText}>{ending ? "Working…" : live.host ? "Delete It And Start New" : "Leave It And Start New"}</Text>
        </Pressable>
      </Wizard>
    );
  }

  if (unfinished && !params.ref) {
    return (
      <Wizard step={0} steps={SETUP_PAGES.length} title="Unfinished Round" onBack={() => router.back()} nextLabel="Pick Up Where I Left Off"
        onNext={() => router.replace({ pathname: "/rounds/[id]", params: { id: "phone" } })}>
        <WizardNote>{courseDisplayName(unfinished.setup.course.name)} · started {new Date(unfinished.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</WizardNote>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => Alert.alert("Start a new round?", "The unfinished round will be deleted.", [
          { text: "Cancel", style: "cancel" },
          { text: "Start New", style: "destructive", onPress: () => { void savePhoneRound(null).then(() => setUnfinished(null)).catch(() => showToast("Couldn't delete the round. Check device storage and try again.")); } },
        ])}>
          <Text style={styles.textButtonText}>Start A New Round</Text>
        </Pressable>
      </Wizard>
    );
  }

  const tee = course && !course.custom && course.tees.length ? form.tee : null;
  // Attest switches sit between people with the app, in list order (me, then invited players; never guests).
  const appPeople = [{ key: myId, name: myName }, ...form.players.flatMap((p) => p.profileId ? [{ key: p.profileId, name: p.name }] : [])];
  const livePairs = pairs.filter(([a, b]) => appPeople.some((x) => x.key === a) && appPeople.some((x) => x.key === b));
  const inPair = (key: string) => livePairs.some((pair) => pair.includes(key));
  const myPartnerKey = attestPartner({ attestPairs: livePairs }, myId);
  const myPartner = myPartnerKey ? appPeople.find((x) => x.key === myPartnerKey) ?? null : null;
  const attestSwitch = (who: { key: string; name: string }) => {
    const at = appPeople.findIndex((x) => x.key === who.key);
    if (at <= 0) return null; // a guest (or me): no switch
    const prev = appPeople[at - 1];
    const on = livePairs.some(([a, b]) => (a === prev.key && b === who.key) || (a === who.key && b === prev.key));
    const busy = !on && (inPair(prev.key) || inPair(who.key));
    const first = (name: string) => name.trim().split(/\s+/)[0] || name;
    return (
      <PillToggle tone="dark" label={`Attest: ${first(prev.name)} & ${first(who.name)}`} value={on} disabled={!attestReady || busy}
        note={!attestReady ? "Coming soon" : on ? "You keep each other's score" : busy ? "Already attesting with someone" : null}
        onChange={(next) => {
          setPairs(next ? [...livePairs, [prev.key, who.key]] : livePairs.filter(([a, b]) => !((a === prev.key && b === who.key) || (a === who.key && b === prev.key))));
          if (next) set({ scoring: "everyone" });
        }} />
    );
  };
  // Individual is the default (owner 2026-12-10); Scorekeeper only when picked.
  const groupScoring: "individual" | "keeper" | "attest" = attesting ? "attest" : form.scoring === "keeper" ? "keeper" : "individual";
  const pickGroupScoring = (mode: typeof groupScoring) => {
    setAttesting(mode === "attest");
    if (mode !== "attest") setPairs([]);
    set({ scoring: mode === "keeper" ? "keeper" : "everyone" });
  };
  const holesCount = form.holes === "18" ? "18" : "9";
  const startShown: 1 | 10 = form.holes === "18" ? (form.startHole === 10 ? 10 : 1) : form.holes === "back" ? 10 : 1;
  const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const courseNotes = (
    <>
      {load.status === "loading" && <View style={styles.loading}><ActivityIndicator color={colors.goldBright} /><WizardNote>Loading The Scorecard…</WizardNote></View>}
      {picked && load.status === "error" && (
        <>
          <WizardNote>{load.message}</WizardNote>
          <Pressable accessibilityRole="button" style={styles.buildButton} onPress={async () => { const built = customCourse(picked.ref, picked.name, picked.place, await builtPars(picked.ref)); setForm((current) => ({ ...current, course: built })); setLoad({ status: "ready" }); }}>
            <Text style={styles.buildText}>Build The Scorecard As I Play</Text>
          </Pressable>
        </>
      )}
    </>
  );

  // Group → Next → the Start Round page (owner 2026-12-07): what I'm playing, my round, my card (+ who I'm marking) → Start Round.
  const startSetup = page === "start" ? finalSetup() : null;
  if (page === "start" && startSetup) {
    return <StartRoundPage busy={starting} onBack={() => setPage("group")} onStart={() => void start()}
      problem={startError === "signed_out" ? "Sign in again to start a round." : startError}
      data={playStartRoundData({ setup: startSetup, me: { id: myId, name: myName, photo: myPhoto, host: true }, partner: myPartner ? { id: myPartner.key, name: myPartner.name } : null })} />;
  }

  /** Game sheet → Save: every bet amount that's showing must be filled in (owner 2026-12-09). */
  function saveGame() {
    const missing: string[] = [];
    const blank = (v: string | undefined) => !v || dollars(v) === 0;
    if (def) {
      const bet = !def.teamFormat || formatCompetes(def.id, size, form.oneTeam);
      if (def.id === "nassau") { if (blank(form.nassau[0])) missing.push("$ Per 9"); if (blank(form.nassau[2])) missing.push("$ Per Match"); }
      else if (def.id === "bbb") { if (form.nassau.some(blank)) missing.push("Bingo / Bango / Bongo $"); }
      else if (bet && blank(form.stake)) missing.push("Bet $");
    }
    if (form.greenies.on && blank(form.greenies.value)) missing.push("$ Per Greenie");
    if (form.longest.on && blank(form.longest.value)) missing.push("$ Per Longest Drive");
    if (form.closest.on && blank(form.closest.value)) missing.push("$ Per Closest To The Pin");
    if (missing.length) { Alert.alert("Missing Info", missing.join("\n"), [{ text: "Go Back" }]); return; }
    tap();
    setSheet(null);
  }

  // Page 3 · Group (owner 2026-12-10): me + empty slots · Group Scoring · Stats · Comments & Reactions · Game · Next.
  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <PageHeader title="Play Setup" back tone="dark" onBack={() => router.back()} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <LiftedBox outline="none" style={styles.lobby} contentStyle={styles.lobbyContent}>
          {/* The course sits at the top of the box, name over location; tap to change it (owner 2026-12-23). */}
          <Pressable accessibilityRole="button" accessibilityLabel={picked ? `Course: ${picked.name}. Change` : "Search for a course"} onPress={() => { if (!sim) { tap(); router.push({ pathname: "/courses/search", params: { for: "setup" } }); } }} style={({ pressed }) => [styles.boxCourse, pressed && styles.settingsTabPressed]}>
            <Text style={[styles.boxCourseName, !picked && styles.boxCourseLink]} numberOfLines={1}>{picked ? courseDisplayName(picked.name) : "Search For A Course"}</Text>
            {picked?.place ? <Text style={styles.pickedPlace} numberOfLines={1}>{picked.place}</Text> : null}
          </Pressable>
          <Text style={styles.playerCount} accessibilityLabel={`${size} of 5 players`}>{size}/5</Text>

          <PlayersEditor tees={course && !course.custom && course.tees.length ? course.tees : undefined} myTee={form.tee} onMyTee={(t) => set({ tee: t })} myName={myName} myPhoto={myPhoto} hostNote={form.scoring === "keeper" ? "Scorekeeper" : "Host"} players={form.players} guests={form.guests} invitePlayer={invitePlayer} invitationStatus={Object.fromEntries(lobbyPlayers.map(p => [p.profileId, { status: p.status, photo: p.photo }]))} onPlayers={(players) => { const removed = form.players.filter(p => p.profileId && !players.some(next => next.profileId === p.profileId)); if (lobbyId && removed.length) { void (async () => { for (const player of removed) { const result = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "remove", id: lobbyId, profileId: player.profileId } }); if (!result.ok) { showToast(`Couldn't remove the player. ${result.error}`); return; } } set({ players, teams: [] }); })(); } else set({ players, teams: [] }); }} onGuests={(guests) => set({ guests, teams: [] })}
            beforePlayer={attesting ? attestSwitch : undefined} {...(def ? { max: Math.max(...def.players), maxNote: `${def.name}: up to ${Math.max(...def.players)} players` } : {})} />
          <View style={styles.settingsTabs} accessibilityRole="tablist">{([['course', 'Course'], ['scoring', 'Scoring'], ['comp', 'Comp']] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: settingsTab === key }} onPress={() => { if (settingsTab !== key) { tap(); setSettingsTab(key); } }} style={({ pressed }) => [styles.settingsTab, settingsTab === key && styles.settingsTabActive, pressed && styles.settingsTabPressed]}>{settingsTab === key && HAS_LIQUID_GLASS && <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme="dark" style={styles.settingsTabGlass} />}<Text style={[styles.settingsTabText, settingsTab === key && styles.settingsTabTextActive]}>{label}</Text>{settingsTab === key && <Svg pointerEvents="none" style={styles.settingsTabGlow} viewBox="0 0 100 20" preserveAspectRatio="none"><Defs><RadialGradient id="tabGlow" cx="50%" cy="100%" rx="50%" ry="100%"><Stop offset="0" stopColor={colors.goldBright} stopOpacity={0.4} /><Stop offset="1" stopColor={colors.goldBright} stopOpacity={0} /></RadialGradient></Defs><Ellipse cx="50" cy="20" rx="50" ry="20" fill="url(#tabGlow)" /></Svg>}</Pressable>)}</View>
        </LiftedBox>
        <ScrollView style={styles.flex} contentContainerStyle={styles.groupPage} keyboardShouldPersistTaps="handled" bounces={false}>
          <View style={settingsTab !== "course" && styles.hiddenSetting}>
            <View style={styles.notes}>{courseNotes}</View>
            <DateRow value={dayDate(form.datePlayed)} allowFuture onChange={(date) => {
              const day = dayText(date);
              if (form.scheduledAt || day !== dayText(new Date())) {
                const chosen = form.scheduledAt ? new Date(form.scheduledAt) : new Date(Date.now() + 60 * 60_000);
                const clock = `${String(chosen.getHours()).padStart(2, "0")}:${String(chosen.getMinutes()).padStart(2, "0")}`;
                const scheduledAt = scheduledPlayInstant(day, clock);
                if (!scheduledAt) { showToast("Choose another time. That local time doesn't exist on this date."); return; }
                set({ datePlayed: day, scheduledAt, scheduleTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
              } else set({ datePlayed: day });
            }} right={<Pressable accessibilityRole="button" accessibilityLabel={form.scheduledAt ? "Change tee time" : "Choose tee time, currently Now"} onPress={event => { event.stopPropagation(); setTimeOpen(true); }} style={styles.teeTimeButton}><Text style={styles.teeTimeText}>{form.scheduledAt ? new Date(form.scheduledAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "Now"}</Text></Pressable>} />
            {timeOpen && <SetupSheet title="Tee Time" onClose={() => setTimeOpen(false)}>
              <WizardNote>{`Changes use this device's time zone (${Intl.DateTimeFormat().resolvedOptions().timeZone}).`}</WizardNote>
              <Pressable accessibilityRole="button" onPress={() => { set({ datePlayed: dayText(new Date()), scheduledAt: null, scheduleTimeZone: null }); setTimeOpen(false); }} style={styles.teeNow}><Text style={styles.teeTimeText}>Now</Text></Pressable>
              <DateTimePicker value={form.scheduledAt ? new Date(form.scheduledAt) : new Date(Date.now() + 60 * 60_000)} mode="time" display={Platform.OS === "ios" ? "spinner" : "default"} themeVariant="dark" onChange={(event, value) => {
                if (value && event.type !== "dismissed") { const clock = `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`; const scheduledAt = scheduledPlayInstant(form.datePlayed, clock); if (!scheduledAt) { showToast("Choose another time. That local time doesn't exist on this date."); return; } set({ scheduledAt, scheduleTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }); }
                if (Platform.OS !== "ios") setTimeOpen(false);
              }} />
            </SetupSheet>}
            {/* Tee right under the date, as a drop-down (owner 2026-12-10); a built scorecard keeps its rating / slope boxes here. */}
            {course && !course.custom && course.tees.length > 0 && <TeeDropdown course={course} teeIndex={tee} onTee={(t) => set({ tee: t })} />}
            {course?.custom && <SetupSection title="Tee">
              <WizardNote>{course.par.some((p) => p !== 4) ? "Pars from your last round here. " : "Every hole starts at par 4. "}Tap Par on the scoring screen to change a hole.</WizardNote>
              <View style={styles.twoUp}>
                <View style={styles.flex}><WizardField label="Course Rating" value={form.rating} onChange={(rating) => set({ rating })} placeholder="e.g. 71.2" keyboard="decimal-pad" /></View>
                <View style={styles.flex}><WizardField label="Slope" value={form.slope} onChange={(slope) => set({ slope })} placeholder="e.g. 125" keyboard="number-pad" /></View>
              </View>
            </SetupSection>}
            {course && (
              <>
                <SetupSection title="Holes">
                  <Segments label="Holes" value={holesCount} options={nineHoleCourse(course) ? [{ value: "9", label: "9" }] : [{ value: "18", label: "18" }, { value: "9", label: "9" }, { value: "partial", label: "10–17", soon: true }]}
                    onChange={(count) => { if (count === "18") { set({ startHole: startShown }); setHoles("18"); } else if (count === "9") setHoles(holesFrom("9", startShown)); }} />
                </SetupSection>
                {!nineHoleCourse(course) && <SetupSection title="Starting Hole">
                  {/* 18 holes: Hole 1, Hole 10 or Shotgun (any hole, owner 2026-12-30). 9 holes: 1 = front nine, 10 = back nine. */}
                  {form.holes === "18"
                    ? <Segments label="Starting Hole" value={startChoiceOf(form.startHole)}
                        options={[{ value: "1", label: "Hole 1" }, { value: "10", label: "Hole 10" }, { value: "shotgun", label: startChoiceOf(form.startHole) === "shotgun" ? `Shotgun ${form.startHole}` : "Shotgun" }]}
                        onChange={(choice) => { if (choice === "shotgun") setShotgunOpen(true); else set({ startHole: choice === "10" ? 10 : 1 }); }} />
                    : <Segments label="Starting Hole" value={startShown} options={[{ value: 1, label: "Hole 1" }, { value: 10, label: "Hole 10" }]}
                        onChange={(start) => setHoles(holesFrom("9", start))} />}
                  {form.holes === "18" && startHoleNote(form.startHole) && <WizardNote>{startHoleNote(form.startHole)}</WizardNote>}
                  <ShotgunHolePicker visible={shotgunOpen} hole={form.startHole} onClose={() => setShotgunOpen(false)} onDone={(hole) => { set({ startHole: hole }); setShotgunOpen(false); }} />
                </SetupSection>}
              </>
            )}
          </View>
          <View style={settingsTab !== "scoring" && styles.hiddenSetting}>
            <Text style={styles.settingsHeading}>Scoring</Text>
          <SetupSection title="Group Scoring" style={styles.groupGap}>
            <Segments label="Group Scoring" value={groupScoring} onChange={pickGroupScoring}
              options={[{ value: "individual", label: "Individual" }, { value: "keeper", label: "Scorekeeper" }, { value: "attest", label: "Attesting", soon: !attestReady }]} />
          </SetupSection>
          <SetupSection style={styles.groupGap}>
            <PillToggle tone="dark" label="Stats" note="Putts, Fairways, Greens, Penalties" value={form.stats} onChange={(stats) => set({ stats })} />
          </SetupSection>
          {/* Owner 2026-12-29: off by default; on = the scorecard's top-left button opens the shot map (GPS-ready courses). */}
          <SetupSection style={styles.groupGap}>
            <PillToggle tone="dark" label="GPS Scoring" note="Drop Your Shots On The Map" value={form.gpsScoring === true} onChange={(gpsScoring) => set({ gpsScoring })} />
          </SetupSection>
          {/* No Count Toward Handicap switch (owner 2026-12-10): every round counts; team formats never do. */}
          {/* Owner 2026-12-07: from Golf Settings, change it for this round. */}
          <SetupSection style={styles.groupTight}>
            <PillToggle tone="dark" label="Comments & Reactions" note="People watching can react and comment" value={form.engagement !== false} onChange={(engagement) => set({ engagement })} />
          </SetupSection>
          </View>
          <View style={[styles.compTab, settingsTab !== "comp" && styles.hiddenSetting]}>
          {SHOW_GAMES && !(def || form.greenies.on || form.longest.on || form.closest.on) && <Pressable accessibilityRole="button" onPress={() => { tap(); setCompetitionSide(form.gameId && (gameDef(form.gameId).teams && !(size === 2 && (form.gameId === "match" || form.gameId === "nassau" || form.gameId === "balata_press")) || form.gameId === "sixes") ? "partners" : "individual"); setSheet("competition"); }} style={styles.compEntry}><View style={styles.addGame}><SymbolView name="plus.circle.fill" size={22} tintColor={colors.goldBright} /><Text style={styles.compEntryText}>Add Game</Text></View><Text style={styles.compEntryArrow}>›</Text></Pressable>}
          {SHOW_GAMES && (def || form.greenies.on || form.longest.on || form.closest.on) && <Pressable accessibilityRole="button" onPress={() => { tap(); setCompetitionSide(def && (def.teams && !(size === 2 && (def.id === "match" || def.id === "nassau" || def.id === "balata_press")) || def.id === "sixes") ? "partners" : "individual"); setSheet("competition"); }} style={styles.compEntry}><Text style={styles.compEntryText}>{def?.name ?? "Side Games"}</Text><Text style={styles.compEntryArrow}>›</Text></Pressable>}
          {SHOW_GAMES && def && !fits && <View style={styles.notes}><WizardNote tone="warn">{def.name} needs {playersLabel(def.players)}</WizardNote></View>}

          </View>

          {/* Games (Skins, Nassau, Wolf…) are off in Play setup for now (owner 2026-12-06); kept here to bring back. */}
          {SHOW_GAMES && sheet === "competition" && (
            <SetupSheet title="Competition" onClose={() => setSheet(null)} scrollEnabled={scrollOk}>
              <View style={styles.group}>
              <Text style={styles.label}>Play As</Text>
              <GlassSegments label="Play as" value={competitionSide} onPress={setCompetitionSide} items={[{ id: "individual", text: "Individual" }, { id: "partners", text: "Partners" }]} style={styles.compSegments} />
              <Text style={styles.label}>Game Type</Text>
              <GamePicker inline includeBalataPress gameId={form.gameId} hide={[...GAMES, gameDef("balata_press")].filter(game => game.id !== form.gameId && (game.id === "snake" || (competitionSide === "individual" ? (game.teams && (!(game.id === "match" || game.id === "nassau" || game.id === "balata_press") || size === 4)) || game.id === "sixes" || game.id === "wolf" : (!game.teams && game.id !== "sixes" && game.id !== "wolf") || ((game.id === "match" || game.id === "nassau" || game.id === "balata_press") && size === 2)))).map(game => game.id)} onPick={(gameId) => set({ gameId, teams: [], sixesPairs: undefined, ...(gameId !== form.gameId && (gameId === "bbb" || form.gameId === "bbb") ? { nassau: ["", "", ""] as [string, string, string] } : {}), ...(orderMatters(gameId) ? {} : { playerOrder: undefined }) })} />
              {def && !fits && <WizardNote tone="warn">{def.name} needs {playersLabel(def.players)}</WizardNote>}
              {def?.id === "balata_press" && <WizardNote>Win a hole: bank 1 point or press for its stroke margin. Win the next hole to claim the margin; tie for zero, or lose and the other side gets 1 point. In pairs, best ball wins; compare the winning best score with the other team worst score for the press. Gross scores only. Play every hole; the last hole is banked.</WizardNote>}
              {/* Game rules that aren't team or bet (owner 2026-12-01): Wolf's last holes, handicaps. */}
              {(def?.id === "scramble" || def?.id === "shamble") && size === 4 && (
                <>
                  <WizardChoices label="Teams" value={form.oneTeam ? "one" : "two"} options={[["two", "2 v 2"], ["one", "One Team"]]} onChange={(v) => set({ oneTeam: v === "one" })} />
                  {!form.oneTeam && <><Text style={styles.label}>Winner By</Text><GlassSegments label="Winner by" value={form.formatMatch ? "match" : "stroke"} items={[{ id: "match", text: "Match Play" }, { id: "stroke", text: "Stroke Play" }]} onPress={(v) => set({ formatMatch: v === "match" })} style={styles.compSegments} /></>}
                </>
              )}
              {def?.id === "snake" && (
                <>
                  <WizardChoices label="Tracking" value={form.snakeFromStats ? "stats" : "manual"} options={[["manual", "Manual"], ["stats", "From Stats"]]} onChange={(v) => set({ snakeFromStats: v === "stats" })} />
                  {form.snakeFromStats && <WizardNote>Uses each player&apos;s putts. Guests don&apos;t count.</WizardNote>}
                </>
              )}
              {def?.id === "nassau" && (
                <><Text style={styles.label}>Winner By</Text><GlassSegments label="Winner by" value={form.nassauStroke ? "stroke" : "match"} items={[{ id: "match", text: "Match Play" }, { id: "stroke", text: "Stroke Play" }]} onPress={(v) => set({ nassauStroke: v === "stroke" })} style={styles.compSegments} /></>
              )}
              {def?.id === "wolf" && (
                <WizardChoices label="Last Holes" value={form.wolfLosing ? "losing" : "order"} options={[["order", "Keep Order"], ["losing", "Who's Losing"]]} onChange={(v) => set({ wolfLosing: v === "losing" })} />
              )}
              {def && def.id !== "balata_press" && !def.teamFormat && <PillToggle tone="dark" label="Use Handicaps (Net)" value={form.net} onChange={(net) => set({ net })} />}
              {def && def.id !== "balata_press" && form.net && !def.teamFormat && (
                <>
                  <WizardChoices label="Handicap Allowance" value={form.allowance} options={[[100, "100%"], [90, "90%"], [80, "80%"]]} onChange={(allowance) => set({ allowance })} />
                  <HandicapRow name={myName} value={form.myHandicap} onChange={(myHandicap) => set({ myHandicap })} />
                  {form.players.map((p, i) => (
                    <HandicapRow key={p.profileId ?? i} name={p.name} value={p.handicap?.toString() ?? ""}
                      onChange={(text) => set({ players: form.players.map((x, j) => j === i ? { ...x, handicap: handicapValue(text) } : x) })} />
                  ))}
                  {form.guests.map((g, i) => (
                    <HandicapRow key={g.id} name={g.name} value={g.handicap?.toString() ?? ""}
                      onChange={(text) => set({ guests: form.guests.map((x, j) => j === i ? { ...x, handicap: handicapValue(text) } : x) })} />
                  ))}
                </>
              )}

              {/* Team (owner 2026-12-01): who's on which side. */}
              {(def?.id === "vegas" || (fits && def?.teams && size > 2 && !(def.teamFormat && (def.id === "scramble" || def.id === "shamble") && !formatCompetes(def.id, size, form.oneTeam))) || orderMatters(def?.id) || (def?.id === "sixes" && fits)) && <Text style={styles.subhead}>Team</Text>}
              {/* Sixes (owner 2026-12-01): who partners the first player in each third (6 holes each, 3 on 9 holes). */}
              {def?.id === "sixes" && fits && (
                <>
                  <WizardNote>{`${firstName(myName)}'s Partner`}</WizardNote>
                  {["1st 1/3", "2nd 1/3", "3rd 1/3"].map((label, t) => (
                    <WizardChoices key={label} label={label} value={form.sixesPairs?.[t] ?? t + 1}
                      options={[1, 2, 3].map((i) => [i, firstName(names[i] ?? "")] as [number, string])}
                      onChange={(partner) => set({ sixesPairs: [0, 1, 2].map((j) => (j === t ? partner : form.sixesPairs?.[j] ?? j + 1)) })} />
                  ))}
                </>
              )}
              {/* Order (owner 2026-12-01): only where the order decides the teams (Wolf / Sixes). */}
              {orderMatters(def?.id) && (orderPeople.length > 1 ? <OrderList startOpen people={orderPeople} onOrder={(playerOrder) => set({ playerOrder })} onDragging={(on) => setScrollOk(!on)} />
                : <WizardNote>Add players to set the order</WizardNote>)}
              {def?.id === "vegas" && (
                <WizardChoices label="Teams" value={form.vegasEachHole ? "hole" : "start"} options={[["start", "Set At Start"], ["hole", "Pick Each Hole"]]} onChange={(v) => set({ vegasEachHole: v === "hole" })} />
              )}
              {/* Teams only with more than 2 players (owner 2026-12-01: Match Play / Nassau 1 v 1 is head to head). */}
              {fits && def?.teams && size > 2 && !(def.id === "vegas" && form.vegasEachHole) && !((def.id === "scramble" || def.id === "shamble") && !formatCompetes(def.id, size, form.oneTeam)) && (
                <TeamSettings names={names.map((n, i) => (i === 0 ? myName : n))} teams={names.map((_, i) => teamOf(i))} onTeams={(teams) => set({ teams })}
                  teamNames={form.teamNames ?? ["", ""]} onTeamNames={(teamNames) => set({ teamNames })} />
              )}

              {/* Bet (owner 2026-12-01): the money and everything that changes it. */}
              {def && def.id !== "balata_press" && (!def.teamFormat || formatCompetes(def.id, size, form.oneTeam)) && <Text style={styles.subhead}>Bet</Text>}
              {formatCompetes(def?.id, size, form.oneTeam) && (
                <WizardField label={`$ Per ${form.formatMatch ? "Win" : "Stroke"}`} value={form.stake} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ stake: stakeText(text) })} />
              )}
              {/* Nassau (owner 2026-12-01): $ per 9 (front and back) and $ per match (the overall 18). */}
              {def?.id === "nassau" && (
                <>
                  <View style={styles.twoUp}>
                    <View style={styles.flex}>
                      <WizardField label="$ Per 9" value={form.nassau[0]} placeholder="$0" keyboard="decimal-pad"
                        onChange={(text) => set({ nassau: [stakeText(text), stakeText(text), form.nassau[2]] })} />
                    </View>
                    <View style={styles.flex}>
                      <WizardField label="$ Per Match" value={form.nassau[2]} placeholder="$0" keyboard="decimal-pad"
                        onChange={(text) => set({ nassau: [form.nassau[0], form.nassau[1], stakeText(text)] })} />
                    </View>
                  </View>
                  {!form.nassauStroke && <PillToggle tone="dark" label="Automatic Presses" note="New bet when a side goes 2 down" value={form.autoPress} onChange={(autoPress) => set({ autoPress })} />}
                </>
              )}
              {def?.id === "bbb" && (
                <View style={styles.twoUp}>
                  {(["$ First On", "$ Closest", "$ First In"] as const).map((label, i) => (
                    <View key={label} style={styles.flex}>
                      <WizardField label={label} value={form.nassau[i]} placeholder="$0" keyboard="decimal-pad"
                        onChange={(text) => set({ nassau: form.nassau.map((v, j) => j === i ? stakeText(text) : v) as [string, string, string] })} />
                    </View>
                  ))}
                </View>
              )}
              {def?.id === "match" && (
                <WizardChoices label="Pay" value={form.matchByStroke ? "stroke" : "match"} options={[["match", "Per Match"], ["stroke", "Per Stroke"]]} onChange={(v) => set({ matchByStroke: v === "stroke" })} />
              )}
              {def && def.id !== "nassau" && def.id !== "bbb" && def.id !== "balata_press" && !def.teamFormat && (
                <WizardField label={`$ Per ${(def.id === "match" && form.matchByStroke ? "stroke" : stakeUnit(def.id as GameId)).replace(/\b\w/g, (c) => c.toUpperCase())}`} value={form.stake} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ stake: stakeText(text) })} />
              )}
              {def?.id === "stableford" && (
                <StablefordPoints on={!!form.changePoints} onToggle={(changePoints) => set({ changePoints })} values={form.stablefordPoints} onValues={(stablefordPoints) => set({ stablefordPoints })} />
              )}
              {hasBonuses(def?.id) && <PillToggle tone="dark" label={def?.id === "vegas" ? "Birdie: Flip & Double" : "Birdies Double"} value={form.birdiesDouble} onChange={(birdiesDouble) => set({ birdiesDouble })} />}
              {hasBonuses(def?.id) && <PillToggle tone="dark" label={def?.id === "vegas" ? "Eagle: Flip & Triple" : "Eagles Triple"} value={form.eaglesTriple} onChange={(eaglesTriple) => set({ eaglesTriple })} />}
              {def?.id === "skins" && <PillToggle tone="dark" label="Carryovers" note="Tied Holes Carry To The Next" value={form.carryovers} onChange={(carryovers) => set({ carryovers })} />}
              {def?.id === "sixes" && <PillToggle tone="dark" label="Carryovers" note="Ties Carry While Partners Stay The Same" value={form.carryovers} onChange={(carryovers) => set({ carryovers })} />}
              {allowsDoubles(def?.id) && <PillToggle tone="dark" label="Allow Doubles" note="A Double Bet Button On Each Hole" value={form.doubles} onChange={(doubles) => set({ doubles })} />}

              <Text style={styles.label}>Side Games</Text>
              <PillToggle tone="dark" label="Greenies" note="On Every Par 3" value={form.greenies.on} onChange={(on) => set({ greenies: { ...form.greenies, on } })} />
              {form.greenies.on && <WizardField label="$ Per Greenie" value={form.greenies.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ greenies: { ...form.greenies, value: stakeText(text) } })} />}
              <PillToggle tone="dark" label="Longest Drive" value={form.longest.on} onChange={(on) => set({ longest: { ...form.longest, on } })} />
              {form.longest.on && (
                <>
                  <WizardField label="$ Per Longest Drive" value={form.longest.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ longest: { ...form.longest, value: stakeText(text) } })} />
                  <HolePicker label="Longest Drive Holes" par={course?.par ?? []} range={holeRange(form.holes)} selected={longestHoles} onChange={(holes) => set({ longest: { ...form.longest, holes } })} />
                </>
              )}
              <PillToggle tone="dark" label="Closest To The Pin" value={form.closest.on} onChange={(on) => set({ closest: { ...form.closest, on } })} />
              {form.closest.on && (
                <>
                  <WizardField label="$ Per Closest To The Pin" value={form.closest.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ closest: { ...form.closest, value: stakeText(text) } })} />
                  <HolePicker label="Closest To The Pin Holes" par={course?.par ?? []} range={holeRange(form.holes)} selected={closestHoles} onChange={(holes) => set({ closest: { ...form.closest, holes } })} />
                </>
              )}
              {(def || form.greenies.on || form.longest.on || form.closest.on) && <WizardNote>Money is only shown in the standings. Nothing is paid in the app.</WizardNote>}

              {/* Save (owner 2026-12-09): checks every bet amount is filled in first. */}
              <Pressable accessibilityRole="button" onPress={saveGame} style={({ pressed }) => [styles.start, styles.saveGame, pressed && styles.pressed]}>
                <Text style={styles.startText}>Save</Text>
              </Pressable>
              </View>
            </SetupSheet>
          )}

          {startError === "signed_out" ? <View style={styles.notes}><WizardNote tone="error">Sign in again to start a round.</WizardNote></View>
            : startError ? <View style={styles.notes}><WizardNote tone="error">{startError}</WizardNote></View> : null}
        </ScrollView>

        {/* Hidden while typing a player (owner 2026-12-09: testers tapped Next instead of adding). */}
        {!keyboardUp && <View style={styles.bottom}>
          {lobbyId && <Pressable accessibilityRole="button" disabled={starting} style={styles.textButton} onPress={() => Alert.alert("Cancel Round Setup?", "This cancels its invitations.", [{ text: "Keep Setup", style: "cancel" }, { text: "Cancel Setup", style: "destructive", onPress: () => { void (async () => { setStarting(true); await lobbyWrites.current; const reply = await apiJson("/api/app/play-lobby", { method: "POST", body: { action: "cancel", id: lobbyId } }); if (!reply.ok) { setStarting(false); Alert.alert("Could Not Cancel", reply.error); return; } router.back(); })(); } }])}><Text style={styles.textButtonText}>Cancel Setup</Text></Pressable>}
          {!form.scheduledAt && savedTeeAt && <Pressable accessibilityRole="button" disabled={starting} onPress={() => void saveScheduled()} style={styles.scheduleSave}><Text style={styles.scheduleSaveText}>{starting ? "Saving…" : "Save as Now"}</Text></Pressable>}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !built.setup || !fits || starting, busy: starting }} disabled={!built.setup || !fits || starting}
            onPress={() => { tap(); if (form.scheduledAt && Date.parse(form.scheduledAt) > Date.now()) void saveScheduled(); else setPage("start"); }}
            style={({ pressed }) => [styles.start, (!built.setup || !fits) && styles.startOff, pressed && styles.pressed]}>
            {starting ? <ActivityIndicator color={colors.page} /> : <Text style={[styles.startText, (!built.setup || !fits) && styles.startTextOff]}>{form.scheduledAt && Date.parse(form.scheduledAt) > Date.now() ? "Save Round" : "Next"}</Text>}
          </Pressable>
        </View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** One player's handicap for net games (−10 to 54). */
function HandicapRow({ name, value, onChange }: { name: string; value: string; onChange: (text: string) => void }) {
  return (
    <View style={styles.hcpRow}>
      <Text style={styles.hcpName} numberOfLines={1}>{name}</Text>
      <View style={styles.hcpBox}><WizardField label="Hcp" value={value} onChange={onChange} placeholder="—" keyboard="numbers-and-punctuation" maxLength={5} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  compEntry: { minHeight: 62, marginHorizontal: gutter, marginBottom: 10, paddingHorizontal: 16, borderRadius: radius.toast, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  compSegments: { marginHorizontal: 0 },
  compEntryText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  compEntryArrow: { fontSize: 24, color: colors.goldBright },
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  flex: { flex: 1 },
  content: { gap: 24, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 32 },
  setup: { paddingBottom: 32 },
  // Your Group on one screen (owner 2026-12-10): tighter gaps; Comments & Reactions hugs Stats.
  lobby: { marginHorizontal: gutter, marginTop: 4, shadowColor: colors.gold, shadowOpacity: 0.2, shadowRadius: 18, shadowOffset: { width: 0, height: 7 } },
  teeTimeButton: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  teeTimeText: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 14 },
  teeNow: { alignSelf: "center", paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: colors.wizardLine },
  scheduleSave: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  scheduleSaveText: { color: colors.goldBright, fontFamily: fonts.bold, fontSize: 15 },
  lobbyContent: { paddingTop: 14, paddingHorizontal: 14 },
  playerCount: { position: "absolute", top: 14, right: 14, fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  settingsTabs: { flexDirection: "row", marginTop: 14, marginHorizontal: -14, paddingHorizontal: 8, paddingTop: 4, backgroundColor: withAlpha(colors.ink, 0.20), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.cream, 0.18) },
  hiddenSetting: { display: "none" },
  compTab: { paddingTop: 18 },
  addGame: { flexDirection: "row", alignItems: "center", gap: 10 },
  settingsTab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 49, borderRadius: 10 },
  settingsTabActive: { backgroundColor: withAlpha(colors.cream, 0.06) },
  settingsTabGlass: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 10, overflow: "hidden" },
  settingsTabPressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
  settingsTabText: { fontFamily: fonts.semibold, fontSize: 15, color: withAlpha(colors.cream, 0.7) },
  settingsTabTextActive: { fontFamily: fonts.bold, color: colors.cream },
  settingsTabGlow: { position: "absolute", bottom: 0, width: "75%", height: 5 },
  settingsHeading: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, marginHorizontal: gutter, paddingTop: 8 },
  groupPage: { paddingBottom: 20 },
  gameFill: { flex: 1 },
  gameBox: { flex: 1, minHeight: 90, alignItems: "center", justifyContent: "center", gap: 4, padding: 14, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  gameLabel: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.wizardMuted },
  gameName: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  gameExtras: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted, textAlign: "center" },
  groupTop: { paddingTop: 12 },
  groupGap: { paddingTop: 14 },
  groupTight: { paddingTop: 6 },
  notes: { paddingHorizontal: gutter, paddingTop: 12 },
  group: { gap: 10 },
  label: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  subhead: { marginTop: 10, fontFamily: fonts.bold, fontSize: 15, color: colors.gold },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  scoringBox: { marginTop: 6 },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickedText: { flex: 1, minWidth: 0 },
  pickedName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  // Course at the top of the box (owner 2026-12-23): a little smaller than the old 16pt row; room on the right for the 1/5 count.
  boxCourse: { paddingRight: 44, paddingBottom: 12, gap: 2 },
  boxCourseName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  boxCourseLink: { color: colors.goldBright },
  pickedPlace: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  change: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold, textDecorationLine: "underline" },
  search: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.paperBorder, borderRadius: radius.control, backgroundColor: colors.paper },
  searchText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.paperInkSoft },
  loading: { flexDirection: "row", alignItems: "center", gap: 10 },
  buildButton: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  buildText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.page },
  twoUp: { flexDirection: "row", gap: 8 },
  teams: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  team: { minWidth: "47%", flexGrow: 1, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 10, backgroundColor: colors.wizardFill },
  teamTwo: { backgroundColor: colors.cream, borderColor: colors.cream },
  teamName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teamLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  teamTwoText: { color: colors.page },
  hcpRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  hcpName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  hcpBox: { width: 96 },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6 },
  saveGame: { marginTop: 12 },
  start: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startOff: { opacity: 0.45 },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.page },
  startTextOff: { color: colors.page },
  pressed: { opacity: 0.85 },
  textButton: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  textButtonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold, textDecorationLine: "underline" },
});
