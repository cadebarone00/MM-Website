import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { matchPoints as sharedMatchPoints } from "@/lib/platform/pastMatchPlay";
import { SymbolView } from "expo-symbols";
import { AppleStepper } from "~/components/AppleStepper.tsx";
import React, { Fragment, useEffect, useMemo, useState } from "react";
import { TEAM_COLORS, teamColor } from "@/lib/platform/teamColors";
import { GlassSegments } from "~/components/trips/GlassSegments.tsx";
import Svg, { Path } from "react-native-svg";
import { toParLabel } from "@/lib/platform/teamWin";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { ScrollView as RNScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { COUNTING, DEFAULT_PAST_COUNT, checkDraft, teamByStrokes, draftMatchResult, forfeitWinnerOf, emptyDraft, handicapsShown, formatsFor, hasRoundScores, importSummary, isMatchRound, ownBall, playersPerSide, roundPointValues,
  type DraftStep, type ImportSummary, type PastFormat, type PastTeamWinBy, type PastTripKind, type TripDraft, type WinnerMethod } from "@/lib/platform/pastTripModel";
import { apiGet, apiJson, apiRaw } from "~/lib/api.ts";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { COURSE_DEBOUNCE_MS, courseLine, type CourseResult } from "~/lib/courses.ts";
import type { ScoringCourse } from "@/lib/platform/personalRound";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { showToast } from "~/components/Toast.tsx";
import { colors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { ImportPlayers } from "~/components/trips/ImportPlayers.tsx";
import { ImportHandEntry } from "~/components/trips/ImportHandEntry.tsx";
import { ImportScoreGrid } from "~/components/trips/ImportScorecard.tsx";
import { readPastedScores, scoreTemplateHtml, scoreTemplateText, sheetRounds } from "@/lib/platform/pastTripScoreRounds";
import * as Clipboard from "expo-clipboard";
import { DateRangeCalendar, DestinationField } from "~/components/trips/BuilderFields.tsx";

type Step = DraftStep | "remember" | "teams" | "results" | "review";
const STEP_LABELS: Record<Step, string> = { kind: "Kind", basics: "Basics", won: "How Was It Won?", results: "Results", remember: "What do you remember?", rounds: "Rounds", teams: "Teams", winner: "Who won?", players: "Players", matches: "Matches", scores: "Scores", review: "Review" };
/** The "What do you remember?" page (owner 2026-12-09). */
const REMEMBER: { value: "holes" | "matches" | "winner"; label: string }[] = [
  { value: "holes", label: "Hole by hole" }, { value: "matches", label: "Who won the matches" }, { value: "winner", label: "Who won the trip" },
];
const KINDS: { kind: PastTripKind; label: string; about: string }[] = [
  { kind: "individual", label: "Individual", about: "Everyone plays for themselves." },
  { kind: "team", label: "Team", about: "Two teams play matches." },
  { kind: "both", label: "Both", about: "Team matches plus an individual champion." },
];
const FORMAT_LABEL: Record<PastFormat, string> = { Fourball: "Fourball (Bestball)", Singles: "Singles", "Alternate Shot": "Alternate Shot", Chapman: "Chapman", Scramble: "Scramble", Shamble: "Shamble", "Stroke Play": "Stroke Play", Stableford: "Stableford", "Counting Scores": "Counting Scores" };
const STORAGE = "maroon.pastTripDraft.v1";
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const dayBefore = (s: string) => { const d = new Date(`${s}T12:00:00`); d.setDate(d.getDate() - 1); return iso(d); };
const newId = () => Crypto.randomUUID().slice(0, 12);
const numberOrNull = (v: string) => v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v);
const dayLabel = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const tripDays = (start: string, end: string) => { const days: string[] = []; if (!start || !end || end < start) return days; for (let d = start; d <= end && days.length < 31; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)) days.push(d); return days; };
/** Every page in order, whichever the trip uses. */
const ORDER: Step[] = ["kind", "basics", "won", "remember", "rounds", "teams", "players", "matches", "scores", "results", "winner", "review"];
function stepsFor(draft: TripDraft): Step[] {
  const kind = draft.kind;
  const hasMatches = !!kind && draft.rounds.some((r) => r.format && isMatchRound(kind, r.format));
  const hasScores = !!kind && draft.rounds.some((r) => r.format && hasRoundScores(kind, r.format, teamByStrokes(draft)));
  // What was remembered (owner 2026-12-09) decides the rest: hole by hole, match winners, or only who won the trip.
  const remember = draft.remember ?? "matches", matchSteps = remember !== "winner" && hasMatches;
  // Who won the matches (owner 2026-12-17): Scores asks each match round's totals too, then a Results page.
  const scores = remember === "winner" ? false : hasScores || hasMatches;
  // Only who won (owner 2026-12-12): no Rounds page; nothing on it decides anything.
  return ["kind", "basics", "won", "remember", ...(remember === "winner" ? [] : ["rounds" as const]), ...(kind && kind !== "individual" ? ["teams" as const] : []), "players",
    ...(matchSteps ? ["matches" as const] : []), ...(scores ? ["scores" as const] : []),
    // Hole by hole with matches (owner 2026-12-12): a Results page after Scores shows each match's worked-out winner.
    ...(remember !== "winner" && hasMatches ? ["results" as const] : []), ...(remember === "winner" ? ["winner" as const] : []), "review"];
}

/**
 * Golf Trips → Import past trip in the app (website ImportWalkthrough, project_specs.md Golf Trips part 2g slice 3): the
 * same seven short steps — kind, basics, rounds, players, matches, scores, review — then Add trip. The same checks as the
 * website and server (`checkDraft`, `importSummary`) run on every step; the server checks again and saves it through
 * /api/golf-trips/import. The draft is kept on this phone, so leaving and coming back picks up where you were. (The
 * spreadsheet upload stays on the website.)
 */
export default function ImportTrip() {
  useLightStatusBar();
  // Trip Settings → Archive → Import Old Trip (owner 2026-12-23): the trip folder this import lands in.
  const { folder } = useLocalSearchParams<{ folder?: string }>();
  const [draft, setDraft] = useState<TripDraft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<Step>("kind");
  const [tried, setTried] = useState<Partial<Record<Step, boolean>>>({});
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [me, setMe] = useState("");
  // Which player is me (owner 2026-12-14): known from my profile, never asked. Matches my username, else my display name.
  const [mine, setMine] = useState<{ username: string; name: string; photoUrl: string | null } | null>(null);
  useEffect(() => {
    void apiGet<MyProfileReply>("/api/app/profile").then((r) => {
      const page = r.ok ? r.data.page : undefined;
      if (page?.status === "ok") setMine({ username: page.profile.identity.username, name: page.profile.identity.displayName, photoUrl: page.profile.identity.avatarSrc ?? null });
    });
  }, []);
  // I'm always on the trip and, on a team trip, always on a team (owner 2026-12-14): added on Team 1 if I'm missing,
  // moved onto Team 1 if I have no team. Dragging me to the other team or removing my card (skipMe) is kept.
  useEffect(() => {
    if (!mine || !draft.kind) return;
    const onTeams = draft.kind !== "individual";
    const named = draft.players.filter((p) => p.name.trim());
    const found = named.find((p) => p.id === me)
      ?? named.find((p) => !p.profileId && p.username && p.username === mine.username)
      ?? named.find((p) => !p.profileId && p.name.trim().toLowerCase() === mine.name.trim().toLowerCase());
    if (found) {
      if (found.id !== me) setMe(found.id);
      if (onTeams && found.team === null) update((d) => { const p = d.players.find((x) => x.id === found.id); if (p) p.team = 0; });
      return;
    }
    if (draft.skipMe) return;
    const id = newId();
    update((d) => { d.players.unshift({ id, name: mine.name, username: mine.username, photoUrl: mine.photoUrl, handicap: null, team: onTeams ? 0 : null }); });
    setMe(id);
  }, [mine, draft.kind, draft.players, draft.skipMe, me]); // eslint-disable-line react-hooks/exhaustive-deps -- update is stable enough here
  const [holding, setHolding] = useState(false);
  const [scoreMode, setScoreMode] = useState<"hand" | "sheet">("hand");
  const [sheetNote, setSheetNote] = useState("");
  /**
   * Copy and paste (owner 2026-12-09, "#2", no Google sign-in): Copy template puts this trip's scorecards on the
   * clipboard (paste into Google Sheets / Excel / Numbers); Paste scores reads the filled-in grid back onto the cards.
   */
  const copyTemplate = async () => {
    const rounds = sheetRounds(draft);
    if (!rounds.length) { setSheetNote("No rounds need scores."); return; }
    // Styled (borders, Balata colors) for Google Sheets / Excel; iOS keeps a plain-text copy alongside it.
    const styled = await Clipboard.setStringAsync(scoreTemplateHtml(rounds), { inputFormat: Clipboard.StringFormat.HTML }).catch(() => false);
    if (!styled) await Clipboard.setStringAsync(scoreTemplateText(rounds));
    // A pop-up so it's clear it worked (owner 2026-12-14).
    setSheetNote("");
    Alert.alert("Template Copied", "The template has been copied to your clipboard. Paste it into cell A1 of a sheet, fill it in, then copy it all and tap Paste scores.");
  };
  const pasteScores = async () => {
    const got = readPastedScores(await Clipboard.getStringAsync(), sheetRounds(draft));
    update((d) => {
      for (const p of got.players) {
        d.scores = d.scores.filter((x) => !(x.round === p.round && x.player === p.player));
        d.scores.push({ round: p.round, player: p.player, total: p.total, holes: p.holes, ...(p.putts ? { putts: p.putts } : {}), ...(p.fairway ? { fairway: p.fairway } : {}), ...(p.green ? { green: p.green } : {}) });
      }
      // Everything pasted is kept, stats included, whatever the Stats switches say (owner 2026-12-14): a switch only
      // shows or hides them, and stats-off rounds just aren't saved with the trip.
      for (const x of got.sides) { const m = d.matches.find((y) => y.id === x.match); if (m) { const both = m.sideHoles ?? [Array(18).fill(null), Array(18).fill(null)]; both[x.side] = x.holes; m.sideHoles = [both[0], both[1]]; } }
    });
    if (got.problems.length) { setSheetNote(""); Alert.alert("Some Scores Didn't Paste", got.problems.slice(0, 6).map((m) => `• ${m}`).join("\n")); }
    else setSheetNote(`Filled in ${got.players.length + got.sides.length} rows.`);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void AsyncStorage.getItem(STORAGE).then((saved) => { if (saved) { try { const d = { ...emptyDraft(), ...JSON.parse(saved) } as TripDraft; setDraft(d); if (d.kind) setStep("basics"); } catch { /* start fresh */ } } setLoaded(true); }); }, []);
  useEffect(() => { if (loaded) void AsyncStorage.setItem(STORAGE, JSON.stringify(draft)).catch(() => {}); }, [draft, loaded]);
  const update = (change: (d: TripDraft) => void) => setDraft((d) => { const next = JSON.parse(JSON.stringify(d)) as TripDraft; change(next); return next; });
  const steps = stepsFor(draft);
  // How Was It Won? answers the spreadsheet path never asks for, so they're checked here (owner 2026-12-12).
  // The Handicaps switches start off (owner 2026-12-12): set once, the first time How Was It Won? opens.
  useEffect(() => {
    if (step === "won" && (draft.handicaps === undefined || (draft.kind !== "individual" && draft.teamHandicaps === undefined)))
      update((d) => { d.handicaps ??= false; if (d.kind !== "individual") d.teamHandicaps ??= false; });
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps -- only when the page opens
  const wonMissing = draft.kind !== "individual" && !draft.teamWinBy ? ["Pick how the team winner is decided."] : [];
  // Players (owner 2026-12-14): every spot filled before moving on.
  const spotsLeft = Math.max(draft.playerCount ?? 0, draft.players.length) - draft.players.filter((p) => p.name.trim()).length;
  const playersMissing = spotsLeft > 0 ? [`${spotsLeft} open ${spotsLeft === 1 ? "spot" : "spots"}: add ${spotsLeft === 1 ? "a player" : "players"}, or lower the number.`] : [];
  // A page the trip no longer has (an answer changed while on it): count it as the nearest earlier page, so Back never exits.
  const later = steps.findIndex((x) => ORDER.indexOf(x) > ORDER.indexOf(step));
  const at = steps.includes(step) ? steps.indexOf(step) : later === -1 ? steps.length - 1 : Math.max(0, later - 1);
  const checked = useMemo(() => checkDraft(draft, today()), [draft]);
  // Team-name problems show on the Teams page; the rest by their step.
  const problemsFor = (s: Step) => checked.problems.filter((p) => s === "teams" ? p.teams === true : p.step === s && !(p.teams && steps.includes("teams")));
  const go = (s: Step) => { setError(""); setStep(s); if (s === "review" && checked.trip) setSummary(importSummary(checked.trip)); };
  // Import errors pop up (owner 2026-12-14) instead of sitting at the bottom of the page.
  const popUp = (messages: string[]) => Alert.alert("Fix These First", messages.slice(0, 6).map((m) => `• ${m}`).join("\n") + (messages.length > 6 ? `\n…and ${messages.length - 6} more` : ""));
  /** Matches step (owner 2026-12-19): a side short of players asks Forfeit or Add Players instead of a forfeit button. */
  const shortSides = () => {
    if (step !== "matches" || !draft.kind) return [];
    const out: { id: string; text: string }[] = [];
    for (const r of draft.rounds) {
      if (!r.format || !isMatchRound(draft.kind, r.format)) continue;
      const per = playersPerSide(r.format);
      draft.matches.filter((m) => m.round === r.number).forEach((m, k) => {
        if (m.forfeit !== undefined) return;
        const short = ([0, 1] as const).filter((s) => m.sides[s].length < per);
        if (short.length !== 1) return;
        const who = draft.kind !== "individual" ? draft.teamNames[short[0]].trim() || `Team ${short[0] + 1}` : `Player ${short[0] + 1}`;
        out.push({ id: m.id, text: `Round ${r.number} Match ${k + 1}: ${who}` });
      });
    }
    return out;
  };
  const next = () => {
    const short = shortSides();
    if (short.length) {
      Alert.alert("Missing Players", short.map((x) => x.text).join("\n"), [
        { text: "Add Players", style: "cancel" },
        { text: "Forfeit", style: "destructive", onPress: () => update((d) => { for (const x of short) { const m = d.matches.find((y) => y.id === x.id); if (!m) continue;
          const per = playersPerSide(d.rounds.find((r) => r.number === m.round)!.format as PastFormat);
          m.sides = m.sides.map((side) => side.length < per ? [] : side) as [string[], string[]]; m.forfeit = true; m.winner = null; delete m.nassau; } }) },
      ]);
      return;
    }
    const missing = [...(step === "won" ? wonMissing : []), ...(step === "players" ? playersMissing : []), ...(step !== "review" ? problemsFor(step).map((p) => p.message) : [])];
    if (missing.length) { setTried((t) => ({ ...t, [step]: true })); popUp(missing); return; }
    go(steps[Math.min(steps.length - 1, at + 1)]);
  };
  const startOver = () => Alert.alert("Start over?", "Everything you've entered for this trip is cleared.", [{ text: "Keep going", style: "cancel" }, { text: "Start over", style: "destructive", onPress: () => { setDraft(emptyDraft()); setTried({}); setSummary(null); setMe(""); go("kind"); } }]);
  const addTrip = async () => {
    setBusy(true); setError("");
    const r = await apiRaw<{ ok?: boolean; tripId?: string; addedToFolder?: boolean; error?: string; draftProblems?: { message: string }[] }>("/api/golf-trips/import", { method: "POST", body: { action: "create", draft, me, requestId: Crypto.randomUUID(), ...(folder ? { folderId: folder } : {}) } });
    setBusy(false);
    if ((r.status === 200 || r.status === 201) && r.body?.ok && r.body.tripId) {
      await AsyncStorage.removeItem(STORAGE).catch(() => {});
      if (r.body.addedToFolder === false) showToast("Saved, but not added to this trip. Add it with Already in the app.");
      router.replace({ pathname: "/trips/lobby", params: { id: r.body.tripId, name: draft.name } }); return; }
    showToast("Couldn't add the trip. " + (r.status === 0 ? "We couldn't reach the server. Check your connection and try again." : r.body?.draftProblems?.[0]?.message ?? r.body?.error ?? "We couldn't save the trip. Try again."));
  };
  const kind = draft.kind, team = kind !== null && kind !== "individual";
  // The Nassau switch (owner 2026-12-14) sets every 18-hole match round while points decide a winner; 9-hole rounds stay Regular.
  useEffect(() => {
    if (draft.nassau === undefined || !kind) return;
    const points = (kind !== "individual" && draft.teamWinBy === "points") || (kind !== "team" && draft.method === "Most match points");
    const want = (r: TripDraft["rounds"][number]) => points && draft.nassau && r.holes !== 9 && !!r.format && isMatchRound(kind, r.format);
    if (draft.rounds.every((r) => (r.points === "nassau") === want(r))) return;
    update((d) => { for (const r of d.rounds) { if (want(r)) r.points = "nassau"; else delete r.points; } });
  }, [draft.nassau, draft.rounds, draft.teamWinBy, draft.method, kind]); // eslint-disable-line react-hooks/exhaustive-deps -- update is stable enough here
  // Points per match and the Nassau split (owner 2026-12-24) go on every match round, like the Nassau switch; a single
  // round can be changed later in Edit Results.
  useEffect(() => {
    if (!kind) return;
    const per = draft.pointsPerMatch, split = draft.nassauPoints;
    const match = (r: TripDraft["rounds"][number]) => !!r.format && isMatchRound(kind, r.format);
    const wantPer = (r: TripDraft["rounds"][number]) => match(r) && per !== undefined && per !== 1 ? per : undefined;
    const wantSplit = (r: TripDraft["rounds"][number]) => match(r) && r.points === "nassau" && r.holes !== 9 && split ? split : undefined;
    if (draft.rounds.every((r) => r.pointsPerMatch === wantPer(r) && JSON.stringify(r.nassauPoints) === JSON.stringify(wantSplit(r)))) return;
    update((d) => { for (const r of d.rounds) {
      const p = wantPer(r), sp = wantSplit(r);
      if (p === undefined) delete r.pointsPerMatch; else r.pointsPerMatch = p;
      if (sp === undefined) delete r.nassauPoints; else r.nassauPoints = [...sp];
    } });
  }, [draft.pointsPerMatch, draft.nassauPoints, draft.rounds, kind]); // eslint-disable-line react-hooks/exhaustive-deps -- update is stable enough here
  // Matches page (owner 2026-12-09: "the app has to do the math for how many matches there are per round"): each match
  // round gets one card per pairing it can hold — the smaller team ÷ players a side (everyone ÷ 2 for an individual
  // trip's Singles). Cards already filled in stay; extra empty ones go. No add / remove (owner 2026-12-14): Forfeit Match instead.
  useEffect(() => {
    if (step !== "matches" || !kind) return;
    const named = draft.players.filter((p) => p.name.trim());
    const plan = draft.rounds.filter((r) => r.format && isMatchRound(kind, r.format)).map((r) => {
      const per = playersPerSide(r.format as PastFormat);
      const want = team ? Math.floor(Math.min(...([0, 1] as const).map((t) => named.filter((p) => p.team === t).length)) / per) : Math.floor(named.length / (2 * per));
      const have = draft.matches.filter((m) => m.round === r.number);
      return { round: r.number, add: Math.max(0, want - have.length), drop: have.filter((m) => m.forfeit === undefined && !m.sides[0].length && !m.sides[1].length && m.winner === null).slice(0, Math.max(0, have.length - want)).map((m) => m.id) };
    });
    if (!plan.some((x) => x.add || x.drop.length)) return;
    update((d) => {
      for (const x of plan) {
        d.matches = d.matches.filter((m) => !x.drop.includes(m.id));
        for (let k = 0; k < x.add; k++) d.matches.push({ id: newId(), round: x.round, sides: [[], []], winner: null });
      }
    });
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps -- once each time the Matches page opens
  const days = tripDays(draft.startDate, draft.endDate);
  const named = draft.players.filter((p) => p.name.trim());

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      {/* Players: sideways drags move players between teams, so swipe-back works from the left edge only (owner 2026-12-09). */}
      <Stack.Screen options={{ fullScreenGestureEnabled: step !== "players" }} />
      <View style={styles.top}>
        <Pressable accessibilityRole="button" onPress={() => at > 0 ? go(steps[at - 1]) : router.back()} style={styles.topButton}><Text style={styles.link}>‹ {at > 0 ? "Back" : "Golf Trips"}</Text></Pressable>
        <Text style={styles.count}>Step {at + 1} of {steps.length}</Text>
        <Pressable accessibilityRole="button" onPress={startOver} style={styles.topButton}><Text style={styles.link}>Start over</Text></Pressable>
      </View>
      <View style={styles.progress}><View style={[styles.progressFill, { width: `${((at + 1) / steps.length) * 100}%` }]} /></View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView scrollEnabled={!holding} keyboardDismissMode="on-drag" contentContainerStyle={{ padding: gutter, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {/* Stats only when hole by hole was remembered (owner 2026-12-12). */}
          {step === "rounds" && draft.rounds.length > 0 && draft.remember === "holes" ? <View style={styles.titleRow}>
            <Text style={[styles.title, { flex: 1 }]}>{STEP_LABELS[step]}</Text>
            {/* Stats for every round (owner 2026-12-09); each round also has its own switch. */}
            <Text style={styles.statsLabel}>Stats</Text>
            <Switch value={draft.rounds.some((r) => r.stats !== false)} onValueChange={(on) => update((d) => { d.rounds.forEach((r) => { if (on) delete r.stats; else r.stats = false; }); })}
              trackColor={{ true: colors.goldBright }} accessibilityLabel="Stats for all rounds" />
          </View> : <Text style={styles.title}>{step === "kind" ? "What kind of trip was it?" : STEP_LABELS[step]}</Text>}

          {step === "kind" && KINDS.map((k) => <Pressable key={k.kind} accessibilityRole="radio" accessibilityState={{ checked: draft.kind === k.kind }}
            onPress={() => { update((d) => { d.kind = k.kind; if (k.kind === "individual") d.matches = []; }); go("basics"); }} style={[styles.card, draft.kind === k.kind && styles.cardOn]}>
            <Text style={styles.cardTitle}>{k.label}</Text><Text style={styles.muted}>{k.about}</Text></Pressable>)}

          {step === "remember" && REMEMBER.map((c) => <Pressable key={c.value} accessibilityRole="radio" accessibilityState={{ checked: (draft.remember ?? "") === c.value }}
            // The page after this one depends on the answer (owner 2026-12-12: "Who won the trip" has no Rounds page).
            onPress={() => { update((d) => { d.remember = c.value; }); const after = stepsFor({ ...draft, remember: c.value }); go(after[after.indexOf("remember") + 1]); }} style={[styles.card, draft.remember === c.value && styles.cardOn]}>
            <Text style={styles.cardTitle}>{c.label}</Text></Pressable>)}


          {step === "winner" && <>
            {team && <><Text style={styles.label}>Team</Text>
              <Dropdown label="Winning team" placeholder="Who won?" items={[["0", draft.teamNames[0].trim() || "Team 1"], ["tied", "Tied"], ["1", draft.teamNames[1].trim() || "Team 2"]]}
                value={draft.winner?.team === undefined ? "" : String(draft.winner.team)} onChange={(v) => update((d) => { d.winner = { ...d.winner, team: v === "tied" ? "tied" : (Number(v) as 0 | 1) }; })} /></>}
            {kind !== "team" && <><Text style={styles.label}>Champion</Text>
              <Dropdown label="Champion" placeholder="Who won?" items={named.map((p) => [p.id, p.name] as [string, string])}
                value={draft.winner?.champion ?? ""} onChange={(v) => update((d) => { d.winner = { ...d.winner, champion: v }; })} /></>}
          </>}

          {step === "basics" && <>
            <Field label="Trip name" value={draft.name} placeholder="Spring Golf Trip" onChange={(v) => update((d) => { d.name = v; })} />
            {/* Cities drop down while typing (owner 2026-12-08), the trip builder's destination search. */}
            <DestinationField label="Where" details={false} compact value={draft.place} onChange={(v) => update((d) => { d.place = v; })} />
            {/* One calendar (owner 2026-12-08): tap the first day, then the last; the days between are highlighted. */}
            <DateRangeCalendar compact start={draft.startDate} end={draft.endDate} max={dayBefore(today())} onChange={(r) => update((d) => { d.startDate = r.start ?? ""; d.endDate = r.end ?? ""; })} />
          </>}

          {/* How Was It Won? (owner 2026-12-12): plain rows, the pick in gold, only the questions that fit the trip. */}
          {step === "won" && <>

            {/* Each winner has its own small Handicaps switch (owner 2026-12-12): an individual gross title can sit beside a net team side. */}
            {kind !== "team" && <><View style={styles.questionRow}><Text style={[styles.question, { flex: 1 }]}>Individual Winner</Text>
              <Text style={styles.statsSmall}>Handicaps</Text>
              <Switch style={styles.smallSwitch} value={draft.handicaps === true} trackColor={{ true: colors.goldBright }} accessibilityLabel="Individual handicaps"
                onValueChange={(on) => update((d) => { d.handicaps = on; if (!on && d.method === "Lowest net total") d.method = null; })} /></View>
              <Choices label="Individual Winner" items={INDIVIDUAL_WIN.filter(([v]) => draft.handicaps === true || v !== "Lowest net total")} value={draft.method ?? ""} onChange={(m) => update((d) => { d.method = m as WinnerMethod; })} /></>}
            {kind !== "individual" && <><View style={styles.questionRow}><Text style={[styles.question, { flex: 1 }]}>Team Winner</Text>
              <Text style={styles.statsSmall}>Handicaps</Text>
              <Switch style={styles.smallSwitch} value={draft.teamHandicaps === true} trackColor={{ true: colors.goldBright }} accessibilityLabel="Team handicaps"
                onValueChange={(on) => update((d) => { d.teamHandicaps = on; })} /></View>
              <Choices label="Team Winner" items={TEAM_WIN} value={draft.teamWinBy ?? ""}
                onChange={(v) => update((d) => { d.teamWinBy = v as PastTeamWinBy | "points"; if (v === "counting") d.teamWinCount = d.teamWinCount ?? 4; else delete d.teamWinCount; })} />
              {draft.teamWinBy === "counting" && <View style={styles.countRow}>
                <Text style={[styles.value, { flex: 1 }]}>Scores That Count Per Team</Text>
                <Text style={styles.countValue} accessibilityLiveRegion="polite">{draft.teamWinCount ?? 4}</Text>
                <AppleStepper label="scores that count" minusDisabled={(draft.teamWinCount ?? 4) <= 1} plusDisabled={(draft.teamWinCount ?? 4) >= 8}
                  onMinus={() => update((d) => { d.teamWinCount = Math.max(1, (d.teamWinCount ?? 4) - 1); })} onPlus={() => update((d) => { d.teamWinCount = Math.min(8, (d.teamWinCount ?? 4) + 1); })} />
              </View>}</>}
            {/* Points (owner 2026-12-14): Regular or Nassau here, for every match round; no separate Points page. */}
            {((kind !== "individual" && draft.teamWinBy === "points") || (kind !== "team" && draft.method === "Most match points")) && <View style={styles.questionRow}>
              <Text style={[styles.value, { flex: 1 }]}>{draft.nassau ? "Nassau: Front, Back, Overall" : `Regular: ${pts(draft.pointsPerMatch ?? 1)} Point${(draft.pointsPerMatch ?? 1) === 1 ? "" : "s"} A Match`}</Text>
              <Text style={styles.statsSmall}>Nassau</Text>
              <Switch style={styles.smallSwitch} value={draft.nassau === true} trackColor={{ true: colors.goldBright }} accessibilityLabel="Nassau"
                onValueChange={(on) => update((d) => { d.nassau = on; })} /></View>}
            {/* Points per match and the Nassau split (owner 2026-12-24), in halves from 0.5 (0 for a Nassau part) to 10. */}
            {((kind !== "individual" && draft.teamWinBy === "points") || (kind !== "team" && draft.method === "Most match points")) && <>
              <PointsRow label="Points Per Match" value={draft.pointsPerMatch ?? 1} min={0.5} onChange={(v) => update((d) => { if (v === 1) delete d.pointsPerMatch; else d.pointsPerMatch = v; })} />
              {draft.nassau && (["Front 9", "Back 9", "Overall"] as const).map((part, k) => {
                const split = draft.nassauPoints ?? roundPointValues({ points: "nassau", pointsPerMatch: draft.pointsPerMatch }).nassau!;
                return <PointsRow key={part} label={`${part} Points`} value={split[k]} min={0}
                  onChange={(v) => update((d) => { d.nassauPoints = split.map((x, j) => j === k ? v : x) as [number, number, number]; })} />;
              })}
            </>}
          </>}

          {step === "rounds" && kind && <>
            {draft.rounds.map((r, i) => <GoldBox key={r.number} style={styles.card}>
              <View style={styles.cardHead}><Text style={[styles.cardTitle, { flex: 1 }]}>Round {r.number}</Text>
                {draft.remember === "holes" && <><Text style={styles.statsSmall}>Stats</Text>
                <Switch style={styles.smallSwitch} value={r.stats !== false} onValueChange={(on) => update((d) => { if (on) delete d.rounds[i].stats; else d.rounds[i].stats = false; })}
                  trackColor={{ true: colors.goldBright }} accessibilityLabel={`Round ${r.number} stats`} /></>}
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove round ${r.number}`} onPress={() => update((d) => { d.rounds.splice(i, 1); d.matches = d.matches.filter((m) => m.round !== r.number); d.scores = d.scores.filter((s) => s.round !== r.number); })}><Text style={styles.bad}>Remove</Text></Pressable></View>
              <Text style={styles.label}>Date</Text>
              <Dropdown label={`Round ${r.number} date`} items={[["", "Not sure"], ...days.map((day) => [day, dayLabel(day)] as [string, string])]} value={r.date ?? ""} onChange={(v) => update((d) => { d.rounds[i].date = v || null; })} />
              {/* The course from the library (owner 2026-12-08): its scorecard gives every hole's par, so no par boxes. */}
              <CourseField round={r.number} name={r.course} pars={r.holePars ?? null} onPick={(c) => update((d) => { const full = c.par.length === 18, nine = c.par.length === 9; d.rounds[i].course = c.name; d.rounds[i].holePars = full ? c.par : nine ? [...c.par, ...Array<null>(9).fill(null)] : null; d.rounds[i].par = c.par.length ? c.par.reduce((a, b) => a + b, 0) : null; if (nine) d.rounds[i].holes = 9; else delete d.rounds[i].holes; d.rounds[i].strokeIndex = c.strokeIndex ?? null; })}
                onTyped={(name) => update((d) => { d.rounds[i].course = name; d.rounds[i].holePars = null; d.rounds[i].par = null; delete d.rounds[i].holes; })} />
              <Text style={styles.label}>Format</Text>
              <Dropdown label={`Round ${r.number} format`} placeholder="Pick a format" items={formatsFor(kind).map((f) => [f, FORMAT_LABEL[f]] as [string, string])} value={r.format ?? ""} onChange={(f) => update((d) => { d.rounds[i].format = f as PastFormat; if (f === COUNTING) d.rounds[i].count ??= DEFAULT_PAST_COUNT; })} />
              {/* Counting Scores (owner 2026-12-08, as in the trip builder): how many of each team's scores count. */}
              {r.format === COUNTING && <Field label="Scores that count" value={r.count == null ? "" : String(r.count)} placeholder={String(DEFAULT_PAST_COUNT)} number onChange={(v) => update((d) => { d.rounds[i].count = numberOrNull(v); })} />}
              {/* Only a course typed in (not in the library) asks for its par. */}
              {kind !== "team" && r.course && (r.holePars ?? []).filter((h) => h !== null).length < (r.holes === 9 ? 9 : 18) && <Field label="Par" value={r.par === null ? "" : String(r.par)} placeholder="72" number onChange={(v) => update((d) => { d.rounds[i].par = numberOrNull(v); })} />}
            </GoldBox>)}
            <Pressable accessibilityRole="button" onPress={() => update((d) => { const n = Math.max(0, ...d.rounds.map((x) => x.number)) + 1; const last = d.rounds.at(-1); d.rounds.push({ number: n, date: null, course: last?.course ?? "", format: last?.format ?? null, par: last?.par ?? null, holePars: last?.holePars ?? null, ...(last?.holes === 9 ? { holes: 9 as const } : {}) }); })} style={styles.add}><Text style={styles.addText}>+ Add round</Text></Pressable>
          </>}

          {/* Teams, then Players (owner 2026-12-09): the team names on their own page. */}
          {step === "teams" && <>
            {/* Each team name with a small color box beside it (owner 2026-12-14): tap it for the palette. */}
            {([0, 1] as const).map((t) => <View key={t} style={styles.teamRow}>
              <View style={{ flex: 1 }}><Field label={`Team ${t + 1} name`} value={draft.teamNames[t]} placeholder={t ? "Palms" : "Pines"} onChange={(v) => update((d) => { d.teamNames[t] = v; })} /></View>
              <TeamColorBox team={t} value={draft.teamColors?.[t] ?? null} onPick={(id) => update((d) => { const both: [string | null, string | null] = d.teamColors ?? [null, null]; both[t] = id; d.teamColors = both; })} />
            </View>)}
          </>}
          {step === "players" && <ImportPlayers players={draft.players} team={team} teamNames={draft.teamNames} showHcp={handicapsShown(draft)}
            count={Math.max(draft.playerCount ?? 4, draft.players.length)} onCount={(n) => update((d) => { d.playerCount = n; })}
            onAdd={(player, mine) => { const id = newId(); update((d) => { d.players.push({ id, ...player }); }); if (mine) setMe(id); }}
            onDragging={setHolding} onMe={setMe}
            onPlace={(id, t, index) => update((d) => {
              // Move to team `t` at `index` among that team's players (the list order is the column order).
              const at = d.players.findIndex((x) => x.id === id); if (at < 0) return;
              const [p] = d.players.splice(at, 1); p.team = t;
              const mates = d.players.filter((x) => (x.team ?? 0) === t);
              const before = mates[index];
              d.players.splice(before ? d.players.indexOf(before) : d.players.length, 0, p);
            })}
            onChange={(id, change) => update((d) => { const p = d.players.find((x) => x.id === id); if (p) Object.assign(p, change); })}
            onRemove={(id) => update((d) => { if (id === me) d.skipMe = true; d.players = d.players.filter((x) => x.id !== id); d.matches.forEach((m) => { m.sides = [m.sides[0].filter((x) => x !== id), m.sides[1].filter((x) => x !== id)]; }); d.scores = d.scores.filter((s) => s.player !== id); })} />}

          {step === "matches" && kind && draft.rounds.filter((r) => r.format && isMatchRound(kind, r.format)).map((r) => {
            const per = playersPerSide(r.format as PastFormat);
            const side = (s: 0 | 1) => named.filter((p) => !team || p.team === s);
            const label = (s: 0 | 1) => team ? draft.teamNames[s].trim() || `Team ${s + 1}` : `Player ${s + 1}`;
            // Cleaner matches (owner 2026-12-19): no sentences; format on the right; team-coloured sides; tap boxes for the winner.
            let n = 0;
            return <GoldBox key={r.number} style={styles.card}>
              <View style={styles.mRoundHead}>
                <Text style={styles.mRound}>Round {r.number}</Text>
                <Text style={styles.mFormat} numberOfLines={1}>{FORMAT_LABEL[r.format as PastFormat]}</Text>
              </View>
              {r.course.trim() ? <Text style={styles.mCourse} numberOfLines={1}>{courseDisplayName(r.course)}</Text> : null}
              {draft.matches.map((m, i) => {
                if (m.round !== r.number) return null;
                n += 1;
                const taken = new Set(draft.matches.filter((o) => o.round === r.number && o.id !== m.id).flatMap((o) => [...o.sides[0], ...o.sides[1]]));
                const pickFor = (s: 0 | 1, slot: number) => <Dropdown key={slot} label={`${label(s)} player ${slot + 1}`} placeholder="Player"
                  items={side(s).filter((p) => !taken.has(p.id) && (m.sides[s][slot] === p.id || !m.sides[s].includes(p.id))).map((p) => [p.id, p.name] as [string, string])}
                  value={m.sides[s][slot] ?? ""}
                  onChange={(id) => update((d) => {
                    const slots = Array.from({ length: per }, (_, k) => d.matches[i].sides[s][k] ?? ""); slots[slot] = id; d.matches[i].sides[s] = slots.filter(Boolean);
                    // Filling a forfeited side back in undoes the forfeit (owner 2026-12-19).
                    if (d.matches[i].forfeit === true && d.matches[i].sides.every((x) => x.length === per)) delete d.matches[i].forfeit;
                  })} />;
                const nameOf = (s: 0 | 1) => team ? label(s) : named.find((p) => p.id === m.sides[s][0])?.name.split(" ")[0] ?? label(s);
                const forfeit = m.forfeit !== undefined;
                return <View key={m.id} style={styles.match}>
                  <View style={styles.mHead}>
                    <Text style={styles.mNumber}>MATCH {n}</Text>
                    {forfeit && <Text style={styles.mForfeit}>FORFEIT</Text>}
                  </View>
                  <View style={styles.versus}>
                    {([0, 1] as const).map((s) => <View key={s} style={styles.versusSide}>
                      <View style={[styles.mSideBar, { backgroundColor: sideColor(draft, s) }]} />
                      <Text style={[styles.mSideName, { color: sideColor(draft, s) }]} numberOfLines={1}>{label(s)}</Text>
                      {Array.from({ length: per }, (_, slot) => pickFor(s, slot))}
                    </View>).reduce<React.ReactNode[]>((all, el, k) => k ? [...all, <View key="vs" style={styles.vsDot}><Text style={styles.vs}>VS</Text></View>, el] : [el], [])}
                  </View>
                  {m.forfeit === true ? null : forfeit ? <ResultBoxes title="Forfeited" names={[nameOf(0), nameOf(1)]} halved={false} value={m.forfeit as 0 | 1}
                    onPick={(v) => update((d) => { d.matches[i].forfeit = v === 1 ? 1 : 0; })} />
                    : (draft.remember ?? "matches") === "matches" && <WinnerPick match={m} nassau={r.points === "nassau" && r.holes !== 9} names={[nameOf(0), nameOf(1)]}
                      onChange={(change) => update((d) => { Object.assign(d.matches[i], change); })} />}
                </View>;
              })}
            </GoldBox>;
          })}

          {/* Scorecards per round, or the spreadsheet (owner 2026-12-09: no more hundreds of loose boxes). */}
          {/* By Hand or Spreadsheet (owner 2026-12-19): By Hand types one box after another; Spreadsheet keeps the template and the wide sheet. */}
          {step === "scores" && kind && <>
            <View style={styles.modeTabs}>{(["hand", "sheet"] as const).map((m) => <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: scoreMode === m }}
              onPress={() => setScoreMode(m)} style={[styles.modeTab, scoreMode === m && styles.modeTabOn]}>
              <Text style={[styles.modeText, scoreMode === m && styles.modeTextOn]}>{m === "hand" ? "By Hand" : "Spreadsheet"}</Text></Pressable>)}</View>
            {scoreMode === "hand" && sheetRounds(draft).length > 0 && <ImportHandEntry rounds={sheetRounds(draft)} draft={draft} update={update} />}
          </>}
          {step === "scores" && kind && scoreMode === "sheet" && <>
            <View style={styles.sheetButtons}>
              <Pressable accessibilityRole="button" onPress={() => void copyTemplate()} style={[styles.add, { flex: 1 }]}><Text style={styles.addText}>Copy template</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => void pasteScores()} style={[styles.add, { flex: 1 }]}><Text style={styles.addText}>Paste scores</Text></Pressable>
            </View>
            {sheetNote ? <Text style={styles.muted}>{sheetNote}</Text> : null}
            {/* One wide sheet: every round side by side, a row per player (owner 2026-12-12). */}
            {sheetRounds(draft).length > 0 && <ImportScoreGrid rounds={sheetRounds(draft)} draft={draft} update={update} />}
          </>}

          {/* Results (owner 2026-12-12): each match's winner, worked out from the holes on the Scores page. */}
          {/* Results as a scoreboard (owner 2026-12-14): team totals on top, then each round's matches side by side. */}
          {step === "results" && kind && <ResultsView draft={draft} kind={kind} team={team} />}

          {step === "review" && (checked.problems.length > 0 ? <>
            <Text style={styles.muted}>A few things to fix first:</Text>
            {checked.problems.map((p, i) => <Pressable key={i} accessibilityRole="button" onPress={() => { setTried((t) => ({ ...t, [p.step]: true })); go(p.step); }} style={styles.problem}>
              <Text style={styles.problemText}>{p.message}</Text><Text style={styles.link}>Fix</Text></Pressable>)}
          </> : summary && <>
            <GoldBox style={styles.card}>
              <Text style={styles.cardTitle}>{summary.name}</Text><Text style={styles.muted}>{summary.place}</Text>
              <Fact label="Players" value={String(summary.players.length)} /><Fact label="Rounds" value={String(summary.roundCount)} />
              {summary.teams && <Fact label={`${summary.teams.names[0]} – ${summary.teams.names[1]}`} value={summary.teams.byStrokes ? `${toParLabel(summary.teams.points[0])} – ${toParLabel(summary.teams.points[1])}` : `${summary.teams.points[0]} – ${summary.teams.points[1]}`} />}
              {summary.teams && <Fact label="Team winner" value={summary.teams.winner ?? (summary.teams.byStrokes ? "No scores yet" : "No matches")} />}
              {summary.champion && <Fact label={`Champion (${summary.champion.method.toLowerCase()})`} value={summary.champion.name ?? "Tied"} />}
            </GoldBox>
          </>)}

          {!!error && <Text style={styles.bad} accessibilityRole="alert">{error}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
      {step !== "kind" && <View style={styles.footer}>
        {step === "review" ? <Pressable accessibilityRole="button" disabled={busy || checked.problems.length > 0} onPress={() => void addTrip()} style={[styles.primary, (busy || checked.problems.length > 0) && styles.dim]}><Text style={styles.primaryText}>{busy ? "Adding…" : "Add trip"}</Text></Pressable>
          : <Pressable accessibilityRole="button" onPress={next} style={styles.primary}><Text style={styles.primaryText}>Next</Text></Pressable>}
      </View>}
    </SafeAreaView>
  );
}

function ScoreRound({ round, format, par, players, draft, update }: { round: number; format: PastFormat; par: number | null; players: TripDraft["players"]; draft: TripDraft; update: (c: (d: TripDraft) => void) => void }) {
  const [holesFor, setHolesFor] = useState<string | null>(null);
  const stableford = format === "Stableford";
  // A 9-hole course (owner 2026-12-09): holes 1–9 only.
  const holeCount = draft.rounds.find((r) => r.number === round)?.holes === 9 ? 9 : 18;
  const score = (id: string) => draft.scores.find((s) => s.round === round && s.player === id);
  const set = (id: string, change: (s: TripDraft["scores"][number]) => void) => update((d) => {
    let s = d.scores.find((x) => x.round === round && x.player === id);
    if (!s) { s = { round, player: id, total: null, holes: null }; d.scores.push(s); }
    change(s);
    if (s.total === null && !(s.holes ?? []).some((h) => h !== null)) d.scores = d.scores.filter((x) => x !== s);
  });
  return <GoldBox style={styles.card}>
    <Text style={styles.cardTitle}>Round {round} · {format}{par ? ` · Par ${par}` : ""}</Text>
    {players.map((p) => {
      const s = score(p.id);
      const holeTotal = (s?.holes ?? []).reduce<number>((sum, h) => sum + (h ?? 0), 0);
      return <View key={p.id} style={{ gap: 6 }}>
        <View style={styles.scoreRow}>
          <Text style={[styles.value, { flex: 1 }]}>{p.name}</Text>
          <TextInput value={s?.total === null || s?.total === undefined ? "" : String(s.total)} placeholder={stableford ? "Pts" : holeTotal ? String(holeTotal) : "Total"} placeholderTextColor={colors.searchFaint}
            keyboardType="number-pad" style={[styles.input, styles.total]} accessibilityLabel={`${p.name} ${stableford ? "points" : "total"}`} onChangeText={(v) => set(p.id, (x) => { x.total = numberOrNull(v); })} />
          {!stableford && <Pressable accessibilityRole="button" accessibilityState={{ expanded: holesFor === p.id }} onPress={() => setHolesFor(holesFor === p.id ? null : p.id)} style={styles.small}><Text style={styles.smallText}>Holes</Text></Pressable>}
        </View>
        {holesFor === p.id && <View style={styles.holes}>
          {Array.from({ length: holeCount }, (_, h) => <View key={h} style={styles.hole}>
            <Text style={styles.holeLabel}>{h + 1}</Text>
            <TextInput value={s?.holes?.[h] == null ? "" : String(s.holes[h])} keyboardType="number-pad" style={styles.holeInput} accessibilityLabel={`${p.name} hole ${h + 1}`}
              onChangeText={(v) => set(p.id, (x) => { const list = [...(x.holes ?? Array(18).fill(null))]; list[h] = numberOrNull(v); x.holes = list; })} />
          </View>)}
        </View>}
      </View>;
    })}
  </GoldBox>;
}


/** A team's color (owner 2026-12-14): a small box like the tee picker, showing the color; tap it for the palette. */
function TeamColorBox({ team, value, onPick }: { team: 0 | 1; value: string | null; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  // No pick yet: the trip page's defaults (Team 1 maroon, Team 2 white).
  const shown = teamColor(value) ?? teamColor(team === 0 ? "maroon" : "white");
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Team ${team + 1} color: ${shown?.name ?? ""}. Change`} onPress={() => setOpen(true)} style={styles.colorBox}>
      <View style={[styles.colorDot, { backgroundColor: shown?.base }]} />
      <Text style={styles.colorBoxArrow}>▾</Text>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable style={styles.colorBackdrop} onPress={() => setOpen(false)} accessibilityLabel="Close">
        <Pressable style={styles.colorPanel} onPress={() => {}}>
          <Text style={styles.question}>{`Team ${team + 1} Color`}</Text>
          <View style={styles.colorGrid}>{TEAM_COLORS.map((c) => <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.name} accessibilityState={{ selected: shown?.id === c.id }}
            onPress={() => { onPick(c.id); setOpen(false); }} style={[styles.colorChoice, { backgroundColor: c.base }, shown?.id === c.id && styles.colorChoiceOn]}>
            <Text style={[styles.colorChoiceText, { color: c.text }]}>{c.name}</Text></Pressable>)}</View>
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}

function Field({ label, value, onChange, placeholder, number = false }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; number?: boolean }) {
  return <View style={{ gap: 4 }}><Text style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.searchFaint} keyboardType={number ? "number-pad" : "default"} maxLength={200} style={styles.input} accessibilityLabel={label} /></View>;
}
/**
 * A round's course (owner 2026-12-08: "the course picker should select the scorecard affiliated with that course"): search
 * the course library; picking one loads its scorecard (every hole's par). A course that isn't there can be used as typed.
 */
function CourseField({ round, name, pars, onPick, onTyped }: { round: number; name: string; pars: (number | null)[] | null; onPick: (c: ScoringCourse) => void; onTyped: (name: string) => void }) {
  const [editing, setEditing] = useState(!name);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CourseResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!editing || query.trim().length < 2) { setResults([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiJson<{ courses?: CourseResult[] }>(`/api/app/courses/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal }).then((r) => {
        if (controller.signal.aborted) return;
        if (r.ok && Array.isArray(r.body.courses)) { setResults(r.body.courses); setError(""); } else { setResults([]); setError(r.ok ? "Couldn't search courses." : r.error); }
      });
    }, COURSE_DEBOUNCE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, editing]);
  const pick = async (c: CourseResult) => {
    setBusy(true); setError("");
    const r = await apiJson<{ course?: ScoringCourse }>(`/api/app/rounds/course/${encodeURIComponent(c.ref)}`);
    setBusy(false);
    if (!r.ok || !r.body.course) { setError(r.ok ? "Couldn't load that scorecard." : r.error); return; }
    onPick(r.body.course); setEditing(false); setQuery(""); setResults([]);
  };
  const known = (pars ?? []).filter((h): h is number => h !== null);
  if (!editing && name) return <View style={{ gap: 4 }}><Text style={styles.label}>Course</Text>
    <View style={[styles.input, styles.dropdown]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.value} numberOfLines={1}>{name}</Text>
        {known.length === 18 && <Text style={styles.muted}>Par {known.reduce((a, b) => a + b, 0)}</Text>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Change round ${round} course`} hitSlop={8} onPress={() => { setEditing(true); setQuery(""); }}><Text style={styles.changeText}>Change</Text></Pressable>
    </View>
  </View>;
  return <View style={{ gap: 6 }}><Text style={styles.label}>Course</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="Search course or city" placeholderTextColor={colors.searchFaint} autoCorrect={false} maxLength={120} style={styles.input} accessibilityLabel={`Round ${round} course`} />
    {(results.length > 0 || query.trim().length >= 2) && <View style={styles.choices} accessibilityRole="menu">
      {results.map((c, i) => <Pressable key={c.ref} accessibilityRole="menuitem" disabled={busy} onPress={() => void pick(c)}
        style={({ pressed }) => [styles.choice, styles.courseRow, i > 0 && styles.choiceLine, pressed && styles.choicePressed]}>
        <Text style={styles.choiceTextOn} numberOfLines={1}>{c.name}</Text>
        <Text style={styles.muted} numberOfLines={1}>{courseLine(c)}</Text>
      </Pressable>)}
      {query.trim().length >= 2 && <Pressable accessibilityRole="menuitem" disabled={busy} onPress={() => { onTyped(query.trim()); setEditing(false); setQuery(""); setResults([]); }}
        style={({ pressed }) => [styles.choice, results.length > 0 && styles.choiceLine, pressed && styles.choicePressed]}>
        <Text style={styles.choiceText} numberOfLines={1}>Use “{query.trim()}”</Text>
      </Pressable>}
    </View>}
    {busy && <Text style={styles.muted}>Loading scorecard…</Text>}
    {error ? <Text style={styles.bad} accessibilityRole="alert">{error}</Text> : null}
    {name ? <Pressable accessibilityRole="button" onPress={() => setEditing(false)} hitSlop={8}><Text style={styles.changeText}>Keep {name}</Text></Pressable> : null}
  </View>;
}

/** A pick-one list (owner 2026-12-08: no pills): a row per option, the chosen one ticked. */
/** How Was It Won? choices (owner 2026-12-12: every word capitalised). The saved values stay as they were. */
const INDIVIDUAL_WIN: [string, string][] = [["Lowest net total", "Lowest Net"], ["Lowest gross total", "Lowest Gross"], ["Most Stableford points", "Most Stableford Points"], ["Most match points", "Most Match Points"]];
const TEAM_WIN: [string, string][] = [["points", "Most Points"], ["strokes", "Fewest Total Strokes"], ["counting", "Fewest Counted Strokes"]];

/** Plain rows; nothing picked at first, the pick filled with the app's gold (owner 2026-12-12, no checks or pills). `items` are [value, label]. */
function Choices({ label, items, value, onChange }: { label: string; items: [string, string][]; value: string; onChange: (v: string) => void }) {
  return <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
    {items.map(([v, text], i) => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: value === v }} onPress={() => onChange(v)}
      style={({ pressed }) => [styles.choice, i > 0 && styles.choiceLine, value === v ? styles.choicePicked : pressed && styles.choicePressed]}>
      <Text style={[styles.choiceText, value === v && styles.choicePickedText]}>{text}</Text>
    </Pressable>)}
  </View>;
}


/** A drop-down (owner 2026-12-08: no pills): the pick with ▾; tap for a ticked list, a tap on a row picks it and closes. */
function Dropdown({ label, items, value, onChange, placeholder = "Pick one" }: { label: string; items: [string, string][]; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const shown = items.find(([v]) => v === value)?.[1];
  return <View style={{ gap: 6 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${shown ?? placeholder}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={[styles.input, styles.dropdown]}>
      <Text style={[styles.value, !shown && { color: colors.boardInk }]} numberOfLines={1}>{shown ?? placeholder}</Text>
      <Text style={styles.dropdownArrow}>{open ? "▴" : "▾"}</Text>
    </Pressable>
    {open && <View style={styles.choices} accessibilityRole="menu">
      {items.map(([v, text], i) => <Pressable key={v || "none"} accessibilityRole="menuitem" accessibilityState={{ selected: value === v }} onPress={() => { onChange(v); setOpen(false); }}
        style={({ pressed }) => [styles.choice, i > 0 && styles.choiceLine, pressed && styles.choicePressed]}>
        <Text style={[styles.choiceText, value === v && styles.choiceTextOn]}>{text}</Text>
        {value === v && <Text style={styles.choiceCheck}>✓</Text>}
      </Pressable>)}
    </View>}
  </View>;
}

function Chips<T extends string | number>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return <View style={styles.chips}>{items.map(([v, label]) => <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ checked: value === v }} onPress={() => onChange(v)} style={[styles.chip, value === v && styles.chipOn]}>
    <Text style={[styles.chipText, value === v && styles.chipTextOn]}>{label}</Text></Pressable>)}</View>;
}
function Fact({ label, value }: { label: string; value: string }) { return <View style={styles.dateRow}><Text style={[styles.muted, { flex: 1 }]}>{label}</Text><Text style={styles.value}>{value}</Text></View>; }

const styles = StyleSheet.create({
  boardTop: { flexDirection: "row", gap: 12 },
  roundList: { paddingLeft: 48, paddingBottom: 8, gap: 6 },
  roundLine: { flexDirection: "row", alignItems: "center", gap: 10 },
  pencilText: { textAlign: "center", fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.5, color: colors.page },
  dnfLine: { height: 1.5, marginVertical: 6, backgroundColor: colors.boardInk, opacity: 0.6 },
  boardTeam: { flex: 1, alignItems: "center", gap: 4 },
  boardBar: { width: "100%", height: 4, borderRadius: 2 },
  boardTeamName: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.cream, textTransform: "uppercase" },
  boardBig: { fontFamily: fonts.bold, fontSize: 44, color: colors.cream, fontVariant: ["tabular-nums"] },
  boardHead: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  statCol: { width: 56, textAlign: "right" },
  statVal: { color: colors.cream, fontFamily: fonts.bold, fontSize: 15, fontVariant: ["tabular-nums"] },
  boardHeadText: { flex: 1, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  boardName: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  boardWon: { fontFamily: fonts.bold, color: colors.cream },
  boardMid: { minWidth: 72, alignItems: "center" },
  boardResult: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright, letterSpacing: 0.5 },
  boardHint: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.boardInk },
  boardFoot: { borderBottomWidth: 0, paddingBottom: 0 },
  countSide: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  countScore: { minWidth: 26, textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, fontVariant: ["tabular-nums"] },
  countGap: { width: 12 },
  countTotal: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.boardInk, fontVariant: ["tabular-nums"] },
  boardFootPts: { flex: 1, fontFamily: fonts.bold, fontSize: 20, fontVariant: ["tabular-nums"] },
  page: { flex: 1, backgroundColor: colors.page },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: 48 },
  topButton: { minHeight: minTap, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink },
  count: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  progress: { height: 3, marginHorizontal: gutter, borderRadius: 2, backgroundColor: withAlpha(colors.white, 0.1) },
  progressFill: { height: 3, borderRadius: 2, backgroundColor: colors.goldBright },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statsLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  statsSmall: { fontFamily: fonts.regular, fontSize: 12, color: colors.searchFaint },
  smallSwitch: { transform: [{ scaleX: 0.75 }, { scaleY: 0.75 }], marginRight: 8 },
  card: { gap: 8, padding: 14, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardOn: { borderColor: colors.goldBright },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  value: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  /** How Was It Won? questions, in Title Case (owner 2026-12-12). */
  question: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream, marginTop: 6 },
  questionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  teamRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  colorBox: { height: 46, minWidth: 64, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  colorDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: withAlpha(colors.white, 0.5) },
  colorBoxArrow: { fontFamily: fonts.bold, fontSize: 12, color: colors.goldBright },
  colorBackdrop: { flex: 1, backgroundColor: withAlpha(colors.black, 0.55), justifyContent: "center", padding: gutter },
  colorPanel: { gap: 12, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  colorChoice: { width: "31%", minHeight: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  colorChoiceOn: { borderColor: colors.goldBright },
  colorChoiceText: { fontFamily: fonts.semibold, fontSize: 13 },
  countRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, minHeight: 52, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  countButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  countText: { fontFamily: fonts.bold, fontSize: 20, color: colors.goldBright, marginTop: -2 },
  countValue: { minWidth: 22, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  bad: { fontFamily: fonts.semibold, fontSize: 13, color: colors.errorOnMaroon },
  input: { minHeight: 46, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.inputOnMaroon, color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  courseRow: { flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 2, paddingVertical: 8 },
  changeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  dropdown: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  dropdownArrow: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  choices: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom, overflow: "hidden" },
  choice: { minHeight: minTap + 4, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  choiceLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.boardBorderSoft },
  choicePressed: { backgroundColor: withAlpha(colors.white, 0.06) },
  choiceText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardInk },
  choiceTextOn: { fontFamily: fonts.bold, color: colors.cream },
  choiceCheck: { fontFamily: fonts.bold, fontSize: 17, color: colors.goldBright },
  choicePicked: { backgroundColor: colors.goldBright },
  choicePickedText: { fontFamily: fonts.bold, color: colors.page },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  chipOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  add: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  addText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  sheetButtons: { flexDirection: "row", gap: 8 },
  modeTabs: { flexDirection: "row", gap: 22, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.boardBorderSoft },
  modeTab: { paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: "transparent" },
  modeTabOn: { borderBottomColor: colors.goldBright },
  modeText: { fontFamily: fonts.semibold, fontSize: 16, color: withAlpha(colors.cream, 0.6) },
  modeTextOn: { fontFamily: fonts.bold, color: colors.cream },
  match: { gap: 12, padding: 12, borderRadius: radius.toast, borderWidth: 1, borderColor: withAlpha(colors.white, 0.08), backgroundColor: withAlpha(colors.white, 0.03) },
  versus: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  versusSide: { flex: 1, gap: 6, minWidth: 0 },
  vsDot: { alignSelf: "center", width: 30, height: 30, borderRadius: 15, marginTop: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: withAlpha(colors.gold, 0.5) },
  vs: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.5, color: colors.boardGold },
  mRoundHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  mRound: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  mFormat: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  mCourse: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk, marginTop: -4 },
  mHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  mNumber: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: withAlpha(colors.cream, 0.7) },
  mForfeit: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.errorOnMaroon },
  mFlag: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 4, paddingHorizontal: 8, borderRadius: radius.chip },
  mFlagOn: { backgroundColor: colors.goldBright },
  mFlagText: { fontFamily: fonts.semibold, fontSize: 12, color: withAlpha(colors.cream, 0.7) },
  mFlagTextOn: { color: colors.page },
  mSideBar: { height: 3, borderRadius: 2 },
  mSideName: { fontFamily: fonts.bold, fontSize: 13, textAlign: "center" },
  mBoxes: { flexDirection: "row", gap: 6 },
  mBox: { flex: 1, minHeight: 40, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, borderColor: colors.boardBorderSoft, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.white, 0.04) },
  mBoxMid: { flex: 0.8 },
  mBoxOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  mBoxText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  mBoxTextOn: { fontFamily: fonts.bold, color: colors.page },
  problem: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.errorOnMaroon },
  problems: { gap: 4, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.errorOnMaroon },
  problemText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.cream },
  footer: { padding: gutter },
  primary: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
  dim: { opacity: 0.4 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  total: { width: 80, textAlign: "center" },
  small: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center" },
  smallText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  holes: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  hole: { width: 52, alignItems: "center", gap: 2 },
  holeLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.boardGold },
  holeInput: { width: 48, height: 40, textAlign: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft, color: colors.cream, fontFamily: fonts.semibold, fontSize: 15 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap },
});

/** Who won a match (only when match winners are what's remembered): one pick, or three for Nassau (owner 2026-12-09). */
function WinnerPick({ match, nassau, names, onChange }: { match: TripDraft["matches"][number]; nassau: boolean; names: [string, string]; onChange: (change: Partial<TripDraft["matches"][number]>) => void }) {
  if (!nassau) return <ResultBoxes title="Winner" names={names} value={match.winner} onPick={(v) => onChange({ winner: v })} />;
  const parts = match.nassau ?? [];
  return <View style={{ gap: 8 }}>{(["Front 9", "Back 9", "Overall"] as const).map((part, k) => <ResultBoxes key={part} title={part} names={names} value={parts[k] ?? null}
    onPick={(v) => { const next = [0, 1, 2].map((j) => j === k ? v : parts[j] ?? null); onChange({ nassau: next, winner: next[2] ?? null }); }} />)}</View>;
}

/** Who won as three tap boxes (owner 2026-12-19): side · Halved · side; the picked one fills gold. */
function ResultBoxes({ title, names, value, onPick, halved = true }: { title: string; names: [string, string]; value: 0 | 1 | "halved" | null | undefined; onPick: (v: 0 | 1 | "halved") => void; halved?: boolean }) {
  const opts: (0 | 1 | "halved")[] = halved ? [0, "halved", 1] : [0, 1];
  return <View style={{ gap: 6 }}>
    <Text style={styles.label}>{title}</Text>
    <View style={styles.mBoxes}>{opts.map((o) => { const on = value === o; const text = o === "halved" ? "Halved" : names[o];
      return <Pressable key={String(o)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title} ${text}`} onPress={() => onPick(o)}
        style={[styles.mBox, o === "halved" && styles.mBoxMid, on && styles.mBoxOn]}>
        <Text style={[styles.mBoxText, on && styles.mBoxTextOn]} numberOfLines={1}>{text}</Text>
      </Pressable>; })}</View>
  </View>;
}

/** 9 or 18 small hole boxes in a row (wraps). */
function HoleGrid({ label, values, count, onChange }: { label: string; values: (number | null)[] | null | undefined; count: number; onChange: (hole: number, v: number | null) => void }) {
  return <View style={{ gap: 4 }}>
    <Text style={styles.value} numberOfLines={1}>{label}</Text>
    <View style={styles.holes}>{Array.from({ length: count }, (_, h) => <View key={h} style={styles.hole}>
      <Text style={styles.holeLabel}>{h + 1}</Text>
      <TextInput value={values?.[h] == null ? "" : String(values[h])} keyboardType="number-pad" style={styles.holeInput} accessibilityLabel={`${label} hole ${h + 1}`} maxLength={2}
        onChangeText={(v) => onChange(h, v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v))} />
    </View>)}</View>
  </View>;
}

/**
 * Hole by hole (owner 2026-12-09): a match round's scores, match by match — each player's holes (Singles, Fourball) or
 * each side's (shared-ball formats) — and the result the app works out from them. A match missing a hole can still be
 * finished by picking who won.
 */
/** A match's points for each side, by the round's own points (owner 2026-12-24; the shared rule, lib/platform/pastMatchPlay). */
function matchPoints(result: ReturnType<typeof draftMatchResult>, round: TripDraft["rounds"][number] | undefined): [number, number] {
  if (!result) return [0, 0];
  const values = roundPointValues(round ?? {});
  return sharedMatchPoints(result, values.nassau !== null, values);
}
/** One points row on How Was It Won? (owner 2026-12-24): − / + in halves up to 10. */
function PointsRow({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  return <View style={styles.countRow}>
    <Text style={[styles.value, { flex: 1 }]}>{label}</Text>
    <Text style={styles.countValue} accessibilityLiveRegion="polite">{pts(value)}</Text>
    <AppleStepper label={label.toLowerCase()} minusDisabled={value <= min} plusDisabled={value >= 10}
      onMinus={() => onChange(Math.max(min, value - 0.5))} onPlus={() => onChange(Math.min(10, value + 0.5))} />
  </View>;
}
const pts = (n: number) => { const whole = Math.floor(n), rest = n - whole; return `${whole || rest === 0 ? whole : ""}${rest === 0.25 ? "¼" : rest === 0.5 ? "½" : rest === 0.75 ? "¾" : ""}`; };
const sideColor = (draft: TripDraft, s: 0 | 1) => (teamColor(draft.teamColors?.[s]) ?? teamColor(s === 0 ? "maroon" : "white"))?.onDark ?? colors.goldBright;

/** A round's par: typed, or its hole pars added up when all are in. */
function draftPar(r: TripDraft["rounds"][number]): number | null {
  const pars = (r.holePars ?? []).slice(0, r.holes === 9 ? 9 : 18);
  return r.par ?? (pars.length && pars.every((x) => typeof x === "number") ? pars.reduce<number>((a, b) => a + (b ?? 0), 0) : null);
}
/** A player's strokes in a round: the total, or every hole added up. */
function draftStrokes(draft: TripDraft, id: string, r: TripDraft["rounds"][number]): number | null {
  const sc = draft.scores.find((x) => x.round === r.number && x.player === id);
  if (!sc) return null;
  const holes = (sc.holes ?? []).slice(0, r.holes === 9 ? 9 : 18);
  return sc.total ?? (holes.length && holes.every((h) => h !== null) ? holes.reduce<number>((a, b) => a + (b ?? 0), 0) : null);
}
/** Counting Scores (owner 2026-12-14: "4 take 3"): each team's best N scores (net when the team side uses handicaps). */
function countingBoard(draft: TripDraft, r: TripDraft["rounds"][number]) {
  const count = Math.max(1, r.count ?? DEFAULT_PAST_COUNT), net = false; // gross, the same as the saved result (countingRound)
  const teams = ([0, 1] as const).map((t) => {
    const scores = draft.players.filter((p) => p.name.trim() && p.team === t).flatMap((p) => {
      const st = draftStrokes(draft, p.id, r);
      return st === null ? [] : [{ id: p.id, name: p.name.trim(), score: st - (net ? Math.round((p.handicap ?? 0) * (r.holes === 9 ? 0.5 : 1)) : 0) }];
    }).sort((a, b) => a.score - b.score);
    const counted = scores.slice(0, count);
    return { scores, counted: new Set(counted.map((x) => x.id)), total: counted.length ? counted.reduce((a, x) => a + x.score, 0) : null };
  });
  const [a, b] = [teams[0].total, teams[1].total];
  const points: [number, number] = a === null || b === null ? [0, 0] : a < b ? [1, 0] : a > b ? [0, 1] : [0.5, 0.5];
  return { count, teams, points, par: draftPar(r) };
}

/** One Counting Scores round on Results: each team's scores, the counted ones bright, totals with the arrow at the winner. */
function CountingResults({ draft, round }: { draft: TripDraft; round: TripDraft["rounds"][number] }) {
  const board = countingBoard(draft, round);
  const [a, b] = [board.teams[0].total, board.teams[1].total];
  const toward = a === null || b === null || a === b ? null : a < b ? "left" : "right";
  const rows = Math.max(board.teams[0].scores.length, board.teams[1].scores.length);
  // Mirrored like a match row (owner 2026-12-14): left team name · score | gap | score · name, right aligned; counted scores bright.
  const cell = (t: 0 | 1, k: number) => { const x = board.teams[t].scores[k]; if (!x) return <View style={{ flex: 1 }} />;
    const on = board.teams[t].counted.has(x.id);
    const nameText = <Text style={[styles.boardName, { textAlign: t ? "right" : "left" }, on && styles.boardWon]} numberOfLines={1}>{x.name}</Text>;
    const scoreText = <Text style={[styles.countScore, on && styles.boardWon]}>{x.score}</Text>;
    return <View style={[styles.countSide, t ? { justifyContent: "flex-end" } : null]}>{t ? <>{scoreText}{nameText}</> : <>{nameText}{scoreText}</>}</View>; };
  return <GoldBox style={styles.card}>
    <Text style={styles.cardTitle}>Round {round.number} · Best {board.count} Count</Text>
    <View style={styles.boardHead}>
      {([0, 1] as const).map((s) => <Text key={s} style={[styles.boardHeadText, { color: sideColor(draft, s), textAlign: s ? "right" : "left" }]} numberOfLines={1}>{draft.teamNames[s].trim() || `Team ${s + 1}`}</Text>)}
    </View>
    {Array.from({ length: rows }, (_, k) => <View key={k} style={[styles.boardRow, { paddingVertical: 6 }]}>{cell(0, k)}<View style={styles.countGap} />{cell(1, k)}</View>)}
    <View style={styles.boardRow}>
      <Text style={[styles.countTotal, a !== null && b !== null && a < b && styles.boardWon]}>{a ?? "—"}</Text>
      <View style={styles.boardMid}>{a !== null && b !== null ? <ResultPencil text={toward ? `BY ${Math.abs(a - b)}` : "TIED"} toward={toward} /> : <Text style={styles.boardHint}>SCORES MISSING</Text>}</View>
      <Text style={[styles.countTotal, { textAlign: "right" }, a !== null && b !== null && b < a && styles.boardWon]}>{b ?? "—"}</Text>
    </View>
    <View style={[styles.boardRow, styles.boardFoot]}>
      <Text style={[styles.boardFootPts, { color: sideColor(draft, 0) }]}>{pts(board.points[0])}</Text>
      <Text style={styles.boardHint}>POINTS</Text>
      <Text style={[styles.boardFootPts, { color: sideColor(draft, 1), textAlign: "right" }]}>{pts(board.points[1])}</Text>
    </View>
  </GoldBox>;
}

/**
 * The Results page (owner 2026-12-14): Team / Individual tabs and iOS-style round pills (All, R1, R2…). Team shows the
 * totals and each round's match board; Individual shows the leaderboard (through all rounds, or one round's scores).
 */
function ResultsView({ draft, kind, team }: { draft: TripDraft; kind: NonNullable<TripDraft["kind"]>; team: boolean }) {
  const [tab, setTab] = useState<"team" | "individual" | "stats">(team ? "team" : "individual");
  const [pick, setPick] = useState("all");
  const matchRounds = draft.rounds.filter((r) => r.format && (isMatchRound(kind, r.format) || (team && r.format === COUNTING)));
  const scoreRounds = draft.rounds.filter((r) => r.format && ownBall(r.format as PastFormat) && r.format !== "Stableford");
  // Stats tab (owner 2026-12-14): only when a round kept stats and someone has one entered.
  const statRounds = scoreRounds.filter((r) => r.stats !== false && draft.scores.some((x) => x.round === r.number && [x.putts, x.fairway, x.green].some((a) => a?.some((v) => v !== null && v !== undefined))));
  const rounds = tab === "team" ? matchRounds : tab === "stats" ? statRounds : scoreRounds;
  const chosen = rounds.some((r) => String(r.number) === pick) ? pick : "all";
  return <>
    {((team && scoreRounds.length > 0) || statRounds.length > 0) && <GlassSegments role="radio" label="Results type" value={tab} onPress={(id) => setTab(id)} style={{ alignSelf: "center" }}
      items={[...(team ? [{ id: "team" as const, text: "Team" }] : []), { id: "individual" as const, text: "Individual" }, ...(statRounds.length ? [{ id: "stats" as const, text: "Stats" }] : [])]} />}
    {rounds.length > 1 && <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 2 }}>
      <GlassSegments bare fit label="Rounds" value={chosen} onPress={(id) => setPick(id)}
        items={[{ id: "all", text: "All" }, ...rounds.map((r) => ({ id: String(r.number), text: `R${r.number}` }))]} />
    </RNScrollView>}
    {tab === "team" ? <>
      {team && <ResultsTotals draft={draft} round={chosen === "all" ? null : Number(chosen)} />}
      {matchRounds.filter((r) => chosen === "all" || String(r.number) === chosen).map((r) => r.format === COUNTING
        ? <CountingResults key={r.number} draft={draft} round={r} />
        : <MatchHoles key={r.number} round={r} team={team} teamNames={draft.teamNames} draft={draft} />)}
    </> : tab === "stats" ? <StatsBoard draft={draft} rounds={statRounds.filter((r) => chosen === "all" || String(r.number) === chosen)} />
      : <IndividualBoard draft={draft} rounds={scoreRounds} round={chosen === "all" ? null : Number(chosen)} />}
  </>;
}

/** Stats leaderboard (owner 2026-12-14): every player's Fairways %, Greens % and putts per round over the rounds that
 *  kept stats. Tap a column to rank by it; a stat nobody entered is left out. */
function StatsBoard({ draft, rounds }: { draft: TripDraft; rounds: TripDraft["rounds"] }) {
  type Key = "fw" | "gir" | "putts";
  const [sort, setSort] = useState<Key>("fw");
  const rows = draft.players.filter((p) => p.name.trim()).map((p) => {
    let fwHit = 0, fwAll = 0, gHit = 0, gAll = 0, putts = 0, puttRounds = 0;
    for (const r of rounds) {
      const sc = draft.scores.find((x) => x.round === r.number && x.player === p.id);
      if (!sc) continue;
      const n = r.holes === 9 ? 9 : 18;
      for (let h = 0; h < n; h++) {
        const f = sc.fairway?.[h], g = sc.green?.[h];
        if (f && r.holePars?.[h] !== 3) { fwAll++; if (f === "center") fwHit++; }
        if (g) { gAll++; if (g === "center") gHit++; }
      }
      const pt = (sc.putts ?? []).slice(0, n);
      if (pt.length && pt.some((v) => v !== null)) { putts += pt.reduce<number>((a, b) => a + (b ?? 0), 0); puttRounds++; }
    }
    return { id: p.id, name: p.name.trim(), fw: fwAll ? (fwHit / fwAll) * 100 : null, gir: gAll ? (gHit / gAll) * 100 : null, putts: puttRounds ? putts / puttRounds : null };
  }).filter((r) => r.fw !== null || r.gir !== null || r.putts !== null);
  const cols = ([["fw", "FW"], ["gir", "GIR"], ["putts", "PUTTS"]] as [Key, string][]).filter(([k]) => rows.some((r) => r[k] !== null));
  if (!rows.length || !cols.length) return <GoldBox style={styles.card}><Text style={styles.muted}>No stats yet.</Text></GoldBox>;
  const key = cols.some(([k]) => k === sort) ? sort : cols[0][0];
  const better = (a: number | null, b: number | null) => a === null ? 1 : b === null ? -1 : key === "putts" ? a - b : b - a;
  const sorted = [...rows].sort((a, b) => better(a[key], b[key]));
  const best = sorted[0]?.[key];
  const show = (k: Key, v: number | null) => v === null ? "—" : k === "putts" ? v.toFixed(1) : `${Math.round(v)}%`;
  return <GoldBox style={styles.card}>
    <View style={[styles.boardHead, { gap: 8 }]}>
      <Text style={[styles.boardHeadText, { flex: 1 }]}>PLAYER</Text>
      {cols.map(([k, t]) => <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: key === k }} accessibilityLabel={`Rank by ${t}`} onPress={() => setSort(k)} hitSlop={6}>
        <Text style={[styles.boardHeadText, styles.statCol, key === k && { color: colors.goldBright }]}>{t}</Text>
      </Pressable>)}
    </View>
    {sorted.map((r) => <View key={r.id} style={styles.boardRow}>
      <Text style={[styles.boardName, { color: colors.cream }]} numberOfLines={1}>{r.name}</Text>
      {cols.map(([k]) => <Text key={k} style={[styles.statCol, styles.statVal, k === key && r[k] !== null && r[k] === best && { color: colors.goldBright }]}>{show(k, r[k])}</Text>)}
    </View>)}
  </GoldBox>;
}

/** The individual leaderboard from the scores entered: to par (net when the winner is Lowest Net), best first; anyone
 *  who missed a round is DNF under a line (owner 2026-12-14). One round = just that round's scores. */
function IndividualBoard({ draft, rounds, round }: { draft: TripDraft; rounds: TripDraft["rounds"]; round: number | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const net = draft.method === "Lowest net total";
  const shown = rounds.filter((r) => round === null || r.number === round);
  const parOf = draftPar;
  const strokesOf = (id: string, r: TripDraft["rounds"][number]) => draftStrokes(draft, id, r);
  const played = shown.filter((r) => draft.players.some((p) => strokesOf(p.id, r) !== null));
  // Winning by forfeit (owner 2026-12-14) never makes a player DNF for that round, score or not.
  const wonByForfeit = (id: string, r: TripDraft["rounds"][number]) => draft.matches.some((m) => m.round === r.number && m.forfeit !== undefined
    && (forfeitWinnerOf(m) === 0 ? m.sides[0] : forfeitWinnerOf(m) === 1 ? m.sides[1] : []).includes(id));
  const rows = draft.players.filter((p) => p.name.trim()).map((p) => {
    let toPar = 0, count = 0;
    const missing: number[] = [];
    for (const r of played) {
      const st = strokesOf(p.id, r), par = parOf(r);
      if (st === null && !wonByForfeit(p.id, r)) missing.push(r.number);
      if (st === null || par === null) continue;
      toPar += st - par - (net ? Math.round((p.handicap ?? 0) * (r.holes === 9 ? 0.5 : 1)) : 0); count++;
    }
    return { id: p.id, name: p.name.trim(), toPar: count ? toPar : null, dnf: count > 0 && missing.length > 0, missing };
  });
  const done = rows.filter((r) => r.toPar !== null && !r.dnf).sort((a, b) => a.toPar! - b.toPar!);
  const dnf = rows.filter((r) => r.dnf).sort((a, b) => a.toPar! - b.toPar!);
  const label = (n: number) => n === 0 ? "E" : n > 0 ? `+${n}` : `${n}`;
  const place = (r: { toPar: number | null }) => { const ahead = done.filter((o) => o.toPar! < r.toPar!).length; const tied = done.filter((o) => o.toPar === r.toPar).length > 1; return `${tied ? "T" : ""}${ahead + 1}`; };
  if (!done.length && !dnf.length) return <GoldBox style={styles.card}><Text style={styles.muted}>No scores yet.</Text></GoldBox>;
  // Tap a name (owner 2026-12-14): their round-by-round scores open underneath.
  const byRound = (id: string) => rounds.map((r) => {
    const st = strokesOf(id, r), par = parOf(r), player = draft.players.find((p) => p.id === id);
    const off = net ? Math.round((player?.handicap ?? 0) * (r.holes === 9 ? 0.5 : 1)) : 0;
    return { n: r.number, course: r.course.trim(), st, toPar: st === null || par === null ? null : st - par - off };
  });
  const line = (r: (typeof rows)[number], pos: string) => <Fragment key={r.id}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === r.id }} accessibilityLabel={`${r.name}, round by round`}
      onPress={() => setOpen(open === r.id ? null : r.id)} style={({ pressed }) => [styles.boardRow, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.boardResult, { width: 40 }]}>{pos}</Text>
      <Text style={[styles.boardName, { color: colors.cream }]} numberOfLines={1}>{r.name}</Text>
      <Text style={[styles.boardResult, { color: r.toPar! < 0 ? colors.scoreUnder : colors.cream }]}>{label(r.toPar!)}</Text>
    </Pressable>
    {open === r.id && <View style={styles.roundList}>{byRound(r.id).map((x) => <View key={x.n} style={styles.roundLine}>
      <Text style={styles.boardHint}>R{x.n}</Text>
      <Text style={[styles.boardName, { fontSize: 13 }]} numberOfLines={1}>{courseDisplayName(x.course) || "—"}</Text>
      <Text style={[styles.boardName, { flex: 0, minWidth: 28, textAlign: "right", fontSize: 13 }]}>{x.st ?? "—"}</Text>
      <Text style={[styles.boardResult, { minWidth: 34, textAlign: "right", fontSize: 13, color: x.toPar !== null && x.toPar < 0 ? colors.scoreUnder : colors.cream }]}>{x.toPar === null ? "" : label(x.toPar)}</Text>
    </View>)}</View>}
  </Fragment>;
  return <GoldBox style={styles.card}>
    <View style={styles.boardHead}>
      <Text style={[styles.boardHeadText, { color: colors.boardInk, flex: 0, width: 48 }]}>POS</Text>
      <Text style={[styles.boardHeadText, { color: colors.boardInk }]}>PLAYER</Text>
      <Text style={[styles.boardHeadText, { color: colors.boardInk, flex: 0 }]}>{net ? "NET" : "TOT"}</Text>
    </View>
    {done.map((r) => line(r, place(r)))}
    {dnf.length > 0 && <View style={styles.dnfLine} />}
    {dnf.map((r) => line(r, "DNF"))}
  </GoldBox>;
}

/** The match result in an arrow (owner 2026-12-14): a gold tag whose point aims at the winner; halved = no point. */
function ResultPencil({ text, toward }: { text: string; toward: "left" | "right" | null }) {
  const w = 84, h = 26, tip = 13, band = 0;
  const body = toward ? `M0,0 H${w - tip} L${w},${h / 2} L${w - tip},${h} H0 Z` : `M0,0 H${w} V${h} H0 Z`;
  const flip = toward === "left" ? [{ scaleX: -1 }] : [];
  return <View style={{ width: w, height: h, justifyContent: "center" }}>
    <Svg width={w} height={h} style={[StyleSheet.absoluteFill, { transform: flip }]}>
      <Path d={body} fill={colors.goldBright} />
    </Svg>
    <Text style={[styles.pencilText, toward === "right" && { paddingRight: tip - 2, paddingLeft: band }, toward === "left" && { paddingLeft: tip - 2, paddingRight: band }]} numberOfLines={1} adjustsFontSizeToFit>{text}</Text>
  </View>;
}

/** Team totals across every match round (or one round), like the top of a scoreboard. */
function ResultsTotals({ draft, round }: { draft: TripDraft; round: number | null }) {
  const fromMatches = draft.matches.filter((m) => round === null || m.round === round).reduce<[number, number]>((t, m) => { const p = matchPoints(draftMatchResult(draft, m), draft.rounds.find((r) => r.number === m.round)); return [t[0] + p[0], t[1] + p[1]]; }, [0, 0]);
  // Counting Scores rounds add their point too (owner 2026-12-14).
  const total = draft.rounds.filter((r) => r.format === COUNTING && (round === null || r.number === round)).reduce<[number, number]>((t, r) => { const p = countingBoard(draft, r).points; return [t[0] + p[0], t[1] + p[1]]; }, fromMatches);
  return <GoldBox style={styles.card}>
    <View style={styles.boardTop}>
      {([0, 1] as const).map((s) => <View key={s} style={styles.boardTeam}>
        <View style={[styles.boardBar, { backgroundColor: sideColor(draft, s) }]} />
        <Text style={styles.boardTeamName} numberOfLines={1}>{draft.teamNames[s].trim() || `Team ${s + 1}`}</Text>
        <Text style={[styles.boardBig, total[s] > total[1 - s] && { color: colors.goldBright }]}>{pts(total[s])}</Text>
      </View>)}
    </View>
  </GoldBox>;
}

/** One round's scoreboard: left side · result · right side per match, the winner bright, then the round's points. */
function MatchHoles({ round, team, teamNames, draft }: { round: TripDraft["rounds"][number]; team: boolean; teamNames: [string, string]; draft: TripDraft }) {
  const format = round.format as PastFormat;
  const name = (id: string) => draft.players.find((p) => p.id === id)?.name.trim() || "Player";
  const sideName = (m: TripDraft["matches"][number], s: 0 | 1) => m.sides[s].map(name).join(" & ") || (m.forfeit !== undefined ? "Forfeited" : team ? teamNames[s].trim() || `Team ${s + 1}` : `Player ${s + 1}`);
  const matches = draft.matches.filter((m) => m.round === round.number);
  const roundPts = matches.reduce<[number, number]>((t, m) => { const p = matchPoints(draftMatchResult(draft, m), draft.rounds.find((r) => r.number === m.round)); return [t[0] + p[0], t[1] + p[1]]; }, [0, 0]);
  return <GoldBox style={styles.card}>
    <Text style={styles.cardTitle}>Round {round.number} · {FORMAT_LABEL[format]}{round.points === "nassau" ? " · Nassau" : ""}</Text>
    {team && <View style={styles.boardHead}>
      {([0, 1] as const).map((s) => <Text key={s} style={[styles.boardHeadText, { color: sideColor(draft, s), textAlign: s ? "right" : "left" }]} numberOfLines={1}>{teamNames[s].trim() || `Team ${s + 1}`}</Text>)}
    </View>}
    {matches.map((m) => {
      const result = draftMatchResult(draft, m);
      const p = matchPoints(result, round);
      const won = (s: 0 | 1) => !!result && p[s] > p[1 - s];
      const middle = !result ? "—" : result.nassau ? `${pts(p[0])}–${pts(p[1])}` : result.winner === "halved" ? "AS" : (result.result ?? "WON").toUpperCase();
      return <View key={m.id} style={styles.boardRow}>
        <View style={{ flex: 1 }}><Text style={[styles.boardName, won(0) && styles.boardWon]} numberOfLines={2}>{sideName(m, 0)}</Text>
          {m.forfeit === 0 && <Text style={styles.boardHint}>FORFEITED</Text>}</View>
        <View style={styles.boardMid}>{result ? <ResultPencil text={middle} toward={won(0) ? "left" : won(1) ? "right" : null} />
          : <><Text style={styles.boardResult} numberOfLines={1}>{middle}</Text><Text style={styles.boardHint}>{(draft.remember ?? "matches") === "holes" ? "Holes missing" : "Not picked"}</Text></>}</View>
        <View style={{ flex: 1 }}><Text style={[styles.boardName, { textAlign: "right" }, won(1) && styles.boardWon]} numberOfLines={2}>{sideName(m, 1)}</Text>
          {m.forfeit === 1 && <Text style={[styles.boardHint, { textAlign: "right" }]}>FORFEITED</Text>}</View>
      </View>;
    })}
    {team && <View style={[styles.boardRow, styles.boardFoot]}>
      <Text style={[styles.boardFootPts, { color: sideColor(draft, 0) }]}>{pts(roundPts[0])}</Text>
      <Text style={styles.boardHint}>POINTS</Text>
      <Text style={[styles.boardFootPts, { color: sideColor(draft, 1), textAlign: "right" }]}>{pts(roundPts[1])}</Text>
    </View>}
  </GoldBox>;
}
