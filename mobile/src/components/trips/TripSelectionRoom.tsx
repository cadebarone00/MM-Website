import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { BackButton } from "~/components/BackButton.tsx";
import { TripAreaHeader } from "./TripAreaHeader.tsx";
import { SimPillSlot } from "~/components/dev/SimulatorShell.tsx";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Alert, Animated, AppState, Easing, Modal, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import * as Haptics from "expo-haptics";
import { ScrollView } from "~/components/ScrollView.tsx";
import { teeTimeLabel } from "@/lib/platform/codeTournaments";
import type { MatchDraftRound } from "@/lib/platform/matchDraft";
import { mayActFor, type MatchSelectionResponse, type SelectionMember, type Side, type VisibleSpot } from "@/lib/platform/matchSelection";
import { selectionAvailability } from "@/lib/platform/selectionAvailability";
import { Avatar } from "~/components/Avatar.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { SymbolView } from "expo-symbols";
import { apiGet } from "~/lib/api.ts";
import { formatHandicapIndex } from "@/lib/handicap/format";
import { roundStats } from "@/lib/profile/roundStats";
import { PLAYER_STAT_DEFS, playerStats, type TripRound } from "@/lib/platform/tripInsights";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { LinearGradient } from "expo-linear-gradient";
import { useAppMatchSelection } from "~/lib/useAppMatchSelection.ts";
import { useMockMatchSelection } from "~/lib/useMockMatchSelection.ts";
import { boxRoundView } from "@/lib/platform/matchSelectionBox";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, lift, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { FadeLine, GoldBox } from "./GoldBox.tsx";
import { teamPaint } from "./teamPaint.ts";
import { FitSelectionCourse } from "./FitSelectionCourse.tsx";
import { newSelectionReveals, selectionSpotKey } from "~/lib/selectionReveals.ts";

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return `${d ? `${d}d ` : ""}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
};
type Target = { match: number; team: Side; slot: number };
/** "Round 1", "Round 1 & 2", "Round 3, 4, 5, & 6" (owner 2026-12-06). */
export const roundsTitle = (numbers: number[]) => numbers.length <= 1 ? `Round ${numbers[0] ?? "—"}`
  : numbers.length === 2 ? `Round ${numbers[0]} & ${numbers[1]}` : `Round ${numbers.slice(0, -1).join(", ")}, & ${numbers[numbers.length - 1]}`;

/**
 * The Match Selection Room in the app (website TripMatchDraftRoom with a saved trip, project_specs.md Golf Trips part
 * 2e): the countdown / day and time, the VS board (one row per match, its tee time, Team A VS Team B), the round picker,
 * Submit (Response rounds) / Lock in (Ranks rounds), the organizer's Start now / Randomize / Reset / Confirm Selections,
 * and the Players pull-up for the box being filled. Every rule is the shared lib's; the server decides each action.
 */
export function TripSelectionRoom({ tripId, rounds, initialRound, teamNames, teamColors, onClose, onSettings, onGoToMatches, embedded = false, mock = false }: {
  tripId: string; rounds: MatchDraftRound[]; initialRound: string | null; /** The trip's saved setup.teamNames. */ teamNames?: unknown; teamColors?: unknown;
  onClose: () => void; onSettings: () => void; onGoToMatches: (round: number) => void;
  embedded?: boolean;
  /** Mock Selection (2026-12-06 spec): the player runs it on their own phone as organizer + both captains; nothing is saved. */
  mock?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [roundKey, setRoundKey] = useState(initialRound ?? rounds[0]?.key ?? null);
  // Boxes (2026-12-05 spec): a round in a box loads the whole box once; moving between its rounds just changes the view.
  const boxId = rounds.find((r) => r.key === roundKey)?.box ?? null;
  // Both hooks always run (rules of hooks); the unused one gets no round, so it loads nothing.
  const realLive = useAppMatchSelection(tripId, mock ? null : roundKey, mock ? null : boxId);
  const mockLive = useMockMatchSelection(tripId, mock ? roundKey : null, mock ? boxId : null);
  const live = mock ? mockLive : realLive;
  const boxData = live.boxData;
  const data: MatchSelectionResponse | null = live.data?.round.key === roundKey ? live.data : null;
  const [target, setTarget] = useState<Target | null>(null);
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const settingsSlide = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  useEffect(() => { Animated.timing(settingsSlide, { toValue: settingsExpanded ? 1 : 0, duration: 240, useNativeDriver: true }).start(); }, [settingsExpanded, settingsSlide]);
  const [playerTeam, setPlayerTeam] = useState<Side>(0);
  const choseInitialTeam = useRef(false);
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion); const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion); return () => sub.remove(); }, []);
  const revealSnapshot = useRef<{ round: string; spots: VisibleSpot[]; tokens: Record<string, { id: number; delay: number; buzz: boolean }>; sequence: number; batch: { id: number; duration: number } | null } | null>(null);
  const revealState = useMemo(() => {
    if (!data) return { tokens: {}, batch: null };
    const previous = revealSnapshot.current?.round === data.round.key ? revealSnapshot.current : null;
    const tokens = { ...previous?.tokens };
    let sequence = previous?.sequence ?? 0;
    let batch = previous?.batch ?? null;
    let maxDelay = -1;
    let first = true;
    for (const [key, delay] of newSelectionReveals(previous?.spots ?? null, data.spots)) { tokens[key] = { id: ++sequence, delay, buzz: first }; first = false; maxDelay = Math.max(maxDelay, delay); }
    if (maxDelay >= 0) batch = { id: sequence, duration: maxDelay + 3000 };
    for (const key of Object.keys(tokens)) if (!data.spots.some(spot => selectionSpotKey(spot) === key && spot.submitted)) delete tokens[key];
    revealSnapshot.current = { round: data.round.key, spots: data.spots, tokens, sequence, batch };
    return { tokens, batch };
  }, [data]);
  const [showSelectionMade, setShowSelectionMade] = useState(false);
  useLayoutEffect(() => {
    if (!revealState.batch || reduceMotion) { setShowSelectionMade(false); return; }
    setShowSelectionMade(true);
    const timer = setTimeout(() => setShowSelectionMade(false), revealState.batch.duration);
    return () => clearTimeout(timer);
  }, [roundKey, revealState.batch?.id, reduceMotion]);
  const [sheetLevel, setSheetLevel] = useState<0 | 1 | 2>(0);
  const sheetHeight = useRef(new Animated.Value(screenHeight * 0.08)).current;
  const levelRef = useRef(sheetLevel); levelRef.current = sheetLevel;
  const baseHeight = useRef(0);
  const heights = [screenHeight * 0.08, screenHeight * 0.30, screenHeight * 0.50];
  const snapSheet = (level: 0 | 1 | 2) => { setSheetLevel(level); Animated.spring(sheetHeight, { toValue: heights[level], useNativeDriver: false, damping: 22, stiffness: 220 }).start(); };
  const snapRef = useRef(snapSheet); snapRef.current = snapSheet;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 5 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderGrant: () => sheetHeight.stopAnimation((value) => { baseHeight.current = value; }),
    onPanResponderMove: (_, gesture) => sheetHeight.setValue(Math.max(heights[0], Math.min(heights[2], baseHeight.current - gesture.dy))),
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dy) < 6 && Math.abs(gesture.dx) < 6) {
        snapRef.current((levelRef.current === 0 ? 1 : levelRef.current === 1 ? 2 : 0));
        return;
      }
      const position = Math.max(heights[0], Math.min(heights[2], baseHeight.current - gesture.dy));
      const nearest = heights.reduce((best, value, index) => Math.abs(value - position) < Math.abs(heights[best] - position) ? index : best, 0);
      const next = Math.abs(gesture.vy) > 0.5 ? Math.max(0, Math.min(2, levelRef.current + (gesture.vy < 0 ? 1 : -1))) : nearest;
      snapRef.current(next as 0 | 1 | 2);
    },
    onPanResponderTerminate: () => snapRef.current(levelRef.current),
  }), [screenHeight, sheetHeight]);
  useEffect(() => { sheetHeight.setValue(screenHeight * [0.08, 0.30, 0.50][levelRef.current]); }, [screenHeight, sheetHeight]);
  const [profile, setProfile] = useState<SelectionMember | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);

  const source = rounds.find((r) => r.key === roundKey);
  const paint = teamPaint({ teamColors });
  const round = data?.round, viewer = data?.viewer;
  // Settings always show the organizer's setup; a mock runs the same way (owner 2026-12-17: no format pills).
  const settingsType = mock ? mockLive.organizerType : round?.type ?? source?.type;
  useEffect(() => {
    if (!viewer || choseInitialTeam.current) return;
    setPlayerTeam(viewer.captainOf ?? viewer.team ?? 0);
    choseInitialTeam.current = true;
  }, [viewer]);
  const boardRound = round ?? (source ? { matches: source.matches, perSide: source.perSide ?? 1, type: source.type } : null);
  // The trip's saved team names first (shown even while the room is loading or can't load), then the server's.
  const label = (team: Side) => {
    const saved = Array.isArray(teamNames) ? teamNames[team] : null;
    return typeof saved === "string" && saved.trim() ? saved.trim() : data?.teamNames[team] || `Team ${team ? "B" : "A"}`;
  };
  // One page per match selection (owner 2026-12-06): a box shows all its rounds on one page; a lone round is its own page.
  const pages = useMemo(() => {
    const out: MatchDraftRound[][] = [];
    for (const r of rounds) { const same = r.box ? out.find((page) => page[0].box === r.box) : undefined; if (same) same.push(r); else out.push([r]); }
    return out.map((page) => [...page].sort((x, y) => x.number - y.number));
  }, [rounds]);
  const pageIndex = pages.findIndex((page) => page.some((r) => r.key === roundKey));
  const pageRounds = pages[pageIndex] ?? [];
  const views: Record<string, MatchSelectionResponse | null> = Object.fromEntries(pageRounds.map((r) => [r.key, r.key === roundKey ? data : boxData ? boxRoundView(boxData, r.key) : null]));
  const member = (id: string | null) => data?.members.find((m) => m.profileId === id);
  // Each player's profile handicap and scoring average (owner 2026-12-17), loaded once when the room opens: the trip's
  // stats request, else each player's public profile (until that request is on the live site).
  const [stats, setStats] = useState<Record<string, { handicap: number | null; average: number | null }>>({});
  const people = (data?.members ?? []).map((m) => `${m.profileId}:${m.username ?? ""}`).join(",");
  useEffect(() => {
    // The mock (owner 2026-12-17) shows the same stats as the real room.
    if (!people) return;
    let on = true;
    const fromProfile = (profile: ProfileModel) => {
      const rounds = profile.rounds.status === "ok" ? profile.rounds.value : [];
      const st = rounds.length ? roundStats(rounds) : null;
      return { handicap: profile.modernStats?.handicapIndex ?? st?.handicapIndex ?? null, average: st?.average18 == null ? null : Math.round(st.average18 * 10) / 10 };
    };
    void (async () => {
      const reply = await apiGet<{ players?: Record<string, { handicap: number | null; average: number | null }> }>(`/api/golf-trips/${tripId}/match-selection/stats`);
      if (reply.ok && reply.data.players) { if (on) setStats(reply.data.players); return; }
      const rows = await Promise.all(people.split(",").map(async (pair) => {
        const [id, username] = pair.split(":");
        if (!username) return null;
        const one = await apiGet<{ status: string; profile?: ProfileModel }>(`/api/app/profile?view=user&username=${encodeURIComponent(username)}`);
        if (!one.ok) return null;
        if (one.data.status === "ok" && one.data.profile) return [id, fromProfile(one.data.profile)] as const;
        if (one.data.status === "self") {
          const mine = await apiGet<MyProfileReply>("/api/app/profile");
          if (mine.ok && mine.data.page?.status === "ok") return [id, fromProfile(mine.data.page.profile)] as const;
        }
        return null;
      }));
      if (on) setStats(Object.fromEntries(rows.filter((r): r is NonNullable<typeof r> => !!r)));
    })();
    return () => { on = false; };
  }, [tripId, mock, people]);
  const spotAt = (match: number, team: Side, slot: number, key = roundKey ?? ""): VisibleSpot | undefined => views[key]?.spots.find((s) => s.match === match && s.team === team && s.slot === slot);
  const teeFor = (match: number, key = roundKey ?? "") => { const src = rounds.find((r) => r.key === key); const perGroup = Math.max(1, Math.floor(4 / (2 * (src?.perSide ?? 1)))); const time = src?.teeTimes?.[Math.floor(match / perGroup)]; return time ? teeTimeLabel(time) : "Tee time TBD"; };
  const locked = !mock && !!source?.locked && !data?.completed;
  // The mock player acts for both teams.
  const canActFor = (team: Side) => mock || (!!viewer && mayActFor(viewer, team));
  // Tapping a name (owner 2026-12-17): their profile stats as one easy list, the same stats as a live round's player card.
  type StatRow = { label: string; value: string; n: number | null; higher: boolean };
  const [statCache, setStatCache] = useState<Record<string, StatRow[]>>({});
  // Matchup Stats (owner 2026-12-17): a button on Available Players opens one column per player (2 for singles, 4 for
  // pairs), each with a drop-down of that team's players still to pick for this round (plus anyone already put forward in
  // the match on turn, so a captain can compare against who they'd face).
  const [matchupOpen, setMatchupOpen] = useState(false);
  const [matchupPicks, setMatchupPicks] = useState<(string | null)[]>([]);
  const matchupPool = (team: Side): SelectionMember[] => {
    if (!data) return [];
    const open = selectionAvailability(data, team);
    const left = open.hidden ? data.rosters[team].map((id) => member(id)).filter((m): m is SelectionMember => !!m) : open.players;
    const turn = data.turn;
    const facing = turn && !turn.opening && turn.team !== team ? data.spots.filter((x) => x.match === turn.match && x.team === team && x.submitted && x.profileId).map((x) => member(x.profileId)).filter((m): m is SelectionMember => !!m) : [];
    return [...facing, ...left.filter((m) => !facing.some((f) => f.profileId === m.profileId))];
  };
  const matchupPerSide = Math.min(2, Math.max(1, data?.round.perSide ?? 1));
  const openMatchup = () => {
    // Start with the first players in each team's list (who they'd face first, when responding).
    const picks: (string | null)[] = [];
    for (const team of [0, 1] as const) { const pool = matchupPool(team); for (let i = 0; i < matchupPerSide; i++) picks.push(pool[i]?.profileId ?? null); }
    setMatchupPicks(picks); setMatchupOpen(true);
  };
  const matchupMembers = matchupOpen ? matchupPicks.map((id) => member(id)).filter((m): m is SelectionMember => !!m) : [];
  const shown = [...(profile ? [profile] : []), ...matchupMembers];
  const shownKey = shown.map((m) => m.profileId).join(",");
  useEffect(() => {
    if (!shown.length) return;
    let on = true;
    const value = (unit: string, n: number) => unit === "pct" ? `${n}%` : unit === "toPar" ? (n > 0 ? `+${n.toFixed(1)}` : n === 0 ? "E" : n.toFixed(1)) : n.toFixed(1);
    const rowsFrom = (p: ProfileModel): StatRow[] => {
      const rounds: TripRound[] = (p.rounds.status === "ok" ? p.rounds.value : []).map((r) => ({ ...r, profileId: "me" }));
      const found = playerStats(rounds, () => "me");
      return PLAYER_STAT_DEFS.map((def) => {
        const n = found.find((x) => x.id === def.id)?.ranking[0]?.value;
        return { label: def.label, value: n === undefined ? "—" : value(def.unit, n), n: n ?? null, higher: def.higher };
      });
    };
    for (const m of shown) {
      if (statCache[m.profileId] || !m.username) continue;
      const username = m.username;
      void (async () => {
        const one = await apiGet<{ status: string; profile?: ProfileModel }>(`/api/app/profile?view=user&username=${encodeURIComponent(username)}`);
        if (!one.ok) return;
        let model: ProfileModel | null = one.data.status === "ok" && one.data.profile ? one.data.profile : null;
        if (!model && one.data.status === "self") { const mine = await apiGet<MyProfileReply>("/api/app/profile"); if (mine.ok && mine.data.page?.status === "ok") model = mine.data.page.profile; }
        if (on && model) { const rows = rowsFrom(model); setStatCache((c) => ({ ...c, [m.profileId]: rows })); }
      })();
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey, mock]);
  const rowsOf = (m: SelectionMember): StatRow[] => [
    { label: "Handicap", value: formatHandicapIndex(stats[m.profileId]?.handicap ?? null), n: stats[m.profileId]?.handicap ?? null, higher: false },
    { label: "Average score", value: String(stats[m.profileId]?.average ?? "—"), n: stats[m.profileId]?.average ?? null, higher: false },
    ...(statCache[m.profileId] ?? PLAYER_STAT_DEFS.map((def) => ({ label: def.label, value: "—", n: null, higher: def.higher }))),
  ];
  // Manual (boxes): the organizer places everyone; it stays editable until Confirm.
  const manual = round?.type === "Manual";
  const active = !!data?.started && (manual ? !data.confirmed : !data.completed) && !locked;
  // A box's turn moves to its next round: follow it there (once per turn).
  const followed = useRef<string | null>(null);
  useEffect(() => {
    const turn = boxData?.turn;
    const key = turn ? `${turn.round}:${turn.match}:${turn.team}` : null;
    if (!turn || key === followed.current) return;
    followed.current = key;
    if (turn.round !== roundKey) { setRoundKey(turn.round); setTarget(null); }
  }, [boxData?.turn, roundKey]);
  const lastTurn = useRef<{ round: string; turn: string | null } | null>(null);
  useEffect(() => {
    if (!data) return;
    const mine = active && viewer && (round?.type === "Response" && data.turn && canActFor(data.turn.team)
      ? `response:${data.turn.match}:${data.turn.team}`
      : round?.type === "Ranks" && ([0, 1] as const).some(team => canActFor(team) && !data.locked[team]) ? "ranks" : null);
    const turn = mine || null;
    const previous = lastTurn.current;
    if (previous?.round === data.round.key && turn && previous.turn !== turn && AppState.currentState === "active")
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    lastTurn.current = { round: data.round.key, turn };
  }, [data, active, round, viewer]);
  const activeIn = (key: string) => { const v = views[key]; return !!v?.started && (manual ? !v.confirmed : !v.completed) && !(rounds.find((r) => r.key === key)?.locked && !v.completed); };
  const canTap = (match: number, team: Side, slot: number, key = roundKey ?? "") => {
    const v = views[key];
    if (!v || !viewer || !activeIn(key) || live.busy) return false;
    if (manual) return viewer.isOrganizer;
    // Players group pairings (owner 2026-12-16): each player taps an open spot on their own team (or their own spot).
    if (v.round.type === "Players") { const spot = spotAt(match, team, slot, key); return viewer.isOrganizer || (viewer.team === team && (!spot || spot.profileId === viewer.profileId)); }
    if (!canActFor(team)) return false;
    if (spotAt(match, team, slot, key)?.submitted) return false;
    if (v.round.type === "Response") return v.turn?.match === match && v.turn.team === team;
    return v.round.type === "Ranks" && !v.locked[team];
  };
  // Several rounds in one selection (owner 2026-12-17): once this round has nothing left for me to pick, move straight to
  // the next round that does, so the player list fills back up for it. Repeats until every round is done.
  const openFor = (key: string): boolean => {
    const src = rounds.find((r) => r.key === key);
    const v = views[key];
    if (!src || !v || !viewer || !activeIn(key)) return false;
    if (v.round.type === "Players" && !viewer.isOrganizer) return !v.spots.some((s) => s.profileId === viewer.profileId);
    for (let match = 0; match < src.matches; match++) for (const team of [0, 1] as const) for (let slot = 0; slot < (src.perSide ?? 1); slot++)
      if (!spotAt(match, team, slot, key) && canTap(match, team, slot, key)) return true;
    return false;
  };
  const doneHere = !!roundKey && pageRounds.length > 1 && !!views[roundKey]?.started && !openFor(roundKey);
  const nextKey = doneHere ? pageRounds.find((r) => r.number > (source?.number ?? 0) && openFor(r.key))?.key ?? null : null;
  useEffect(() => { if (nextKey && !live.busy) { setRoundKey(nextKey); setTarget(null); } }, [nextKey, live.busy]);
  const available = data ? [selectionAvailability(data, 0), selectionAvailability(data, 1)] as const : null;

  // After a placement, move to the next empty spot of the same group / team (or lower the list when there's none).
  const lastData = useRef(data);
  useEffect(() => {
    if (lastData.current === data) return;
    lastData.current = data;
    if (!target || !data?.round) return;
    if (!data.spots.some((s) => s.match === target.match && s.team === target.team && s.slot === target.slot)) return;
    const matches = data.round.type === "Response" ? [target.match] : Array.from({ length: data.round.matches }, (_, m) => m);
    let next: Target | null = null;
    for (const match of matches) for (let slot = 0; slot < data.round.perSide && !next; slot++)
      if (!data.spots.some((s) => s.match === match && s.team === target.team && s.slot === slot)) next = { match, team: target.team, slot };
    setTarget(next);
    if (!next) snapRef.current(1);
  }, [data, target]);

  const onClock = (team: Side) => active && (round?.type === "Response" ? data?.turn?.team === team : round?.type === "Ranks" && !data?.locked[team]);
  const clockTeams = ([0, 1] as const).filter(onClock);
  const remaining = data?.deadline ? Date.parse(data.deadline) - (now + live.clockOffset) : null;
  const scheduled = source?.date ? Date.parse(`${source.date}T${source.time || "00:00"}`) : NaN;
  const waitingToBegin = !!data && !data.started && Number.isFinite(scheduled) && scheduled <= now;
  const countdown = remaining !== null ? clock(remaining) : !data?.started && Number.isFinite(scheduled) ? clock(scheduled - now) : "--:--";
  const whenParts = source?.when?.includes(" @ ") ? [source.when.slice(0, source.when.indexOf(" @ ")), source.when.slice(source.when.indexOf(" @ ") + 3).replace(/^0/, "")] : [source?.when || "Time not set"];
  const changeRound = (index: number) => {
    if (live.busy || index < 0 || index >= pages.length) return;
    setRoundKey(pages[index][0].key);
    setSettingsExpanded(false);
    setTarget(null);
    snapSheet(0);
    setProfile(null);
  };
  const status = live.message === "This round isn't set up for match selection." ? "" : live.message || (!rounds.length ? "No rounds use Match Selection yet. Choose Match Selection for a round in Settings → Match Selection."
    : locked ? "This round has been played — its matches are locked."
    : data?.confirmed ? "Matches Selected"
    : data?.problem ? data.problem
    : data?.completed ? (viewer?.isOrganizer ? "Review and confirm the selections." : "Waiting for Organizer")
    : !data ? "Loading match selection…"
    : !data.started ? (data.startError ?? "")
    : "");
  // Ranks lock covers the whole box: every spot in every round of the box must be ranked.
  const teamFull = (team: Side) => boxData
    ? boxData.spots.filter((s) => s.team === team).length >= boxData.rounds.reduce((sum, r) => sum + r.matches * r.perSide, 0)
    : (data?.spots.filter((s) => s.team === team).length ?? 0) >= (round ? round.matches * round.perSide : Infinity);

  const box = (match: number, team: Side, slot: number, key = roundKey ?? "") => {
    const spot = spotAt(match, team, slot, key);
    const who = spot?.profileId ? member(spot.profileId) : undefined;
    const tappable = canTap(match, team, slot, key);
    const v = views[key];
    const body = spot ? <SelectionReveal token={key === roundKey ? revealState.tokens[selectionSpotKey(spot)] : undefined} team={team} width={screenWidth} reduceMotion={reduceMotion}><GoldBox outline="none" style={team === 0 ? styles.playerBoxLeft : styles.playerBoxRight}><View style={[styles.selectedPlayer, team === 0 ? styles.playerBoxLeftInside : styles.playerBoxRightInside]}><TeamEdgeGlow color={paint[team].glow} side={team === 0 ? "left" : "right"} /><Text style={[styles.boxName, team === 0 ? styles.boxNameLeft : styles.boxNameRight]} numberOfLines={1}>{who?.name ?? (spot.hidden ? "Selected" : "Player")}</Text></View></GoldBox></SelectionReveal> : null;
    return <Pressable key={`${key}:${slot}`} disabled={!tappable} accessibilityRole={tappable ? "button" : "text"}
      accessibilityLabel={`${label(team)} ${v?.round.type === "Ranks" ? "rank" : "match"} ${match + 1}${v && v.round.perSide > 1 ? `, player ${slot + 1}` : ""}: ${who ? who.name : tappable ? "tap to place" : "open"}`}
      onPress={() => {
        if (key !== roundKey) setRoundKey(key);
        if (v?.round.type === "Players" && viewer && !viewer.isOrganizer) { void live.act(spot ? { action: "remove", round: key, match, team, slot } : { action: "place", round: key, match, team, slot, player: viewer.profileId }); return; }
        setTarget({ match, team, slot }); setPlayerTeam(team); snapSheet(2);
      }}
      style={styles.box}>{body}</Pressable>;
  };
  const nextOpen = (team: Side): Target | null => {
    if (target?.team === team && canTap(target.match, team, target.slot)) return target;
    if (!round) return null;
    for (let match = 0; match < round.matches; match++) for (let slot = 0; slot < round.perSide; slot++)
      if (!spotAt(match, team, slot) && canTap(match, team, slot)) return { match, team, slot };
    return null;
  };

  const content = (
      <FullScreenPage style={styles.page}>
        <View style={styles.titleRow}>
          <TripAreaHeader title="" onBack={onClose} right={embedded ? <SimPillSlot /> : undefined} />
          <Text pointerEvents="none" accessibilityRole="header" style={styles.pageTitle}>{mock ? "Mock Selection" : "Match Selection"}</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 16, paddingBottom: screenHeight * 0.30 + 16, flexGrow: 1, gap: 10 }} accessibilityLabel="Match selection board">
        <View>
        <GoldBox outline="none" accessibilityLabel="Match selection round details">
          <View style={styles.summaryTop}>
            <Pressable accessibilityRole="button" accessibilityLabel="Match selection settings" accessibilityState={{ expanded: settingsExpanded }} onPress={() => setSettingsExpanded(open => !open)} style={styles.selectionGear}>
              <SymbolView name="gearshape" size={20} tintColor={colors.tripGold} />
            </Pressable>
            <Text style={styles.summaryCountdown} accessibilityRole={data?.started || waitingToBegin ? "text" : "timer"} accessibilityLabel={data?.completed ? "Match selection complete" : data?.started ? "Match selection live" : waitingToBegin ? "Waiting to begin match selection" : Number.isFinite(scheduled) ? `Countdown to match selection: ${clock(scheduled - now)}` : "Selection date and time not set"}>
              {data?.completed ? "Complete" : data?.started ? "Live" : "Not Started"}
            </Text>
          </View>
          <FadeLine />
          <View style={styles.summaryBottom}>
            {pageIndex > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Previous match selection" disabled={live.busy} onPress={() => changeRound(pageIndex - 1)} style={[styles.arrow, live.busy && styles.dim]}>
              <SymbolView name="chevron.left" size={15} weight="semibold" tintColor={colors.tripGold} />
            </Pressable> : <View style={styles.arrow} />}
            <View style={styles.summaryRound}>
              {/* Owner 2026-12-06: "Round 1 & 2" (every round in this selection), then its course(s) and format(s); 3 lines. */}
              <Text style={styles.summaryRoundTitle}>{pageRounds.length ? roundsTitle(pageRounds.map((r) => r.number)) : "No round selected"}</Text>
              {pageRounds.length === 1 && !!source && <><FitSelectionCourse key={source.course} name={source.course} style={styles.summaryCourse} /><Text style={styles.summaryFormat} numberOfLines={1}>{round?.format ?? source.format}</Text></>}
              {pageRounds.length > 1 && (() => { const courses = [...new Set(pageRounds.map((r) => courseDisplayName(r.course)))].join(" · "); return <>
                <FitSelectionCourse key={courses} name={courses} style={styles.summaryCourse} />
                <Text style={styles.summaryFormat} numberOfLines={1}>{[...new Set(pageRounds.map((r) => views[r.key]?.round.format ?? r.format))].join(" · ")}</Text></>; })()}
            </View>
            {pageIndex >= 0 && pageIndex < pages.length - 1 ? <Pressable accessibilityRole="button" accessibilityLabel="Next match selection" disabled={live.busy} onPress={() => changeRound(pageIndex + 1)} style={[styles.arrow, live.busy && styles.dim]}>
              <SymbolView name="chevron.right" size={15} weight="semibold" tintColor={colors.tripGold} />
            </Pressable> : <View style={styles.arrow} />}
          </View>
        </GoldBox>
        </View>
        <View style={[styles.controls, active && styles.controlsActive]} accessibilityLabel="Selection controls">
          {showSelectionMade ? <Text style={styles.clockTitle} accessibilityLiveRegion="polite">Selection made</Text>
            : active && clockTeams.length > 0 && <View style={styles.clockInfo}><Text style={styles.clockTitle}>{round?.type === "Response" && data?.turn && !data.turn.opening ? `${label(data.turn.team)} Response` : `${clockTeams.map(label).join(" & ")}'s Selection`}</Text>{remaining !== null && <Text style={styles.timer} accessibilityRole="timer">{countdown}</Text>}</View>}
          {!showSelectionMade && !data?.completed && !!status && <Text style={styles.status} accessibilityLiveRegion="polite">{status}</Text>}
          {/* Owner 2026-12-16: only the organizer starts it (Randomized draws straight away); the whole trip gets a push. */}
          {!mock && viewer?.isOrganizer && data && !data.started && !locked && <Pressable accessibilityRole="button" disabled={live.busy || !!data.startError}
            onPress={() => void live.act({ action: round?.type === "Randomized" ? "randomize" : "start" })} style={[styles.confirm, { alignSelf: "center" }, (live.busy || !!data.startError) && styles.dim]}>
            <Text style={styles.confirmText}>Start Match Selection</Text></Pressable>}
        </View>

        <View style={[styles.vsHead, active && styles.vsHeadActive]}>
          <View style={styles.teamHeadingWrap}>{active && <Text style={styles.onClock}>{onClock(0) ? "On the clock" : " "}</Text>}<GoldBox outline="none" style={styles.teamHeadingLeft}><View style={[styles.teamHeading, styles.teamHeadingLeftInside]}><TeamEdgeGlow color={paint[0].glow} side="left" /><Text style={styles.teamHeadingText} numberOfLines={1}>{label(0)}{round?.type === "Ranks" && data?.locked[0] ? " · submitted ✓" : ""}</Text></View></GoldBox></View>
          <View style={styles.teamHeadingWrap}>{active && <Text style={styles.onClock}>{onClock(1) ? "On the clock" : " "}</Text>}<GoldBox outline="none" style={styles.teamHeadingRight}><View style={[styles.teamHeading, styles.teamHeadingRightInside]}><TeamEdgeGlow color={paint[1].glow} side="right" /><Text style={styles.teamHeadingText} numberOfLines={1}>{label(1)}{round?.type === "Ranks" && data?.locked[1] ? " · submitted ✓" : ""}</Text></View></GoldBox></View>
        </View>



          <View style={styles.matchList}>{(pageRounds.length ? pageRounds.map((r) => r.key) : roundKey ? [roundKey] : []).map((key) => {
            const v = views[key], src = rounds.find((r) => r.key === key);
            const board = v?.round ?? (src ? { matches: src.matches, perSide: src.perSide ?? 1, type: src.type } : key === roundKey ? boardRound : null);
            if (!board) return null;
            const turnGroup = v?.turn ? v.spots.filter((s) => s.match === v.turn!.match && s.team === v.turn!.team) : [];
            return <Fragment key={key}>
            {pageRounds.length > 1 && <Text style={styles.roundSection} accessibilityRole="header">Round {src?.number}</Text>}
            {Array.from({ length: board.matches }, (_, match) => <GoldBox key={match} outline="none" corner={0} style={styles.vsRow}>
            <View style={styles.vsMatchHead}><Text style={styles.vsLabel}>{rounds.find((r) => r.key === key)?.groups ? "Group" : "Match"} {match + 1}</Text><Text style={styles.matchTeeTime}>{teeFor(match, key)}</Text>
              {activeIn(key) && v?.round.type === "Response" && v.turn?.match === match && viewer && canActFor(v.turn.team) &&
                <Pressable accessibilityRole="button" accessibilityLabel={v.round.perSide === 1 ? "Submit single" : "Submit pairing"} disabled={live.busy || turnGroup.length < v.round.perSide}
                  onPress={() => { setTarget(null); snapSheet(0); void live.act({ action: "submit" }); }}
                  style={[styles.matchSubmit, v.turn.team === 0 ? styles.matchSubmitLeft : styles.matchSubmitRight, (live.busy || turnGroup.length < v.round.perSide) && styles.dim]}><Text style={styles.matchSubmitText}>Submit</Text></Pressable>}
            </View>
            <View style={styles.vsLine}>
              <View style={styles.vsSide}>{Array.from({ length: board.perSide }, (_, slot) => box(match, 0, slot, key))}</View>
              <GoldBox outline="none" style={styles.vsBox}><View style={styles.vsBoxInside}><Text style={styles.vs}>VS</Text></View></GoldBox>
              <View style={styles.vsSide}>{Array.from({ length: board.perSide }, (_, slot) => box(match, 1, slot, key))}</View>
            </View>
          </GoldBox>)}</Fragment>; })}</View>
          {!showSelectionMade && data?.confirmed && !mock && <Pressable accessibilityRole="button" onPress={() => onGoToMatches(data.round.number)} style={[styles.confirm, { alignSelf: "center" }]}><Text style={styles.confirmText}>Go To Matches</Text></Pressable>}
          {!showSelectionMade && data?.completed && !data.confirmed && viewer?.isOrganizer && <Pressable accessibilityRole="button" disabled={live.busy} onPress={() => void live.act({ action: "confirm" })} style={[styles.confirm, { alignSelf: "center" }]}><Text style={styles.confirmText}>Confirm Selections</Text></Pressable>}
          {!showSelectionMade && data?.completed && !data.confirmed && !viewer?.isOrganizer && <Text style={styles.status}>Waiting for Organizer</Text>}
          {active && round?.type === "Ranks" && viewer && ([0, 1] as const).filter((team) => canActFor(team) && !data?.locked[team]).map((team) =>
            <Pressable key={team} accessibilityRole="button" disabled={live.busy || !teamFull(team)} onPress={() => { setTarget(null); snapSheet(0); void live.act({ action: "lock", team }); }}
              accessibilityLabel={`Submit ${label(team)} selections`} style={[styles.confirm, { alignSelf: "center" }, (live.busy || !teamFull(team)) && styles.dim]}><Text style={styles.confirmText}>Submit{viewer.isOrganizer ? ` ${label(team)}` : ""}</Text></Pressable>)}
        </ScrollView>

        {/* Owner 2026-12-16: players who aren't captains just watch: no Players list. */}
        {(mock || viewer?.isOrganizer || viewer?.captainOf != null) && <Animated.View style={[styles.sheet, { height: sheetHeight }]} accessibilityLabel="Match selection players">
          <View pointerEvents="none" style={styles.sheetGlowLayer}>
            <LinearGradient colors={[`${paint[0].glow}88`, `${paint[0].glow}22`, "transparent"]} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.25, y: 0.5 }} style={styles.sheetGlow} />
            <LinearGradient colors={[`${paint[1].glow}88`, `${paint[1].glow}22`, "transparent"]} locations={[0, 0.45, 1]} start={{ x: 1, y: 0 }} end={{ x: 0.75, y: 0.5 }} style={styles.sheetGlow} />
          </View>
          <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityState={{ expanded: sheetLevel > 0 }} accessibilityHint="Drag up or down, or tap to change the panel height" onAccessibilityTap={() => snapSheet(sheetLevel === 0 ? 1 : sheetLevel === 1 ? 2 : 0)} style={styles.handle}>
            <View style={styles.grabber} />
            {/* Owner 2026-12-17: Available Players on the left, the round in the middle, Matchup Stats on the right. */}
            <View style={styles.handleRow}>
              {/* The round sits dead centre across the whole row, whatever the two ends measure. */}
              {!!source && <Text pointerEvents="none" style={styles.handleRound} numberOfLines={1}>{`Round ${source.number}`}</Text>}
              <Text style={styles.handleText} numberOfLines={1}>Available Players</Text>
              {!!data && <Pressable accessibilityRole="button" accessibilityLabel="Matchup stats" onPress={openMatchup} hitSlop={8} style={styles.matchupButton}>
                <Text style={styles.matchupButtonText} numberOfLines={1}>Matchup Stats</Text></Pressable>}
            </View>
          </View>
          {sheetLevel > 0 && <>
            <View style={styles.teamTabs} accessibilityRole="tablist">{([0, 1] as const).map(team => <Pressable key={team} accessibilityRole="tab" accessibilityLabel={`${label(team)} available players`} accessibilityState={{ selected: playerTeam === team }}
              onPress={() => setPlayerTeam(team)} style={[styles.teamTab, playerTeam === team && { borderColor: paint[team].glow, backgroundColor: "rgba(255,255,255,0.08)" }]}><Text style={styles.columnTitle} numberOfLines={1}>{label(team)}</Text></Pressable>)}</View>
            {target?.team === playerTeam && spotAt(target.match, target.team, target.slot)?.profileId && <Pressable accessibilityRole="button" disabled={live.busy} onPress={() => void live.act({ action: "remove", round: roundKey, ...target })}><Text style={styles.link}>Clear this spot</Text></Pressable>}
            {target?.team === playerTeam && <Text style={styles.listHead}>{`${label(target.team)}  ${round?.type === "Ranks" ? "Rank" : rounds.find((r) => r.key === roundKey)?.groups ? "Group" : "Match"} ${target.match + 1}`}</Text>}
            <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
              <View style={styles.playerColumn}>
                {!data ? <Text style={styles.small}>{live.message || "Loading players…"}</Text> : available?.[playerTeam].hidden ? <Text style={styles.small}>Selections are hidden until revealed.</Text>
                  : !available?.[playerTeam].players.length ? <Text style={styles.small}>{data.rosters[playerTeam].length ? "No available players" : "No players on this team"}</Text>
                  : available[playerTeam].players.map((m) => <View key={m.profileId} style={styles.playerRow}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${m.name}'s profile`} onPress={() => setProfile(m)} style={styles.playerIdentity}>
                      <Avatar name={m.name} photoUrl={m.avatarUrl} size={30} />
                      <View style={{ flexShrink: 1 }}><Text style={styles.rowName} numberOfLines={1}>{m.name}</Text>
                        <View style={styles.rowStats}><Text style={styles.rowStat}>{`HCP ${formatHandicapIndex(stats[m.profileId]?.handicap ?? null)}`}</Text><Text style={styles.rowStat}>{`Avg ${stats[m.profileId]?.average ?? "—"}`}</Text></View></View>
                    </Pressable>
                    {/* Owner 2026-12-17: only that team's captain or co-captain gets the button (the organizer only on Manual). */}
                    {nextOpen(playerTeam) && (mock || (manual ? !!viewer?.isOrganizer : viewer?.captainOf === playerTeam)) && <Pressable accessibilityRole="button" disabled={live.busy} accessibilityLabel={`Draft ${m.name}`} onPress={() => { const next = nextOpen(playerTeam); if (next) { setTarget(next); void live.act({ action: "place", round: roundKey, ...next, player: m.profileId }); } }} style={styles.pick}><Text style={styles.pickText}>Draft</Text></Pressable>}
                  </View>)}
              </View>
            </ScrollView>
          </>}
        </Animated.View>}

        {settingsExpanded && <>
          <Pressable accessibilityRole="button" accessibilityLabel="Close match selection settings" onPress={() => setSettingsExpanded(false)} style={styles.settingsBackdrop} />
          <Animated.View style={[styles.settingsDrop, { paddingTop: Math.max(insets.top, 20) + 12, transform: [{ translateY: settingsSlide.interpolate({ inputRange: [0, 1], outputRange: [-screenHeight, 0] }) }] }]}>
            <View style={styles.settingsHead}><Text style={styles.selectionSettingsTitle}>{roundsTitle(pageRounds.length ? pageRounds.map((r) => r.number) : [source?.number ?? 0])} Match Selection</Text><SheetClose onPress={() => setSettingsExpanded(false)} /></View>
            <Text style={styles.selectionSettingsText}>Method: {settingsType ?? "Not set"}</Text>
            <Text style={styles.selectionSettingsText}>Date: {source?.when || "Not set"}</Text>
            {settingsType === "Ranks" && round && <Text style={styles.selectionSettingsText}>Time to select: {round.rankMinutes} min</Text>}
            {settingsType === "Response" && round && <><Text style={styles.selectionSettingsText}>Put forward: {round.putForwardMinutes} min</Text><Text style={styles.selectionSettingsText}>Response: {round.responseMinutes} min</Text></>}
            {viewer?.isOrganizer && !mock && <Pressable accessibilityRole="button" onPress={onSettings}><Text style={styles.link}>Edit Match Selection settings</Text></Pressable>}
            {viewer?.isOrganizer && data?.started && !data.confirmed && <Pressable accessibilityRole="button" disabled={live.busy} onPress={() => mock ? void live.act({ action: "reset" }).then((ok) => { if (ok) { setTarget(null); snapSheet(0); setSettingsExpanded(false); } }) : Alert.alert("Reset this round's selection?", "This deletes all selection progress for this round. You will need to start again.", [
              { text: "Cancel", style: "cancel" }, { text: "Reset selection", style: "destructive", onPress: async () => { if (await live.act({ action: "reset" })) { setTarget(null); snapSheet(0); setSettingsExpanded(false); } } },
            ])}><Text style={[styles.link, live.busy && styles.dim]}>Reset selection</Text></Pressable>}
          </Animated.View>
        </>}

        {profile && <Modal visible transparent animationType="fade" onRequestClose={() => setProfile(null)}>
          <Pressable style={styles.overlay} onPress={() => setProfile(null)}>
            <GoldBox style={styles.profile}>
              {(() => {
                return <>
                  <Avatar name={profile.name} photoUrl={profile.avatarUrl} size={56} />
                  <Text style={styles.teamName}>{profile.name}</Text>
                  <ScrollView style={{ alignSelf: "stretch", maxHeight: 420 }}><View style={styles.statList}>
                    {rowsOf(profile).map((row, i) => <View key={row.label} style={[styles.statLine, i > 0 && styles.statLineRule]}>
                      <Text style={styles.statLabel} numberOfLines={1}>{row.label}</Text><Text style={styles.statValue}>{row.value}</Text>
                    </View>)}
                  </View></ScrollView>
                </>;
              })()}
            </GoldBox>
          </Pressable>
        </Modal>}
        {matchupOpen && <MatchupStats perSide={matchupPerSide} picks={matchupPicks} onPick={(i, id) => setMatchupPicks((p) => p.map((x, k) => (k === i ? id : x)))}
          pools={[matchupPool(0), matchupPool(1)]} member={member} rowsOf={rowsOf} teamNames={[label(0), label(1)]} teamColors={[paint[0].glow, paint[1].glow]}
          round={source?.number ?? null} onClose={() => setMatchupOpen(false)} />}
      </FullScreenPage>
  );
  return embedded ? content : <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>{content}</Modal>;
}

/** Matchup Stats (owner 2026-12-17): one column per player, team against team, with a drop-down of players on each. */
function MatchupStats({ perSide, picks, onPick, pools, member, rowsOf, teamNames, teamColors, round, onClose }: {
  perSide: number; picks: (string | null)[]; onPick: (column: number, id: string) => void; pools: [SelectionMember[], SelectionMember[]];
  member: (id: string | null) => SelectionMember | undefined; rowsOf: (m: SelectionMember) => { label: string; value: string; n: number | null; higher: boolean }[];
  teamNames: [string, string]; teamColors: [string, string]; round: number | null; onClose: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [choosing, setChoosing] = useState<number | null>(null);
  // Owner 2026-12-17: every stat on the card at once (Handicap, Average score and the full list), the card as tall as it needs.
  const { height: screenHeight } = useWindowDimensions();
  const columns = picks.map((id, i) => ({ i, team: (i < perSide ? 0 : 1) as Side, who: member(id) ?? null }));
  const blank = rowsOf({ profileId: "", name: "" } as SelectionMember).map((r) => ({ ...r, value: "—", n: null }));
  const cols = columns.map((c) => (c.who ? rowsOf(c.who) : blank));
  const cell = (c: (typeof columns)[number]) => <Pressable key={c.i} accessibilityRole="button" accessibilityLabel={`${teamNames[c.team]} player: ${c.who?.name ?? "choose"}. Change`}
    onPress={() => setChoosing(c.i)} style={[styles.matchupHead, { borderBottomColor: teamColors[c.team] }]}>
    {c.who ? <Avatar name={c.who.name} photoUrl={c.who.avatarUrl} size={36} /> : <View style={styles.matchupEmpty} />}
    <Text style={styles.matchupName} numberOfLines={1}>{c.who ? c.who.name.split(" ")[0] : "Choose"}</Text>
  </Pressable>;
  const left = columns.filter((c) => c.team === 0), right = columns.filter((c) => c.team === 1);
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.overlay} onPress={onClose}>
      <Pressable onPress={() => {}} style={{ alignSelf: "stretch" }}>
      <GoldBox style={[styles.profile, styles.matchupBox]}>
        <View style={styles.matchupTop}>
          <BackButton onPress={onClose} />
          <Text style={[styles.teamName, styles.matchupTitle]} numberOfLines={1}>{round ? `Matchup Stats  Round ${round}` : "Matchup Stats"}</Text>
        </View>
        <View style={styles.matchupRow}>
          <View style={styles.matchupLabel} />
          {left.map(cell)}<Text style={styles.matchupVs}>VS</Text>{right.map(cell)}
        </View>
        <ScrollView style={{ alignSelf: "stretch", maxHeight: screenHeight * 0.72 }}><View style={styles.statList}>
          {cols[0].map((row, r) => {
            const known = cols.map((c) => c[r].n).filter((n): n is number => n != null);
            const best = known.length > 1 && new Set(known).size > 1 ? (row.higher ? Math.max(...known) : Math.min(...known)) : null;
            const value = (c: (typeof columns)[number]) => <Text key={c.i} style={[styles.statValue, styles.matchupValue, best != null && cols[c.i][r].n === best && { color: colors.goldBright }]} numberOfLines={1}>{cols[c.i][r].value}</Text>;
            return <View key={row.label} style={[styles.statLine, styles.matchupLine, r > 0 && styles.statLineRule]}>
              <Text style={[styles.statLabel, styles.matchupLabel]} numberOfLines={2}>{row.label}</Text>
              {left.map(value)}<View style={styles.matchupVsSpace} />{right.map(value)}
            </View>;
          })}
        </View></ScrollView>
      </GoldBox>
      </Pressable>
      {choosing !== null && <Modal visible transparent animationType="fade" onRequestClose={() => setChoosing(null)}>
        <Pressable style={styles.overlay} onPress={() => setChoosing(null)}>
          <GoldBox style={styles.profile}>
            <Text style={styles.teamName}>{teamNames[columns[choosing].team]}</Text>
            <ScrollView style={{ alignSelf: "stretch", maxHeight: 380 }}>
              {pools[columns[choosing].team].length ? pools[columns[choosing].team].map((m) => {
                const taken = picks.some((id, k) => id === m.profileId && k !== choosing);
                return <Pressable key={m.profileId} accessibilityRole="button" disabled={taken} onPress={() => { onPick(choosing, m.profileId); setChoosing(null); }}
                  style={[styles.matchupOption, taken && styles.dim, picks[choosing] === m.profileId && styles.matchupOptionOn]}>
                  <Avatar name={m.name} photoUrl={m.avatarUrl} size={30} /><Text style={styles.rowName} numberOfLines={1}>{m.name}</Text>
                </Pressable>;
              }) : <Text style={styles.small}>No players left</Text>}
            </ScrollView>
          </GoldBox>
        </Pressable>
      </Modal>}
    </Pressable>
  </Modal>;
}

export function SelectionReveal({ children, token, team, width, reduceMotion }: { children: ReactNode; token?: { id: number; delay: number; buzz: boolean }; team: Side; width: number; reduceMotion: boolean }) {
  const progress = useRef(new Animated.Value(1)).current;
  const last = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!token) return;
    if (token.id === last.current) { if (reduceMotion) progress.setValue(1); return; }
    last.current = token.id;
    const buzz = () => { if (token.buzz && AppState.currentState === "active") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
    if (reduceMotion) { progress.setValue(1); buzz(); return; }
    progress.setValue(0);
    const timer = setTimeout(buzz, token.delay);
    const animation = Animated.timing(progress, { toValue: 1, duration: 3000, delay: token.delay, easing: Easing.linear, useNativeDriver: true });
    animation.start();
    return () => { clearTimeout(timer); animation.stop(); };
  }, [token?.id, token?.delay, progress, reduceMotion]);
  return <Animated.View style={{ opacity: progress.interpolate({ inputRange: [0, 0.001, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [team === 0 ? -width : width, 0] }) }] }}>{children}</Animated.View>;
}

export function TeamEdgeGlow({ color, side }: { color: string; side: "left" | "right" }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const left = side === "left";
  const start = { x: left ? 0 : 1, y: 0.5 };
  const end = { x: left ? 1 : 0, y: 0.5 };
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <LinearGradient colors={[`${color}99`, `${color}40`, "transparent"]} locations={[0, 0.32, 1]} start={start} end={end} style={StyleSheet.absoluteFill} />
    <LinearGradient colors={[color, `${color}AA`, "transparent"]} locations={[0, 0.12, 1]} start={start} end={end} style={styles.teamEdgeTop} />
    <LinearGradient colors={[color, `${color}AA`, "transparent"]} locations={[0, 0.12, 1]} start={start} end={end} style={styles.teamEdgeBottom} />
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  titleRow: { justifyContent: "center" },
  pageTitle: { position: "absolute", left: 60, right: 60, fontFamily: fonts.bold, fontSize: 24, color: colors.cream, textAlign: "center" },
  summaryTop: { minHeight: 62, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, paddingVertical: 6, gap: 2 },
  startNow: { position: "absolute", right: 8, top: 8, minHeight: 32, justifyContent: "center", paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.goldBright },
  startNowText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.maroon900 },
  selectionGear: { position: "absolute", left: 8, top: 6, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  settingsBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.45)" },
  settingsDrop: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: gutter, paddingBottom: 20, gap: 8, backgroundColor: colors.boardTop, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card, borderBottomWidth: lift.goldWidth, borderColor: lift.goldLine },
  settingsHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  selectionSettingsTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  selectionSettingsText: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  summaryDate: { maxWidth: "55%", fontFamily: fonts.bold, fontSize: 12, color: colors.cream, textAlign: "center" },
  summaryCountdown: { fontFamily: fonts.semibold, fontSize: 17, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  summaryBottom: { minHeight: 76, flexDirection: "row", alignItems: "center" },
  summaryRound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 1 },
  summaryRoundTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.cream },
  roundSection: { fontFamily: fonts.semibold, fontSize: 13, color: colors.tripGold, marginBottom: -6 },
  summaryCourse: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream, textAlign: "center" },
  summaryFormat: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, textAlign: "center" },
  arrow: { width: minTap, minHeight: minTap, alignItems: "center", justifyContent: "center" },
  dots: { position: "absolute", bottom: -11, left: 0, right: 0, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.boardInk },
  dotOn: { width: 16, backgroundColor: colors.avatarGold },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, minHeight: 52 },
  back: { width: minTap, height: minTap, justifyContent: "center" },
  backText: { fontFamily: fonts.regular, fontSize: 34, color: colors.cream, marginTop: -4 },
  title: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  corner: { width: 96, alignItems: "flex-end" },
  cornerText: { fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk },
  controls: { alignItems: "center", gap: 6, paddingHorizontal: gutter, paddingBottom: 10 },
  controlsActive: { paddingTop: 2, paddingBottom: 0 },
  timer: { fontFamily: fonts.bold, fontSize: 20, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  clockInfo: { alignItems: "center", gap: 0 },
  clockTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, textAlign: "center" },
  onClock: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: colors.cream, textAlign: "center" },
  status: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, textAlign: "center" },
  actions: { flexDirection: "row", gap: 24 },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardLink, paddingVertical: 8 },
  dim: { opacity: 0.4 },
  confirm: { minHeight: 46, paddingHorizontal: 22, borderRadius: radius.pill, backgroundColor: colors.goldBright, justifyContent: "center" },
  confirmText: { fontFamily: fonts.bold, fontSize: 16, color: colors.maroon900 },
  roundPill: { minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  roundOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  roundText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  roundTextOn: { color: colors.maroon900 },
  roundInfo: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, paddingBottom: 8 },
  vsHead: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: -gutter, marginTop: 6, gap: 24 },
  vsHeadActive: { marginTop: 0 },
  teeHeading: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream, textAlign: "center", marginTop: 4 },
  teamHeadingWrap: { width: "42%" },
  teamHeading: { minHeight: 44, justifyContent: "center", paddingHorizontal: gutter },
  teamHeadingLeft: { marginLeft: -radius.card },
  teamHeadingRight: { marginRight: -radius.card },
  teamHeadingLeftInside: { paddingLeft: gutter + radius.card },
  teamHeadingRightInside: { paddingRight: gutter + radius.card },
  teamHeadingText: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream, textAlign: "center" },
  teamEdgeTop: { position: "absolute", left: 0, right: 0, top: 0, height: 1 },
  teamEdgeBottom: { position: "absolute", left: 0, right: 0, bottom: 0, height: 1 },
  teamName: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  matchList: { flexGrow: 1, justifyContent: "space-between", marginTop: 6, gap: 12 },
  vsRow: { marginHorizontal: -gutter, paddingHorizontal: gutter, paddingVertical: 10, gap: 6 },
  vsMatchHead: { alignItems: "center" },
  matchSubmit: { position: "absolute", top: 0, width: "50%", minHeight: 36, alignItems: "center", justifyContent: "center" },
  matchSubmitLeft: { left: 0 },
  matchSubmitRight: { right: 0 },
  matchSubmitText: { overflow: "hidden", paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: colors.goldBright, fontFamily: fonts.bold, fontSize: 12, color: colors.maroon900 },
  vsLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.boardGold },
  matchTeeTime: { fontFamily: fonts.regular, fontSize: 12, color: "#ffffff" },
  vsLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  vsSide: { flex: 1, gap: 6 },
  vsBox: { width: 48, height: 48 },
  vsBoxInside: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  vs: { fontFamily: fonts.bold, fontSize: 13, color: colors.boardGold },
  box: { minHeight: 48, justifyContent: "center" },
  selectedPlayer: { minHeight: 48, justifyContent: "center", paddingHorizontal: 12 },
  playerBoxLeft: { marginLeft: -gutter - radius.card },
  playerBoxRight: { marginRight: -gutter - radius.card },
  playerBoxLeftInside: { paddingLeft: 12 + radius.card },
  playerBoxRightInside: { paddingRight: 12 + radius.card },
  boxFilled: { backgroundColor: colors.boardTop },
  boxActive: { borderColor: colors.goldBright },
  boxTarget: { borderWidth: 2 },
  boxName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  boxNameLeft: { textAlign: "right" },
  boxNameRight: { textAlign: "left" },
  small: { fontFamily: fonts.regular, fontSize: 12, color: colors.boardInk },
  empty: { fontFamily: fonts.regular, fontSize: 13, color: "rgba(255,255,255,0.45)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, borderTopWidth: lift.goldWidth, borderColor: lift.goldLine, backgroundColor: colors.boardTop, paddingHorizontal: gutter, paddingBottom: 24, overflow: "hidden" },
  sheetGlowLayer: { position: "absolute", left: 0, right: 0, top: 0, height: 110, overflow: "hidden" },
  sheetGlow: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
  handle: { alignItems: "center", paddingVertical: 8, gap: 6 },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.boardBorder },
  handleText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  handleRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, minHeight: 28 },
  handleRound: { position: "absolute", left: 0, right: 0, fontFamily: fonts.bold, fontSize: 18, color: colors.white, textAlign: "center" },
  rowStats: { flexDirection: "row", gap: 10, marginTop: 1 },
  statList: { alignSelf: "stretch", marginTop: 8 },
  matchupButton: { flexShrink: 0, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright },
  matchupButtonText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.goldBright },
  matchupTop: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", minHeight: 36, paddingLeft: 8 },
  matchupTitle: { position: "absolute", left: 56, right: 56, textAlign: "center" },
  matchupBox: { width: "100%", paddingHorizontal: 10, paddingVertical: 14, gap: 8 },
  matchupLine: { paddingVertical: 6 },
  matchupRow: { alignSelf: "stretch", flexDirection: "row", alignItems: "flex-end" },
  matchupLabel: { width: 86 },
  matchupHead: { flex: 1, alignItems: "center", gap: 3, paddingBottom: 6, borderBottomWidth: 2 },
  matchupEmpty: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderStyle: "dashed", borderColor: colors.cream },
  matchupName: { fontFamily: fonts.bold, fontSize: 12, color: colors.white, maxWidth: "100%" },
  matchupVs: { width: 22, textAlign: "center", fontFamily: fonts.bold, fontSize: 11, color: colors.goldBright, paddingBottom: 24 },
  matchupVsSpace: { width: 22 },
  matchupValue: { flex: 1, textAlign: "center", fontSize: 13 },
  matchupOption: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10 },
  matchupOptionOn: { backgroundColor: "rgba(255,255,255,0.1)" },
  statLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 7 },
  statLineRule: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  statLabel: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  statValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  rowStat: { fontFamily: fonts.regular, fontSize: 11, color: "rgba(251,248,241,0.6)" },
  teamTabs: { flexDirection: "row", gap: 8, marginBottom: 8 },
  teamTab: { flex: 1, minHeight: 40, justifyContent: "center", borderWidth: 1, borderColor: colors.boardBorder, borderRadius: radius.pill },
  playerColumn: { flex: 1, minWidth: 0, gap: 4 },
  columnTitle: { fontFamily: fonts.bold, fontSize: 14, color: "#ffffff", textAlign: "center" },
  playerRow: { minHeight: 46, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", paddingVertical: 4, gap: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  playerIdentity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  listHead: { marginTop: 10, marginBottom: 4, fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  rowName: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  roundMark: { fontFamily: fonts.semibold, fontSize: 11, color: colors.boardInk },
  roundMarkOn: { color: colors.goldBright },
  pick: { minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.goldBright, justifyContent: "center" },
  pickText: { fontFamily: fonts.bold, fontSize: 14, color: colors.maroon900 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: gutter },
  profile: { alignSelf: "center", alignItems: "center", gap: 10, padding: 18, width: "86%", borderRadius: radius.card, backgroundColor: colors.maroon900, borderWidth: 1, borderColor: colors.boardBorder },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
