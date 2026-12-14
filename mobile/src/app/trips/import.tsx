import React, { useEffect, useMemo, useState } from "react";
import { TEAM_COLORS, teamColor } from "@/lib/platform/teamColors";
import { toParLabel } from "@/lib/platform/teamWin";
import { router, Stack } from "expo-router";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { COUNTING, DEFAULT_PAST_COUNT, checkDraft, teamByStrokes, draftMatchResult, emptyDraft, handicapsShown, formatsFor, hasRoundScores, importSummary, isMatchRound, ownBall, playersPerSide,
  type DraftStep, type ImportSummary, type PastFormat, type PastTeamWinBy, type PastTripKind, type TripDraft, type WinnerMethod } from "@/lib/platform/pastTripModel";
import { apiJson, apiRaw } from "~/lib/api.ts";
import { COURSE_DEBOUNCE_MS, courseLine, type CourseResult } from "~/lib/courses.ts";
import type { ScoringCourse } from "@/lib/platform/personalRound";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { ImportPlayers } from "~/components/trips/ImportPlayers.tsx";
import { ImportScoreGrid } from "~/components/trips/ImportScorecard.tsx";
import { readPastedScores, scoreTemplateHtml, scoreTemplateText, sheetRounds } from "@/lib/platform/pastTripScoreRounds";
import * as Clipboard from "expo-clipboard";
import { DateRangeCalendar, DestinationField } from "~/components/trips/BuilderFields.tsx";

type Step = DraftStep | "remember" | "points" | "teams" | "results" | "review";
const STEP_LABELS: Record<Step, string> = { kind: "Kind", basics: "Basics", won: "How Was It Won?", results: "Results", remember: "What do you remember?", rounds: "Rounds", points: "Points", teams: "Teams", winner: "Who won?", players: "Players", matches: "Matches", scores: "Scores", review: "Review" };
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
const ORDER: Step[] = ["kind", "basics", "won", "remember", "rounds", "points", "teams", "players", "matches", "scores", "results", "winner", "review"];
function stepsFor(draft: TripDraft): Step[] {
  const kind = draft.kind;
  const hasMatches = !!kind && draft.rounds.some((r) => r.format && isMatchRound(kind, r.format));
  const hasScores = !!kind && draft.rounds.some((r) => r.format && hasRoundScores(kind, r.format, teamByStrokes(draft)));
  // What was remembered (owner 2026-12-09) decides the rest: hole by hole, match winners, or only who won the trip.
  const remember = draft.remember ?? "matches", matchSteps = remember !== "winner" && hasMatches;
  const scores = remember === "winner" ? false : remember === "holes" ? hasScores || hasMatches : hasScores;
  // Only who won (owner 2026-12-12): no Rounds page; nothing on it decides anything.
  return ["kind", "basics", "won", "remember", ...(remember === "winner" ? [] : ["rounds" as const]), ...(matchSteps ? ["points" as const] : []), ...(kind && kind !== "individual" ? ["teams" as const] : []), "players",
    ...(matchSteps ? ["matches" as const] : []), ...(scores ? ["scores" as const] : []),
    // Hole by hole with matches (owner 2026-12-12): a Results page after Scores shows each match's worked-out winner.
    ...(remember === "holes" && hasMatches ? ["results" as const] : []), ...(remember === "winner" ? ["winner" as const] : []), "review"];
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
  const [draft, setDraft] = useState<TripDraft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<Step>("kind");
  const [tried, setTried] = useState<Partial<Record<Step, boolean>>>({});
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [me, setMe] = useState("");
  const [holding, setHolding] = useState(false);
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
      for (const x of got.sides) { const m = d.matches.find((y) => y.id === x.match); if (m) { const both = m.sideHoles ?? [Array(18).fill(null), Array(18).fill(null)]; both[x.side] = x.holes; m.sideHoles = [both[0], both[1]]; } }
    });
    setSheetNote(got.problems.length ? got.problems.slice(0, 5).join("\n") : `Filled in ${got.players.length + got.sides.length} rows.`);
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
  const next = () => { if (step === "won" && wonMissing.length) { setTried((t) => ({ ...t, won: true })); return; }
    if (step === "players" && playersMissing.length) { setTried((t) => ({ ...t, players: true })); return; }
    if (step !== "review" && problemsFor(step).length) { setTried((t) => ({ ...t, [step]: true })); return; } go(steps[Math.min(steps.length - 1, at + 1)]); };
  const startOver = () => Alert.alert("Start over?", "Everything you've entered for this trip is cleared.", [{ text: "Keep going", style: "cancel" }, { text: "Start over", style: "destructive", onPress: () => { setDraft(emptyDraft()); setTried({}); setSummary(null); setMe(""); go("kind"); } }]);
  const addTrip = async () => {
    setBusy(true); setError("");
    const r = await apiRaw<{ ok?: boolean; tripId?: string; error?: string; draftProblems?: { message: string }[] }>("/api/golf-trips/import", { method: "POST", body: { action: "create", draft, me, requestId: Crypto.randomUUID() } });
    setBusy(false);
    if ((r.status === 200 || r.status === 201) && r.body?.ok && r.body.tripId) { await AsyncStorage.removeItem(STORAGE).catch(() => {}); router.replace({ pathname: "/trips/[id]", params: { id: r.body.tripId, name: draft.name } }); return; }
    setError(r.status === 0 ? "We couldn't reach the server. Check your connection and try again." : r.body?.draftProblems?.[0]?.message ?? r.body?.error ?? "We couldn't save the trip. Try again.");
  };
  const kind = draft.kind, team = kind !== null && kind !== "individual";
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
      return { round: r.number, add: Math.max(0, want - have.length), drop: have.filter((m) => !m.forfeit && !m.sides[0].length && !m.sides[1].length && m.winner === null).slice(0, Math.max(0, have.length - want)).map((m) => m.id) };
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
  const shown = tried[step] ? [...problemsFor(step), ...(step === "won" ? wonMissing.map((message) => ({ step: "won" as const, message })) : []),
    ...(step === "players" ? playersMissing.map((message) => ({ step: "players" as const, message })) : [])] : [];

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
        <ScrollView scrollEnabled={!holding} contentContainerStyle={{ padding: gutter, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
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

          {/* Regular (1 a match) or Nassau (Front 9, Back 9, Overall: a point each) per match round (owner 2026-12-09). */}
          {step === "points" && kind && draft.rounds.filter((r) => r.format && isMatchRound(kind, r.format)).map((r) => <GoldBox key={r.number} style={styles.card}>
            <Text style={styles.cardTitle}>Round {r.number} · {FORMAT_LABEL[r.format as PastFormat]}</Text>
            <Dropdown label={`Round ${r.number} points`} items={[["regular", "Regular"], ...(r.holes === 9 ? [] : [["nassau", "Nassau"] as [string, string]])]} value={r.points ?? "regular"}
              onChange={(v) => update((d) => { const x = d.rounds.find((y) => y.number === r.number)!; if (v === "nassau") x.points = "nassau"; else delete x.points; })} />
          </GoldBox>)}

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
                <Pressable accessibilityRole="button" accessibilityLabel="One fewer" disabled={(draft.teamWinCount ?? 4) <= 1} hitSlop={8} onPress={() => update((d) => { d.teamWinCount = Math.max(1, (d.teamWinCount ?? 4) - 1); })} style={styles.countButton}><Text style={styles.countText}>−</Text></Pressable>
                <Text style={styles.countValue} accessibilityLiveRegion="polite">{draft.teamWinCount ?? 4}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="One more" disabled={(draft.teamWinCount ?? 4) >= 8} hitSlop={8} onPress={() => update((d) => { d.teamWinCount = Math.min(8, (d.teamWinCount ?? 4) + 1); })} style={styles.countButton}><Text style={styles.countText}>+</Text></Pressable>
              </View>}</>}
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
            onRemove={(id) => update((d) => { d.players = d.players.filter((x) => x.id !== id); d.matches.forEach((m) => { m.sides = [m.sides[0].filter((x) => x !== id), m.sides[1].filter((x) => x !== id)]; }); d.scores = d.scores.filter((s) => s.player !== id); })} />}

          {step === "matches" && kind && draft.rounds.filter((r) => r.format && isMatchRound(kind, r.format)).map((r) => {
            const per = playersPerSide(r.format as PastFormat);
            const side = (s: 0 | 1) => named.filter((p) => !team || p.team === s);
            const label = (s: 0 | 1) => team ? draft.teamNames[s].trim() || `Team ${s + 1}` : `Player ${s + 1}`;
            return <GoldBox key={r.number} style={styles.card}>
              <Text style={styles.cardTitle}>Round {r.number} · {FORMAT_LABEL[r.format as PastFormat]}</Text>
              {r.course.trim() ? <Text style={styles.muted} numberOfLines={1}>{r.course.trim()}</Text> : null}
              {/* One card per match (owner 2026-12-09): left team · vs · right team, a drop-down per player (two for a team
                  format, one for Singles), then who won. Players already in another match this round aren't offered. */}
              {draft.matches.map((m, i) => {
                if (m.round !== r.number) return null;
                const taken = new Set(draft.matches.filter((o) => o.round === r.number && o.id !== m.id).flatMap((o) => [...o.sides[0], ...o.sides[1]]));
                const pickFor = (s: 0 | 1, slot: number) => <Dropdown key={slot} label={`${label(s)} player ${slot + 1}`} placeholder="Player"
                  items={side(s).filter((p) => !taken.has(p.id) && (m.sides[s][slot] === p.id || !m.sides[s].includes(p.id))).map((p) => [p.id, p.name] as [string, string])}
                  value={m.sides[s][slot] ?? ""}
                  onChange={(id) => update((d) => { const slots = Array.from({ length: per }, (_, k) => d.matches[i].sides[s][k] ?? ""); slots[slot] = id; d.matches[i].sides[s] = slots.filter(Boolean); })} />;
                return <View key={m.id} style={styles.match}>
                  <View style={styles.versus}>
                    {([0, 1] as const).map((s) => <View key={s} style={styles.versusSide}>
                      <Text style={[styles.label, { textAlign: "center" }]} numberOfLines={1}>{label(s)}</Text>
                      {Array.from({ length: per }, (_, slot) => pickFor(s, slot))}
                    </View>).reduce<React.ReactNode[]>((all, el, k) => k ? [...all, <Text key="vs" style={styles.vs}>vs</Text>, el] : [el], [])}
                  </View>
                  {/* Who won: picked only when match winners are what's remembered; hole by hole works it out on Scores. */}
                  {m.forfeit && <Text style={styles.muted}>Leave the forfeiting side empty.</Text>}
                  {!m.forfeit && (draft.remember ?? "matches") === "matches" && <WinnerPick match={m} nassau={r.points === "nassau" && r.holes !== 9} names={[label(0), label(1)].map((l, s) => team ? l : named.find((p) => p.id === m.sides[s][0])?.name ?? l) as [string, string]}
                    onChange={(change) => update((d) => { Object.assign(d.matches[i], change); })} />}
                  <Pressable accessibilityRole="button" onPress={() => update((d) => { if (d.matches[i].forfeit) delete d.matches[i].forfeit; else { d.matches[i].forfeit = true; d.matches[i].winner = null; delete d.matches[i].nassau; } })}>
                    <Text style={styles.bad}>{m.forfeit ? "Undo Forfeit" : "Forfeit Match"}</Text>
                  </Pressable>
                </View>;
              })}
            </GoldBox>;
          })}

          {/* Scorecards per round, or the spreadsheet (owner 2026-12-09: no more hundreds of loose boxes). */}
          {step === "scores" && kind && <>
            <View style={styles.sheetButtons}>
              <Pressable accessibilityRole="button" onPress={() => void copyTemplate()} style={[styles.add, { flex: 1 }]}><Text style={styles.addText}>Copy template</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => void pasteScores()} style={[styles.add, { flex: 1 }]}><Text style={styles.addText}>Paste scores</Text></Pressable>
            </View>
            {sheetNote ? <Text style={styles.muted}>{sheetNote}</Text> : null}
            {/* One wide sheet: every round side by side, a row per player (owner 2026-12-12). */}
            {sheetRounds(draft).length > 0 && <ImportScoreGrid rounds={sheetRounds(draft)} draft={draft} update={update} />}
          </>}

          {/* Results (owner 2026-12-12): each match's winner, worked out from the holes on the Scores page. */}
          {step === "results" && kind && draft.rounds.filter((r) => r.format && isMatchRound(kind, r.format)).map((r) =>
            <MatchHoles key={r.number} round={r} team={team} teamNames={draft.teamNames} draft={draft} update={update} />)}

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
            <Text style={styles.label}>Which player is you?</Text>
            <Chips items={[["", "I didn't play"], ...named.map((p) => [p.id, p.name] as [string, string])]} value={me} onChange={setMe} />
            <Text style={styles.muted}>Everyone else is added without an account. Send each of them an invite link from the trip's Settings → Players so it shows up for them too.</Text>
          </>)}

          {shown.length > 0 && <View style={styles.problems} accessibilityLabel="Fix these to continue">{shown.map((p, i) => <Text key={i} style={styles.problemText}>• {p.message}</Text>)}</View>}
          {!!error && <Text style={styles.bad} accessibilityRole="alert">{error}</Text>}
        </ScrollView>
        {step !== "kind" && <View style={styles.footer}>
          {step === "review" ? <Pressable accessibilityRole="button" disabled={busy || checked.problems.length > 0} onPress={() => void addTrip()} style={[styles.primary, (busy || checked.problems.length > 0) && styles.dim]}><Text style={styles.primaryText}>{busy ? "Adding…" : "Add trip"}</Text></Pressable>
            : <Pressable accessibilityRole="button" onPress={next} style={styles.primary}><Text style={styles.primaryText}>Next</Text></Pressable>}
        </View>}
      </KeyboardAvoidingView>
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
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: 48 },
  topButton: { minHeight: minTap, justifyContent: "center" },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink },
  count: { fontFamily: fonts.semibold, fontSize: 13, color: colors.boardInk },
  progress: { height: 3, marginHorizontal: gutter, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.1)" },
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
  label: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  /** How Was It Won? questions, in Title Case (owner 2026-12-12). */
  question: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream, marginTop: 6 },
  questionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  teamRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  colorBox: { height: 46, minWidth: 64, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  colorDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: "rgba(255,255,255,0.5)" },
  colorBoxArrow: { fontFamily: fonts.bold, fontSize: 12, color: colors.goldBright },
  colorBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: gutter },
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
  choicePressed: { backgroundColor: "rgba(255,255,255,0.06)" },
  choiceText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.boardInk },
  choiceTextOn: { fontFamily: fonts.bold, color: colors.cream },
  choiceCheck: { fontFamily: fonts.bold, fontSize: 17, color: colors.goldBright },
  choicePicked: { backgroundColor: colors.goldBright },
  choicePickedText: { fontFamily: fonts.bold, color: colors.maroon900 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  chipOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.maroon900 },
  add: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  addText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  sheetButtons: { flexDirection: "row", gap: 8 },
  match: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  versus: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  versusSide: { flex: 1, gap: 6, minWidth: 0 },
  vs: { alignSelf: "center", fontFamily: fonts.bold, fontSize: 13, color: colors.boardGold, paddingTop: 18 },
  problem: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.errorOnMaroon },
  problems: { gap: 4, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.errorOnMaroon },
  problemText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.cream },
  footer: { padding: gutter },
  primary: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bold, fontSize: 16, color: colors.maroon900 },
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
  const items = ([0, "halved", 1] as const).map((w) => [String(w), w === "halved" ? "Halved" : names[w]] as [string, string]);
  const read = (v: string) => (v === "halved" ? "halved" : Number(v)) as 0 | 1 | "halved";
  if (!nassau) return <Dropdown label="Who won" placeholder="Who won?" items={items} value={match.winner === null ? "" : String(match.winner)} onChange={(v) => onChange({ winner: read(v) })} />;
  const parts = match.nassau ?? [];
  return <View style={{ gap: 6 }}>{(["Front 9", "Back 9", "Overall"] as const).map((part, k) => <Dropdown key={part} label={part} placeholder={part} items={items}
    value={parts[k] == null ? "" : String(parts[k])} onChange={(v) => { const next = [0, 1, 2].map((j) => j === k ? read(v) : parts[j] ?? null); onChange({ nassau: next, winner: next[2] ?? null }); }} />)}</View>;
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
function MatchHoles({ round, team, teamNames, draft, update }: { round: TripDraft["rounds"][number]; team: boolean; teamNames: [string, string]; draft: TripDraft; update: (c: (d: TripDraft) => void) => void }) {
  const count = round.holes === 9 ? 9 : 18, format = round.format as PastFormat, own = ownBall(format);
  const name = (id: string) => draft.players.find((p) => p.id === id)?.name.trim() || "Player";
  const sideName = (m: TripDraft["matches"][number], s: 0 | 1) => m.sides[s].map(name).join(" & ") || (team ? teamNames[s].trim() || `Team ${s + 1}` : `Player ${s + 1}`);
  const setPlayerHole = (id: string, hole: number, v: number | null) => update((d) => {
    let sc = d.scores.find((x) => x.round === round.number && x.player === id);
    if (!sc) { sc = { round: round.number, player: id, total: null, holes: null }; d.scores.push(sc); }
    const list = [...(sc.holes ?? Array(18).fill(null))]; list[hole] = v; sc.holes = list; sc.total = null;
    if (!list.some((x) => x !== null)) d.scores = d.scores.filter((x) => x !== sc);
  });
  return <GoldBox style={styles.card}>
    <Text style={styles.cardTitle}>Round {round.number} · {FORMAT_LABEL[format]}{round.points === "nassau" ? " · Nassau" : ""}</Text>
    {draft.matches.map((m, i) => {
      if (m.round !== round.number) return null;
      const result = draftMatchResult(draft, m);
      const winnerName = (w: 0 | 1 | "halved") => w === "halved" ? "Halved" : sideName(m, w);
      return <View key={m.id} style={styles.match}>
        <Text style={styles.label}>{sideName(m, 0)} vs {sideName(m, 1)}</Text>
        {result ? <Text style={styles.value}>{result.nassau ? `Front ${winnerName(result.nassau[0])} · Back ${winnerName(result.nassau[1])} · Overall ${winnerName(result.nassau[2])} ${result.result}` : result.winner === "halved" ? "Halved" : `${winnerName(result.winner)} ${result.result}`}</Text>
          // Hole by hole (owner 2026-12-12): no picking who won; it's worked out once every hole is in.
          : <Text style={styles.muted}>Add every hole to work out who won.</Text>}
      </View>;
    })}
  </GoldBox>;
}
