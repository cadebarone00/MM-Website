import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useState, type ReactNode } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { InviteFriends } from "~/components/InviteFriendsSheet.tsx";
import { SettingsRow } from "~/components/settings/SettingsParts.tsx";
import { TripAreaHeader } from "~/components/trips/TripAreaHeader.tsx";
import type { TeeTiming } from "@/lib/platform/codeTournaments";
import { drawPairs, makeTeeTimes, PAIR_FORMATS, PAIR_RULES, SEGMENT_OPTIONS, ungrouped, type League, type LeagueScoring, type PairFormat, type PairRule, type PairSegments } from "@/lib/platform/leagues";
import { LIVE_VISIBILITIES, LIVE_VISIBILITY_COPY, liveSettingsFrom, type LiveSettings } from "@/lib/platform/liveVisibility";
import { Button } from "~/components/Button.tsx";
import { CodeCard } from "~/components/CodeCard.tsx";
import { DateField } from "~/components/DateField.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { WizardChoices, WizardNote } from "~/components/setup/Wizard.tsx";
import { cleanGroups, dayLabel, movePlayer, timeDate, timeText } from "~/lib/leaguesUi.ts";
import { dayDate, dayText } from "~/lib/setupHelpers.ts";
import type { Act, LeagueReply } from "~/lib/useLeague.ts";
import { colors, fonts, gutter, radius, withAlpha } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";

type Settings = Partial<Pick<League, "scoring" | "skins" | "pairs">>;
type DraftGroup = { time: string; hole: number; scorer: string; players: string[] };
const EVERY = [8, 9, 10, 12, 15];
const STARTS: [TeeTiming["start"], string][] = [["1", "Off 1"], ["1&10", "Off 1 & 10"], ["shotgun", "Shotgun"]];
const ask = (title: string, message: string, action: string, destructive = false) => new Promise<boolean>((resolve) =>
  Alert.alert(title, message, [{ text: "Cancel", style: "cancel", onPress: () => resolve(false) }, { text: action, style: destructive ? "destructive" : "default", onPress: () => resolve(true) }]));

type Page = "home" | "League Info" | "Players" | "Balata Live" | "Tee Times" | "Leaderboard" | "Skins" | "Pairs" | "Copy League";
const SECTIONS = ["General", "Competition"] as const;

/**
 * League Settings (owner 2026-12-12: the Trip Settings look): full screen, ‹ back, rows that open pages. The organizer
 * gets General · Competition tabs; players get the General rows read only (+ Leave League). General = League Info,
 * Players, Balata Live, Tee Times, with Copy / End / Delete at the bottom; Competition = Leaderboard, Skins, Pairs.
 * Every change still saves straight away (website LeagueSettings, part 5b). Emailing the code stays on the website.
 */
export function LeagueSettings({ open, onClose, league, isOrganizer, problem, onSettings, act, onLive, onCopy, onDelete, onLeave }: {
  open: boolean; onClose: () => void; league: League; isOrganizer: boolean; problem: string | null; onSettings: (next: Settings) => Promise<LeagueReply>; act: Act;
  onLive: (next: LiveSettings) => Promise<LeagueReply>; onCopy: (date: string) => Promise<string | null>; onDelete: () => Promise<string | null>; onLeave: () => void;
}) {
  const [page, setPage] = useState<Page>("home");
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("General");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pairs = league.pairs;
  const setPairs = (next: Partial<League["pairs"]>) => void onSettings({ pairs: { ...pairs, ...next } });
  const setSkins = (next: Partial<League["skins"]>) => void onSettings({ skins: { ...league.skins, ...next } });
  const nameOf = (id: string) => league.players.find((p) => p.profileId === id)?.name ?? "Player";
  const started = league.holes.length > 0;
  const live = league.status === "live";
  const watching = liveSettingsFrom(league.liveVisibility, league.livePlayersCanShare, "private");
  const lateJoiner = pairs.teams.length > 0 && ungrouped({ players: league.players, groups: pairs.teams.map((team, i) => ({ number: i + 1, time: "", hole: 1, scorer: team[0], players: team })) }).length > 0;
  const close = () => { setPage("home"); setNote(null); onClose(); };
  const row = (name: Page, detail?: string) => <SettingsRow key={name} label={name} detail={detail} onPress={() => setPage(name)} />;
  const ended = <WizardNote>This league has ended. Its settings are locked.</WizardNote>;
  const end = async () => {
    if (!await ask("End the league?", "Scores lock and it moves to Past.", "End league")) return;
    setBusy(true); const r = await act({ action: "end" }); setBusy(false);
    setNote(r.ok ? null : r.message ?? "Couldn't end the league.");
  };
  const remove = async () => {
    if (!await ask(`Delete ${league.name}?`, "It's deleted for everyone. This can't be undone.", "Delete", true)) return;
    setBusy(true); setNote(await onDelete()); setBusy(false);
  };

  return (
    <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={page === "home" ? close : () => setPage("home")}>
      <FullScreenPage style={styles.page}>
        <TripAreaHeader title={page === "home" ? "League Settings" : page} backLabel={page === "home" ? "Back to league" : "Back to settings"} onBack={page === "home" ? close : () => setPage("home")} />
        {page === "home" && isOrganizer && <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Settings sections">
          {SECTIONS.map((name) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: section === name }} hitSlop={5} onPress={() => setSection(name)}
            style={[styles.tab, section === name && styles.tabOn]}><Text style={[styles.tabText, section === name && styles.tabTextOn]}>{name}</Text></Pressable>)}
        </View>}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {(problem || note) && <WizardNote tone="error">{note ?? problem}</WizardNote>}
          {page === "home" && (!isOrganizer || section === "General") && <View>
            {row("League Info", league.code)}
            {row("Players", String(league.players.length))}
            {isOrganizer && row("Balata Live", LIVE_VISIBILITY_COPY[watching.visibility].label)}
            {isOrganizer && row("Tee Times", league.groups.length ? `${league.groups.length} groups` : "Not set")}
          </View>}
          {page === "home" && isOrganizer && section === "Competition" && <View>
            {row("Leaderboard", league.scoring)}
            {row("Skins", league.skins.on ? "On" : "Off")}
            {row("Pairs", pairs.on ? "On" : "Off")}
          </View>}

          {page === "League Info" && <>
            <CodeCard kind="league" code={league.code} name={league.name} />
            <Section title="League">
              <Info label="Name" value={league.name} />
              <Info label="Date" value={dayLabel(league.date)} />
              <Info label="Course" value={courseDisplayName(league.course.name)} />
              {league.course.tee && <Info label="Tees" value={league.course.tee.name} />}
              <Info label="Status" value={live ? "Live" : "Ended"} />
            </Section>
          </>}
          {page === "Players" && <>
            {live && <InviteFriends kind="league" id={league.id} />}
            <Section title={`Players · ${league.players.length}`}>
              {league.players.length ? league.players.map((p) => <Info key={p.profileId} label={p.name} value={p.handicap == null ? "–" : `HCP ${p.handicap}`} />)
                : <WizardNote>No players yet. Share the code so people can join.</WizardNote>}
            </Section>
          </>}
          {page === "Balata Live" && isOrganizer && <Section title="Who can watch">
            <WizardChoices label="The live site" value={watching.visibility} options={LIVE_VISIBILITIES.map((v) => [v, LIVE_VISIBILITY_COPY[v].label])}
              onChange={(visibility) => void onLive({ ...watching, visibility })} />
            <WizardNote>{LIVE_VISIBILITY_COPY[watching.visibility].detail}</WizardNote>
            {watching.visibility !== "private" && (
              <WizardChoices label="Players can share the link" value={watching.playersCanShare ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No, only organizers"]]}
                onChange={(v) => void onLive({ ...watching, playersCanShare: v === "yes" })} />
            )}
          </Section>}
          {page === "Tee Times" && isOrganizer && (live ? <TeeTimesEditor league={league} onGroups={(groups) => void act({ action: "groups", groups })} /> : ended)}
          {page === "Leaderboard" && isOrganizer && (live ? <Section title="Leaderboard">
            <WizardChoices label="Scoring" value={league.scoring} options={[["Gross", "Gross"], ["Net", "Net"]]} onChange={(scoring: LeagueScoring) => void onSettings({ scoring })} />
          </Section> : ended)}
          {page === "Skins" && isOrganizer && (live ? <Section title="Skins">
            <WizardChoices label="League-wide skins" value={league.skins.on ? "on" : "off"} options={[["on", "On"], ["off", "Off"]]} onChange={(v) => setSkins({ on: v === "on" })} />
            {league.skins.on && (
              <>
                <WizardChoices label="Scoring" value={league.skins.net ? "net" : "gross"} options={[["gross", "Gross"], ["net", "Net"]]} onChange={(v) => setSkins({ net: v === "net" })} />
                <WizardChoices label="Ties" value={league.skins.carryover ? "carry" : "none"} options={[["carry", "Carry over"], ["none", "No skin"]]} onChange={(v) => setSkins({ carryover: v === "carry" })} />
              </>
            )}
          </Section> : ended)}
          {page === "Pairs" && isOrganizer && (live ? <Section title="2-person pairs">
            <WizardChoices label="Pairs game" value={pairs.on ? "on" : "off"} options={[["on", "On"], ["off", "Off"]]} onChange={(v) => setPairs({ on: v === "on" })} />
            {pairs.on && (
              <>
                <SelectField tone="dark" label="Format" value={pairs.format} options={PAIR_FORMATS.map((f) => ({ value: f.id, label: f.name }))} onChange={(format: PairFormat) => setPairs({ format })} />
                <WizardNote>{PAIR_FORMATS.find((f) => f.id === pairs.format)?.blurb ?? ""}</WizardNote>
                <WizardChoices label="Scoring" value={pairs.net ? "net" : "gross"} options={[["gross", "Gross"], ["net", "Net"]]} onChange={(v) => setPairs({ net: v === "net" })} />
                <WizardChoices label="Winners" value={pairs.segments} options={SEGMENT_OPTIONS.map((o) => [o.value, o.name] as [PairSegments, string])} onChange={(segments) => setPairs({ segments })} />
                {pairs.locked
                  ? <WizardNote>{`How pairs are drawn: ${PAIR_RULES.find((r) => r.id === pairs.rule)?.name ?? ""}`}</WizardNote>
                  : <SelectField tone="dark" label="How pairs are drawn" value={pairs.rule} options={PAIR_RULES.map((r) => ({ value: r.id, label: r.name }))} onChange={(rule: PairRule) => setPairs({ rule, locked: false })} />}
                <WizardNote>{PAIR_RULES.find((r) => r.id === pairs.rule)?.blurb ?? ""}</WizardNote>
                {pairs.teams.map((team, i) => <Text key={team.join()} style={styles.pair}>{`${i + 1}.  ${team.map(nameOf).join(" & ")}`}</Text>)}
                {!pairs.locked && <Button label={pairs.teams.length ? "Re-draw" : "Draw pairs"} variant="secondaryOnDark" disabled={league.players.length < 2} onPress={() => setPairs({ teams: drawPairs(league, pairs.rule) })} />}
                {!pairs.locked && pairs.teams.length > 0 && <Button label="Lock pairs" variant="secondaryOnDark" onPress={() => setPairs({ locked: true })} />}
                {pairs.locked && !started && <Button label="Unlock to re-draw" variant="secondaryOnDark" onPress={() => setPairs({ locked: false })} />}
                {league.players.length < 2 && <WizardNote>Pairs can be drawn once players have joined.</WizardNote>}
                {pairs.locked && <WizardNote>{started ? "Locked. Pairs can't change once scores are in." : "Locked. Everyone sees these pairs."}</WizardNote>}
                {lateJoiner && <WizardNote tone="warn">{`Someone joined after the pairs were drawn. ${pairs.locked && started ? "They aren't in a pair." : "Re-draw to include them."}`}</WizardNote>}
              </>
            )}
          </Section> : ended)}
          {page === "Copy League" && isOrganizer && <CopyLeague onCopy={onCopy} onCancel={() => setPage("home")} />}
        </ScrollView>
        {page === "home" && (!isOrganizer || section === "General") && <View style={styles.bottomButtons}>
          {isOrganizer ? <>
            <BottomButton label="Copy" onPress={() => setPage("Copy League")} />
            {live && <BottomButton label="End" disabled={busy} onPress={() => void end()} />}
            <BottomButton label="Delete" danger disabled={busy} onPress={() => void remove()} />
          </> : <BottomButton label="Leave League" danger onPress={() => { close(); onLeave(); }} />}
        </View>}
      </FullScreenPage>
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <View style={styles.info}><Text style={styles.infoLabel} numberOfLines={1}>{label}</Text><Text style={styles.infoValue} numberOfLines={1}>{value}</Text></View>;
}

function BottomButton({ label, onPress, danger = false, disabled = false }: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.bottomButton, danger && styles.bottomDanger, (pressed || disabled) && { opacity: 0.7 }]}>
    <Text style={[styles.bottomText, danger && styles.bottomDangerText]}>{label}</Text>
  </Pressable>;
}

/** Copy: next time's league, same players and settings, a new date (tee times and pairs start fresh). */
function CopyLeague({ onCopy, onCancel }: { onCopy: (date: string) => Promise<string | null>; onCancel: () => void }) {
  const [copyDate, setCopyDate] = useState(() => dayText(new Date()));
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Section title="Copy this league">
      <WizardNote>A new league with the same players and settings. Tee times and pairs start fresh.</WizardNote>
      <DateField tone="dark" label="New date" value={dayDate(copyDate)} minimumDate={new Date()} onChange={(d) => setCopyDate(dayText(d))} />
      <Button label={busy ? "Copying…" : "Make the copy"} disabled={busy} loading={busy} onPress={() => void (async () => { setBusy(true); setNote(await onCopy(copyDate)); setBusy(false); })()} />
      <Button label="Cancel" variant="secondaryOnDark" onPress={onCancel} />
      {note && <WizardNote tone="error">{note}</WizardNote>}
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.section}><Text style={styles.sectionTitle}>{title.toUpperCase()}</Text>{children}</View>;
}

/** A time on the tee sheet: the phone's time wheel (compact on iPhone). */
function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (time: string) => void }) {
  const [androidOpen, setAndroidOpen] = useState(false);
  const pick = (_e: unknown, date?: Date) => { setAndroidOpen(false); if (date) onChange(timeText(date)); };
  return (
    <View style={styles.timeField}>
      <Text style={styles.timeLabel}>{label}</Text>
      {Platform.OS === "ios"
        ? <DateTimePicker value={timeDate(value)} mode="time" display="compact" minuteInterval={1} onChange={pick} themeVariant="dark" accentColor={colors.gold} accessibilityLabel={label} />
        : <>
          <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setAndroidOpen(true)}><Text style={styles.timeValue}>{value || "Set"}</Text></Pressable>
          {androidOpen && <DateTimePicker value={timeDate(value)} mode="time" onChange={pick} />}
        </>}
    </View>
  );
}

/**
 * Tee Times (website TeeTimesEditor): make them (everyone shuffled into foursomes on the timing picked), then change any
 * group's time, starting hole or scorer, move a player to another group (or a new one), or put in someone who joined
 * later. Every change saves the whole set (a group whose players change starts its own game over).
 */
function TeeTimesEditor({ league, onGroups }: { league: League; onGroups: (groups: DraftGroup[]) => void }) {
  const [timing, setTiming] = useState<TeeTiming>({ first: "08:00", every: 10, start: "1" });
  const groups: DraftGroup[] = league.groups.map((g) => ({ time: g.time, hole: g.hole, scorer: g.scorer, players: g.players }));
  const loose = ungrouped(league);
  const nameOf = (id: string) => league.players.find((p) => p.profileId === id)?.name ?? "Player";
  const save = (next: DraftGroup[]) => onGroups(cleanGroups(next));
  const edit = (i: number, part: Partial<DraftGroup>) => save(groups.map((g, j) => (j === i ? { ...g, ...part } : g)));
  async function make() {
    if (groups.length && !await ask("Make new tee times?", "The groups you have now are replaced for everyone.", "Make new")) return;
    save(makeTeeTimes(league.players.map((p) => p.profileId), timing));
  }
  const moveTo = (id: string, current: number | null) => (
    <SelectField tone="dark" label={current == null ? "Add to" : "Move to"} value={current == null ? null : String(current)} placeholder="Choose"
      options={[...groups.flatMap((g, j) => (j !== current && g.players.length < 5 ? [{ value: String(j), label: `Group ${j + 1}` }] : [])), { value: String(groups.length), label: "New group" }]}
      onChange={(v) => { const to = Number(v); if (to !== current) onGroups(movePlayer(groups, id, to, timing.first)); }} />
  );

  return (
    <Section title="Tee Times">
      <TimeField label="First tee time" value={timing.first} onChange={(first) => setTiming({ ...timing, first })} />
      <WizardChoices label="Every" value={timing.every} options={EVERY.map((m) => [m, `${m} min`] as [number, string])} onChange={(every) => setTiming({ ...timing, every })} />
      <WizardChoices label="Start" value={timing.start} options={STARTS} onChange={(start) => setTiming({ ...timing, start })} />
      <Button label={groups.length ? "Re-make tee times" : "Make tee times"} variant="secondaryOnDark" disabled={!league.players.length} onPress={() => void make()} />
      {!league.players.length && <WizardNote>Tee times can be made once players have joined.</WizardNote>}
      {loose.length > 0 && groups.length > 0 && (
        <GoldBox style={styles.group}>
          <Text style={styles.groupTitle}>Not in a group</Text>
          {loose.map((p) => <View key={p.profileId} style={styles.player}><Text style={styles.playerName}>{p.name}</Text>{moveTo(p.profileId, null)}</View>)}
        </GoldBox>
      )}
      {groups.map((g, i) => (
        <GoldBox key={i} style={styles.group}>
          <Text style={styles.groupTitle}>{`Group ${i + 1}${league.groups[i]?.submitted ? " · Card in" : ""}`}</Text>
          <TimeField label="Time" value={g.time} onChange={(time) => edit(i, { time })} />
          <SelectField tone="dark" label="Hole" value={String(g.hole)} options={Array.from({ length: 18 }, (_, h) => ({ value: String(h + 1), label: String(h + 1) }))} onChange={(v) => edit(i, { hole: Number(v) })} />
          <SelectField tone="dark" label="Scorer" value={g.scorer} options={g.players.map((id) => ({ value: id, label: nameOf(id) }))} onChange={(scorer) => edit(i, { scorer })} />
          {g.players.map((id) => <View key={id} style={styles.player}><Text style={styles.playerName}>{nameOf(id)}</Text>{moveTo(id, i)}</View>)}
        </GoldBox>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  content: { gap: 14, padding: gutter, paddingBottom: 48 },
  // Trip Settings' organizer tabs and bottom buttons (components/trips/TripSettings.tsx).
  tabs: { flexDirection: "row", paddingHorizontal: gutter, marginTop: 4, marginBottom: 2 },
  tab: { flex: 1, height: 34, marginHorizontal: 2, borderRadius: radius.control, borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  tabOn: { borderColor: colors.avatarGold, backgroundColor: withAlpha(colors.avatarGold, 0.08) },
  tabText: { fontFamily: fonts.bold, fontSize: 15, color: withAlpha(colors.cream, 0.6) },
  tabTextOn: { color: colors.avatarGold },
  bottomButtons: { flexDirection: "row", gap: 10, paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 28, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: withAlpha(colors.avatarGold, 0.25) },
  bottomButton: { flex: 1, minHeight: 48, borderRadius: radius.control, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center" },
  bottomText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  bottomDanger: { borderColor: colors.errorOnMaroon },
  bottomDangerText: { color: colors.errorOnMaroon },
  info: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.avatarGold, 0.25) },
  infoLabel: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  infoValue: { fontFamily: fonts.regular, fontSize: 15, color: colors.wizardMuted },
  section: { gap: 10 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.2, color: colors.gold },
  pair: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  group: { gap: 8, padding: 12, borderRadius: radius.card, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  groupTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  player: { gap: 6 },
  playerName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  timeField: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, borderRadius: radius.control, borderWidth: 1, borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  timeLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.wizardMuted },
  timeValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
});
