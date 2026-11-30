import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { isCustomRef } from "@/lib/platform/golfGps/courseRefs";
import { ALL_STATS, customCourse, holeRange, type ScoringCourse } from "@/lib/platform/personalRound";
import { stakeUnit, type GameId } from "@/lib/platform/roundGames";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import {
  buildRoundSetup, emptyRoundSetupForm, firstName, handicapValue, playersLabel, roundSetupFormFromPresets, SETUP_PAGES,
  EMPTY_TEAM_BET, stakeText, startErrorMessage, usualTeeIndex, type RoundSetupForm,
} from "@/lib/platform/roundSetupForm";
import { golfPresetsFrom, type Preferences } from "@/lib/profile/preferences";
import { DateField } from "~/components/DateField.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { SettingsSection } from "~/components/settings/SettingsParts.tsx";
import { GamePicker } from "~/components/setup/GamePicker.tsx";
import { HolePicker } from "~/components/setup/HolePicker.tsx";
import { TeamSettings } from "~/components/setup/TeamSettings.tsx";
import { PlayersEditor } from "~/components/setup/PlayersEditor.tsx";
import { Wizard, WizardChoices, WizardField, WizardNote } from "~/components/setup/Wizard.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { builtPars, readPhoneRound, savePhoneRound, takePickedCourse, type PhoneRound, type PickedCourse } from "~/lib/roundStore.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

type CourseLoad = { status: "none" } | { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

/**
 * Play → Start a round (project_specs.md "Round setup as one settings page + Golf Settings presets", 2026-11-28): one
 * settings page, top to bottom — Course · Tees · Holes · Starting hole · Competition · Stats — and Start round at the
 * bottom. It opens filled in from my Golf Settings presets (☰ menu). Every choice is turned into the round by the shared
 * rules (lib/platform/roundSetupForm.ts), the same ones the website uses. Opened from course search (?ref&name&place).
 */
export default function NewRound() {
  useLightStatusBar();
  const params = useLocalSearchParams<{ ref?: string; name?: string; place?: string }>();
  const [form, setForm] = useState<RoundSetupForm>(() => ({ ...emptyRoundSetupForm(dayText(new Date())), startHole: 1, statsTracked: { ...ALL_STATS } }));
  const [picked, setPicked] = useState<PickedCourse | null>(null);
  const [load, setLoad] = useState<CourseLoad>({ status: "none" });
  // My live round with friends (one open round at a time): course, start day, and whether I keep score.
  const [live, setLive] = useState<{ id: string; course: string; startedAt: string; host: boolean } | null>(null);
  const [ending, setEnding] = useState(false);
  const [myName, setMyName] = useState("You");
  const [unfinished, setUnfinished] = useState<PhoneRound | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  // My Golf Settings presets fill the page in once, unless I've already changed something.
  const touched = useRef(false);
  const usualTees = useRef("");
  const set = useCallback((part: Partial<RoundSetupForm>) => { touched.current = true; setForm((current) => ({ ...current, ...part })); }, []);
  // The app always uses the team money for team games (never a hidden stake left over from presets).
  const built = useMemo(() => buildRoundSetup({ ...form, teamBet: form.teamBet ?? EMPTY_TEAM_BET }), [form]);

  useEffect(() => {
    let live = true;
    apiGet<{ preferences: Preferences | null; name?: string | null }>("/api/app/profile?view=settings").then((reply) => {
      if (live && reply.ok && reply.data.name) setMyName(reply.data.name);
      const prefs = reply.ok ? reply.data.preferences : null;
      if (!live || !prefs) return;
      usualTees.current = prefs.usualTees;
      if (touched.current) return;
      setForm((current) => {
        const preset = roundSetupFormFromPresets(current.datePlayed, golfPresetsFrom(prefs.golf));
        return { ...preset, course: current.course, tee: current.course && !current.course.custom ? usualTeeIndex(current.course.tees, prefs.usualTees) : current.tee };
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
      setForm((current) => ({ ...current, course, tee: usualTeeIndex(course.tees, usualTees.current) }));
      setLoad({ status: "ready" });
      return;
    }
    setLoad({ status: "error", message: !reply.ok && reply.code === "no_scorecard" ? "This course doesn't have a scorecard on file yet." : !reply.ok && !reply.code ? "Couldn't reach the course. Check your connection." : "Couldn't load this course's scorecard right now." });
  }, []);

  // The course from Play home's search, once.
  useEffect(() => {
    if (params.ref && params.name) void pick({ ref: params.ref, name: params.name, place: params.place ?? "" });
  }, [params.ref, params.name, params.place, pick]);

  // Back from "Change" course search with a new pick.
  useFocusEffect(useCallback(() => {
    const next = takePickedCourse();
    if (next) void pick(next);
  }, [pick]));

  // A live round with friends (offer to rejoin) or an unfinished round kept on this phone (ask before starting over).
  const findLive = useCallback(async () => {
    const mine = await apiJson<{ id?: string | null }>("/api/rounds/shared");
    if (!mine.ok || !mine.body.id) { setLive(null); return; }
    const id = mine.body.id;
    const reply = await apiJson<{ round?: SharedRound; me?: string }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
    const round = reply.ok ? reply.body.round : undefined, me = reply.ok ? reply.body.me : undefined;
    setLive({ id, course: round?.setup.course.name ?? "Your round", startedAt: round?.startedAt ?? "", host: !!round && round.host === me });
  }, []);
  useEffect(() => {
    let mounted = true;
    void findLive();
    readPhoneRound().then((round) => { if (mounted && round) setUnfinished(round); });
    return () => { mounted = false; };
  }, [findLive]);

  /** Delete (scorekeeper) or leave (friend's round) my live round, then look again: older test rounds show one by one. */
  function endLive() {
    if (!live) return;
    const action = live.host ? "delete" : "leave";
    Alert.alert(live.host ? "Delete this round?" : "Leave this round?", live.host ? "Scores are erased for everyone." : "", [
      { text: "Cancel", style: "cancel" },
      { text: live.host ? "Delete" : "Leave", style: "destructive", onPress: async () => {
        setEnding(true);
        const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(live.id)}`, { method: "POST", body: { action } });
        if (reply.ok) await findLive();
        setEnding(false);
        if (!reply.ok) Alert.alert("That didn't work", reply.error || "Try again.");
      } },
    ]);
  }

  async function start() {
    if (!built.setup) return;
    setStarting(true);
    setStartError(null);
    // Every round starts in the database, so there's always a code to share and friends can join any time.
    // Stats are each player's own choice (owner 2026-11-30: My stats on the scoring sheet), so every round allows all of them.
    const setup = { ...built.setup, stats: true, playerStats: true, statsTracked: undefined };
    const reply = await apiJson<{ id?: string }>("/api/rounds/shared", { method: "POST", body: { setup, invites: form.players.flatMap((p) => p.profileId ? [p.profileId] : []) } });
    setStarting(false);
    if (reply.ok && reply.body.id) { router.replace({ pathname: "/rounds/[id]", params: { id: reply.body.id } }); return; }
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
  const { def, fits, size, names, teamOf, teamFormat, handicapNote, longestHoles, closestHoles } = built;
  /** Holes: 18 or 9; a 9-hole round picks Front or Back (the starting hole follows the nine). */
  const setHoles = (holes: RoundSetupForm["holes"]) => set({ holes, longest: { ...form.longest, holes: null }, closest: { ...form.closest, holes: null } });

  if (live) {
    return (
      <Wizard step={0} steps={SETUP_PAGES.length} title="Round in progress" onBack={() => router.back()} nextLabel="Go to my round"
        onNext={() => router.replace({ pathname: "/rounds/[id]", params: { id: live.id } })}>
        <WizardNote>{live.startedAt ? `${live.course} · ${new Date(live.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : live.course}</WizardNote>
        <Pressable accessibilityRole="button" disabled={ending} style={styles.textButton} onPress={endLive}>
          <Text style={styles.textButtonText}>{ending ? "Working…" : live.host ? "Delete it and start new" : "Leave it and start new"}</Text>
        </Pressable>
      </Wizard>
    );
  }

  if (unfinished && !params.ref) {
    return (
      <Wizard step={0} steps={SETUP_PAGES.length} title="Unfinished round" onBack={() => router.back()} nextLabel="Pick up where I left off"
        onNext={() => router.replace({ pathname: "/rounds/[id]", params: { id: "phone" } })}>
        <WizardNote>{unfinished.setup.course.name} · started {new Date(unfinished.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</WizardNote>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => Alert.alert("Start a new round?", "The unfinished round will be deleted.", [
          { text: "Cancel", style: "cancel" },
          { text: "Start new", style: "destructive", onPress: () => { void savePhoneRound(null).then(() => setUnfinished(null)).catch(() => Alert.alert("Could not delete the round", "Check device storage and try again.")); } },
        ])}>
          <Text style={styles.textButtonText}>Start a new round</Text>
        </Pressable>
      </Wizard>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.gutter}><PageHeader title="Set up your round" back onBack={() => router.back()} tone="dark" /></View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">

          <SettingsSection title="Course">
            <View style={styles.group}>
              {picked ? (
                <View style={styles.picked}>
                  <View style={styles.pickedText}>
                    <Text style={styles.pickedName} numberOfLines={2}>{picked.name}</Text>
                    {picked.place ? <Text style={styles.pickedPlace}>{picked.place}</Text> : null}
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Change course" onPress={() => router.push({ pathname: "/courses/search", params: { for: "setup" } })}>
                    <Text style={styles.change}>Change</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/courses/search", params: { for: "setup" } })} style={styles.search}>
                  <SymbolView name="magnifyingglass" size={17} tintColor={colors.paperInkSoft} />
                  <Text style={styles.searchText}>Search for a course</Text>
                </Pressable>
              )}
              {load.status === "loading" && <View style={styles.loading}><ActivityIndicator color={colors.goldBright} /><WizardNote>Loading the scorecard…</WizardNote></View>}
              {picked && load.status === "error" && (
                <>
                  <WizardNote>{load.message}</WizardNote>
                  <Pressable accessibilityRole="button" style={styles.buildButton} onPress={async () => { const built = customCourse(picked.ref, picked.name, picked.place, await builtPars(picked.ref)); setForm((current) => ({ ...current, course: built })); setLoad({ status: "ready" }); }}>
                    <Text style={styles.buildText}>Build the scorecard as I play</Text>
                  </Pressable>
                </>
              )}
            </View>
          </SettingsSection>

          {/* Tees are picked per player on Who's playing (owner 2026-11-30); a built scorecard still takes its rating / slope here. */}
          {course?.custom && <SettingsSection title="Tees">
            <View style={styles.group}>
              {course.custom ? (
                  <>
                    <WizardNote>{course.par.some((p) => p !== 4) ? "Pars from your last round here. " : "Every hole starts at par 4. "}Tap Par on the scoring screen to change a hole.</WizardNote>
                    <View style={styles.twoUp}>
                      <View style={styles.flex}><WizardField label="Course rating" value={form.rating} onChange={(rating) => set({ rating })} placeholder="e.g. 71.2" keyboard="decimal-pad" /></View>
                      <View style={styles.flex}><WizardField label="Slope" value={form.slope} onChange={(slope) => set({ slope })} placeholder="e.g. 125" keyboard="number-pad" /></View>
                    </View>
                  </>
                ) : null}
            </View>
          </SettingsSection>}

          <SettingsSection title="Holes">
            <View style={styles.group}>
              <WizardChoices hideLabel label="How many holes" value={form.holes === "18" ? "18" : "9"} options={[["18", "18 holes"], ["9", "9 holes"]]}
                onChange={(count) => setHoles(count === "18" ? "18" : form.startHole === 10 ? "back" : "front")} />
              {form.holes !== "18" && (
                <WizardChoices label="Which nine" value={form.holes} options={[["front", "Front 9"], ["back", "Back 9"]]} onChange={setHoles} />
              )}
            </View>
          </SettingsSection>

          {/* 9 holes: no Starting hole section (the nine picks it). Owner 2026-11-30. */}
          {form.holes === "18" && (
            <SettingsSection title="Starting hole">
              <View style={styles.group}>
                <WizardChoices hideLabel label="Tee off on" value={form.startHole === 10 ? 10 : 1} options={[[1, "Hole 1"], [10, "Hole 10"]]} onChange={(startHole) => set({ startHole })} />
                {form.startHole === 10 && <WizardNote>You&apos;ll play 10 through 18, then 1 through 9.</WizardNote>}
              </View>
            </SettingsSection>
          )}

          <SettingsSection title="Competition">
            <View style={styles.group}>
              {/* Who keeps score: a small two-word switch on the same line as "Who's playing", */}
              <View style={styles.labelRow}>
                <Text style={styles.label}>Who&apos;s playing</Text>
                <View style={styles.scoringBox}>
                  <View style={styles.scoring} accessibilityRole="radiogroup" accessibilityLabel="Who keeps score">
                    {([["keeper", "Scorekeeper"], ["everyone", "Everyone"]] as const).map(([value, text]) => {
                      const on = (form.scoring ?? "keeper") === value;
                      return (
                        <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => set({ scoring: value })} style={[styles.scoringOption, on && styles.scoringOn]}>
                          <Text style={[styles.scoringText, on && styles.scoringTextOn]}>{text}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
              <PlayersEditor tees={course && !course.custom && course.tees.length ? course.tees : undefined} myTee={form.tee} onMyTee={(tee) => set({ tee })} myName={myName} hostNote={form.scoring === "everyone" ? "Host" : "Scorekeeper"} players={form.players} guests={form.guests} onPlayers={(players) => set({ players, teams: [] })} onGuests={(guests) => set({ guests, teams: [] })} />

              <Text style={styles.label}>Game</Text>
              <GamePicker gameId={form.gameId} onPick={(gameId) => set({ gameId, teams: [] })} />
              {def && !fits && <WizardNote tone="warn">{def.name} needs {playersLabel(def.players)}. You have {size}: change who&apos;s playing, or pick another game.</WizardNote>}
              {/* Team games (owner 2026-11-30): team names, teams, and the team money (Nassau / Total). */}
              {fits && def?.teams && (
                <TeamSettings names={names.map((n, i) => (i === 0 ? myName : n))} teams={names.map((_, i) => teamOf(i))} onTeams={(teams) => set({ teams })}
                  teamNames={form.teamNames ?? ["", ""]} onTeamNames={(teamNames) => set({ teamNames })}
                  bet={form.teamBet ?? EMPTY_TEAM_BET} onBet={(teamBet) => set({ teamBet })} nine={form.holes !== "18"} />
              )}
              {def && !def.teams && def.id !== "nassau" && !def.teamFormat && (
                <WizardField label={`$ per ${stakeUnit(def.id as GameId)} (optional)`} value={form.stake} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ stake: stakeText(text) })} />
              )}
              {def?.points && <PillToggle tone="dark" label="Birdies double" value={form.birdiesDouble} onChange={(birdiesDouble) => set({ birdiesDouble })} />}
              {def?.points && <PillToggle tone="dark" label="Eagles triple" value={form.eaglesTriple} onChange={(eaglesTriple) => set({ eaglesTriple })} />}
              {def?.id === "skins" && <PillToggle tone="dark" label="Carryovers" note="Tied holes carry to the next" value={form.carryovers} onChange={(carryovers) => set({ carryovers })} />}
              {def?.points && <PillToggle tone="dark" label="Allow doubles" note="A Double bet button on each hole" value={form.doubles} onChange={(doubles) => set({ doubles })} />}
              {def && !def.teamFormat && <PillToggle tone="dark" label="Use handicaps (net)" value={form.net} onChange={(net) => set({ net })} />}
              {def && form.net && !def.teamFormat && (
                <>
                  <WizardChoices label="Handicap allowance" value={form.allowance} options={[[100, "100%"], [90, "90%"], [80, "80%"]]} onChange={(allowance) => set({ allowance })} />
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

              <Text style={styles.label}>Side games</Text>
              <PillToggle tone="dark" label="Greenies" note="On every par 3" value={form.greenies.on} onChange={(on) => set({ greenies: { ...form.greenies, on } })} />
              {form.greenies.on && <WizardField label="$ per greenie (optional)" value={form.greenies.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ greenies: { ...form.greenies, value: stakeText(text) } })} />}
              <PillToggle tone="dark" label="Longest drive" value={form.longest.on} onChange={(on) => set({ longest: { ...form.longest, on } })} />
              {form.longest.on && (
                <>
                  <WizardField label="$ per longest drive (optional)" value={form.longest.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ longest: { ...form.longest, value: stakeText(text) } })} />
                  <HolePicker label="Longest drive holes" par={course?.par ?? []} range={holeRange(form.holes)} selected={longestHoles} onChange={(holes) => set({ longest: { ...form.longest, holes } })} />
                </>
              )}
              <PillToggle tone="dark" label="Closest to the pin" value={form.closest.on} onChange={(on) => set({ closest: { ...form.closest, on } })} />
              {form.closest.on && (
                <>
                  <WizardField label="$ per closest to the pin (optional)" value={form.closest.value} placeholder="$0" keyboard="decimal-pad" onChange={(text) => set({ closest: { ...form.closest, value: stakeText(text) } })} />
                  <HolePicker label="Closest to the pin holes" par={course?.par ?? []} range={holeRange(form.holes)} selected={closestHoles} onChange={(holes) => set({ closest: { ...form.closest, holes } })} />
                </>
              )}
              {(def || form.greenies.on || form.longest.on || form.closest.on) && <WizardNote>Money is only shown in the standings. Nothing is paid in the app.</WizardNote>}

              <Text style={styles.label}>Round</Text>
              <PillToggle tone="dark" label="Count toward handicap" note={course && handicapNote !== "Counts once you submit" ? handicapNote : null} value={form.countForHandicap && !teamFormat} onChange={(countForHandicap) => set({ countForHandicap })} disabled={teamFormat} />
              <DateField tone="dark" label="Date" value={dayDate(form.datePlayed)} maximumDate={new Date()} onChange={(date) => set({ datePlayed: dayText(date) })} />
            </View>
          </SettingsSection>


          {startError === "signed_out" ? <WizardNote tone="error">Sign in again to start a round.</WizardNote>
            : startError ? <WizardNote tone="error">{startError}</WizardNote> : null}
        </ScrollView>

        <View style={styles.bottom}>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !built.setup || !fits || starting, busy: starting }} disabled={!built.setup || !fits || starting}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); void start(); }}
            style={({ pressed }) => [styles.start, (!built.setup || !fits) && styles.startOff, pressed && styles.pressed]}>
            {starting ? <ActivityIndicator color={colors.maroon900} /> : <Text style={[styles.startText, (!built.setup || !fits) && styles.startTextOff]}>{!course ? "Pick a course to start" : "Start round"}</Text>}
          </Pressable>
        </View>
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
  page: { flex: 1, backgroundColor: colors.maroon900 },
  gutter: { paddingHorizontal: gutter },
  flex: { flex: 1 },
  content: { gap: 24, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 32 },
  group: { gap: 10 },
  label: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  scoringBox: { marginTop: 6 },
  scoring: { flexDirection: "row", padding: 2, borderRadius: 999, borderWidth: 1, borderColor: colors.wizardLine },
  scoringOption: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  scoringOn: { backgroundColor: colors.gold },
  scoringText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.wizardMuted },
  scoringTextOn: { color: colors.maroon900 },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.gold, borderRadius: radius.control, backgroundColor: colors.wizardFill },
  pickedText: { flex: 1, minWidth: 0 },
  pickedName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.cream },
  pickedPlace: { fontFamily: fonts.regular, fontSize: 13, color: colors.wizardMuted },
  change: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold, textDecorationLine: "underline" },
  search: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.paperBorder, borderRadius: radius.control, backgroundColor: colors.paper },
  searchText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.paperInkSoft },
  loading: { flexDirection: "row", alignItems: "center", gap: 10 },
  buildButton: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  buildText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.maroon900 },
  twoUp: { flexDirection: "row", gap: 8 },
  teams: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  team: { minWidth: "47%", flexGrow: 1, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: 10, backgroundColor: colors.wizardFill },
  teamTwo: { backgroundColor: colors.cream, borderColor: colors.cream },
  teamName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  teamLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  teamTwoText: { color: colors.maroon900 },
  hcpRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  hcpName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  hcpBox: { width: 96 },
  bottom: { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.wizardLine },
  start: { minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.gold },
  startOff: { opacity: 0.45 },
  startText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.maroon900 },
  startTextOff: { color: colors.maroon900 },
  pressed: { opacity: 0.85 },
  textButton: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  textButtonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold, textDecorationLine: "underline" },
});
