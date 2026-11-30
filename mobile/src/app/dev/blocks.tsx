import { createContext, useContext, useState, type ReactNode } from "react";
import { router } from "expo-router";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { Button } from "~/components/Button.tsx";
import { Card } from "~/components/Card.tsx";
import { CodeCard } from "~/components/CodeCard.tsx";
import { DateField } from "~/components/DateField.tsx";
import { LoadingScreen } from "~/components/LoadingScreen.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { RoundRecapView, type RecapExtra, type RecapRound } from "~/components/RoundRecap.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { StateSlot, type SlotState } from "~/components/StateSlot.tsx";
import { useTabBadges } from "~/lib/tabBadges.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { NotificationTester } from "~/components/dev/NotificationTester.tsx";
import { TripCard } from "~/components/trips/TripCard.tsx";
import { TRIP_CARD_SAMPLES } from "~/components/trips/tripCardSamples.ts";
import { ScheduleRoundBox, TeeSheet, type ScheduleRound } from "~/components/trips/TripGolfSchedule.tsx";

type GallerySection = "All" | "Screens" | "Components" | "States" | "Simulators" | "Notifications";
const GalleryContext = createContext<GallerySection>("All");
const screenSections = new Set(["Loading screen", "Full-screen notifications", "Slide-up (85%)"]);
const simulatorSections = new Set(["Golf tab simulator"]);
const stateSections = new Set(["Fixed-size slot (no jumping)", "Tab badge"]);

/** Dev only (Profile → Building blocks): every shared piece in every state, to check on the phone (Step 0). */
export default function BuildingBlocks() {
  const [category, setCategory] = useState<GallerySection>("All");
  const [showLoading, setShowLoading] = useState(false);
  const [showRecap, setShowRecap] = useState<"stroke" | "match" | "league" | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState(true);
  const [handicap, setHandicap] = useState(false);
  const [holes, setHoles] = useState<"18" | "front" | "back" | null>("18");
  const [date, setDate] = useState(new Date());
  const [query, setQuery] = useState("");
  const [slot, setSlot] = useState<SlotState["kind"]>("loading");
  const { play, setPlay } = useTabBadges();
  const slotState: SlotState = slot === "loading" ? { kind: "loading" } : slot === "empty" ? { kind: "empty", message: "No rounds yet." }
    : slot === "error" ? { kind: "error", message: "Couldn't load your rounds.", onRetry: () => setSlot("loading") } : { kind: "ready" };

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.gutter}><PageHeader title="Building blocks" back /></View>
      <Modal visible={showLoading} animationType="fade" onRequestClose={() => setShowLoading(false)}><View style={styles.loadingPreview}><LoadingScreen /><Pressable accessibilityRole="button" accessibilityLabel="Close loading screen" onPress={() => setShowLoading(false)} style={styles.previewClose}><Text style={styles.previewCloseText}>×</Text></Pressable></View></Modal>
      <RoundRecapView round={showRecap ? (showRecap === "match" ? RECAP_TRIP : showRecap === "league" ? RECAP_LEAGUE : RECAP_PLAY) : null}
        extra={showRecap === "match" ? RECAP_MATCH : showRecap === "league" ? RECAP_LEAGUE_EXTRA : RECAP_PLAY_EXTRA}
        onContinue={() => setShowRecap(null)} onViewRounds={() => setShowRecap(null)} />
      <View style={styles.filters}>
        {(["All", "Screens", "Components", "States", "Simulators", "Notifications"] as const).map((item) => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: category === item }} onPress={() => setCategory(item)} style={[styles.filter, category === item && styles.filterActive]}><Text style={[styles.filterText, category === item && styles.filterTextActive]}>{item}</Text></Pressable>)}
      </View>
      <GalleryContext.Provider value={category}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Every notification type: tap to send yourself a test (owner request 2026-11-27). */}
        {category === "Notifications" && <NotificationTester />}
        <Section title="Loading screen">
          <Button label="Open loading screen" variant="dark" onPress={() => setShowLoading(true)} />
        </Section>
        <Section title="Full-screen notifications">
          <Button label="Open round recap" variant="dark" onPress={() => setShowRecap("stroke")} />
          <Button label="Open round recap (trip match)" variant="dark" onPress={() => setShowRecap("match")} />
          <Button label="Open round recap (league)" variant="dark" onPress={() => setShowRecap("league")} />
        </Section>
        <Section title="Golf tab simulator">
          <Text style={styles.body}>The real Golf tab on a sample trip. Tap SIM (top right) for the controls.</Text>
          <Button label="Open Golf tab simulator" variant="dark" onPress={() => router.push("/dev/golf")} />
        </Section>
        <Section title="Box depth (lifted boxes + lead glow)">
          <Button label="Open box depth samples" variant="dark" onPress={() => router.push("/dev/depth")} />
        </Section>
        <Section title="Trip cards (My Trips)">
          <View style={[styles.darkBackground, { paddingHorizontal: gutter }]}>
            {TRIP_CARD_SAMPLES.map((sample) => <View key={sample.label}>
              <Text style={[styles.bodyOnDark, { fontSize: 12, opacity: 0.6, marginTop: 8 }]}>{sample.label}</Text>
              <TripCard trip={sample.trip} phase={sample.phase} odds={sample.odds} onPress={() => {}} />
            </View>)}
          </View>
        </Section>
        <Section title="Golf Schedule round box">
          <GolfScheduleBoxSample />
        </Section>
        <Section title="Dark Mode Background">
          <View style={styles.darkBackground}><Text style={styles.bodyOnDark}>Dark Mode Background</Text></View>
        </Section>
        <Section title="Buttons">
          <Button label="Primary" onPress={() => {}} />
          <Button label="Secondary" variant="secondary" onPress={() => {}} />
          <Button label="Dark" variant="dark" onPress={() => {}} />
          <Button label="Delete round" variant="danger" onPress={() => {}} />
          <Button label="Tap to load" loading={busy} onPress={() => { setBusy(true); setTimeout(() => setBusy(false), 1500); }} />
          <Button label="Disabled" disabled onPress={() => {}} />
        </Section>

        <Section title="Cards">
          <Card><Text style={styles.body}>Light card on the cream page.</Text></Card>
          <Card tone="dark"><Text style={styles.bodyOnDark}>Dark maroon card.</Text></Card>
        </Section>

        <Section title="Avatars">
          <Card tone="dark">
            <View style={styles.row}>
              <Avatar name="Cade Barone" size={24} />
              <Avatar name="Cade Barone" size={40} />
              <Avatar name="Cam Smith" size={56} />
              <Avatar name="Uncle Rob" size={72} />
              <Avatar name="" size={40} />
            </View>
          </Card>
          <View style={styles.row}>
            <Avatar name="Cade Barone" size={40} onLight />
            <Text style={styles.body}>On a light page</Text>
          </View>
        </Section>

        <Section title="Slide-up (85%)">
          <Button label="Open a slide-up" variant="dark" onPress={() => router.push("/dev/sheet")} />
        </Section>

        <Section title="Page header">
          <Card><PageHeader title="Round" back onBack={() => {}} onSettings={() => {}} /></Card>
        </Section>

        <Section title="Pill toggles">
          <Card>
            <PillToggle label="Track stats" value={stats} onChange={setStats} />
            <PillToggle label="Count toward handicap" value={handicap} onChange={setHandicap} />
            <PillToggle label="Disabled" value={false} onChange={() => {}} disabled />
          </Card>
        </Section>

        <Section title="Select + date">
          <SelectField label="Holes" value={holes} onChange={setHoles}
            options={[{ value: "18", label: "18 holes" }, { value: "front", label: "Front 9" }, { value: "back", label: "Back 9" }]} />
          <DateField label="Date" value={date} onChange={setDate} />
        </Section>

        <Section title="Invite code">
          <CodeCard kind="round" code="ABC234" name="Eagle Pointe" />
        </Section>

        <Section title="Search">
          <View style={styles.searchPage}>
            <SearchBar value={query} onChange={setQuery} onBack={() => {}} onCancel={() => setQuery("")} placeholder="Search golfers" />
            <SearchRow title="Cade Barone" subtitle="@cade" person={{ name: "Cade Barone" }} onPress={() => {}} />
            <SearchRow title="Eagle Pointe Golf Club" subtitle="Tampa, FL" icon="flag" onPress={() => {}} />
            <SearchNote>No golfers match that name.</SearchNote>
            <SearchProblem>Search isn&apos;t working right now. Try again.</SearchProblem>
          </View>
        </Section>

        <Section title="Fixed-size slot (no jumping)">
          <View style={styles.row}>
            {(["loading", "empty", "error", "ready"] as const).map((kind) => (
              <Button key={kind} label={kind} variant={slot === kind ? "dark" : "secondary"} onPress={() => setSlot(kind)} style={styles.small} />
            ))}
          </View>
          <Card height={140}>
            <StateSlot state={slotState} height={108}>
              <Text style={styles.body}>Loaded content, same height as every other state.</Text>
            </StateSlot>
          </Card>
          <Text style={styles.body}>This text never moves.</Text>
        </Section>

        <Section title="Tab badge">
          <View style={styles.row}>
            <Button label="Badge +1" variant="secondary" onPress={() => setPlay(play + 1)} style={styles.small} />
            <Button label="Clear" variant="secondary" onPress={() => setPlay(0)} style={styles.small} />
          </View>
          <Text style={styles.body}>Play tab badge: {play}. Go back to the tabs to see it.</Text>
        </Section>
      </ScrollView>
      </GalleryContext.Provider>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const selected = useContext(GalleryContext);
  const category = screenSections.has(title) ? "Screens" : simulatorSections.has(title) ? "Simulators" : stateSections.has(title) ? "States" : "Components";
  if (selected !== "All" && selected !== category) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  loadingPreview: { flex: 1 },
  previewClose: { position: "absolute", top: 55, right: 16, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  previewCloseText: { color: colors.cream, fontSize: 32 },
  darkBackground: { backgroundColor: colors.darkBackground, borderRadius: 16, padding: gutter, minHeight: 80, justifyContent: "center" },
  gutter: { paddingHorizontal: gutter },
  filters: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: gutter, paddingBottom: 16, gap: 8 },
  filter: { flexGrow: 1, minHeight: 40, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  filterActive: { backgroundColor: colors.maroon900, borderColor: colors.maroon900 },
  filterText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  filterTextActive: { color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 28 },
  section: { gap: 10 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  sectionBody: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  small: { flex: 1, minWidth: 70, height: 44 },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  bodyOnDark: { fontFamily: fonts.regular, fontSize: 16, color: colors.onMaroon },
  searchPage: { backgroundColor: colors.maroon900, borderRadius: 16, padding: gutter },
});

/** Pretend rounds for the after-round recap samples (project_specs.md "After-round recap"). */
const RECAP_PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const RECAP_STROKES = [4, 6, 2, 5, 4, 6, 3, 5, 4, 5, 4, 3, 4, 4, 5, 4, 4, 6];
const recapHoles = (stats: boolean): RecapRound["holes"] => RECAP_PAR.map((par, i) => ({
  number: i + 1, par, strokes: RECAP_STROKES[i],
  putts: stats ? (RECAP_STROKES[i] <= par ? 2 : 1 + (i % 2)) : null,
  fairway: stats && par !== 3 ? (i % 3 === 0 ? "left" : "center") : null,
  green: stats ? (RECAP_STROKES[i] - par <= 0 ? "center" : "right") : null,
  penalties: stats && i === 5 ? { fairway: true, green: false } : undefined,
}));
const RECAP_PLAY: RecapRound = { id: "sample-play", source: "personal", datePlayed: "2026-11-28", format: "Skins", course: { name: "Eagle Pointe Golf Club", place: "", ref: null },
  holes: recapHoles(true), total: RECAP_STROKES.reduce((a, b) => a + b, 0) };
const RECAP_TRIP: RecapRound = { ...RECAP_PLAY, id: "sample-trip", source: "trip", sourceLabel: "Scottsdale 2027", course: { name: "TPC Scottsdale (Stadium)", place: "", ref: null }, holes: recapHoles(true) };
/** Play sample: a $5 skins game in the group (the GAME page). */
const RECAP_PLAY_EXTRA: RecapExtra = { games: [{ name: "Skins", holesWon: 3, pnl: 25, bestHole: { hole: 9, amount: 15 }, standing: "4 skins" }] };
const RECAP_LEAGUE: RecapRound = { ...RECAP_PLAY, id: "sample-league", source: "league", sourceLabel: "Tuesday Night League", course: { name: "Eagle Pointe Golf Club", place: "", ref: null }, holes: recapHoles(false) };
const RECAP_LEAGUE_EXTRA: RecapExtra = {
  format: "Net stroke play",
  games: [{ name: "Stableford", holesWon: 4, pnl: -10, bestHole: { hole: 3, amount: 10 }, standing: "34 pts" }],
};
const RECAP_MATCH: RecapExtra = {
  games: [{ name: "Wolf", holesWon: 6, pnl: 12, bestHole: { hole: 15, amount: 8 }, standing: "+6" }],
  format: "Alternate Shot",
  match: { result: "won", label: "Won 3&2", holes: [1, 1, 1, 0, -1, 0, 0, 1, 0, 0, 0, 0, -1, 0, 1, 0], firstHole: 1 },
  curve: { points: [0.48, 0.55, 0.62, 0.5, 0.58, 0.47, 0.52, 0.6, 0.66, 0.61, 0.7, 0.74, 0.81, 0.78, 0.88, 0.93, 1], final: { me: 1, halved: 0, them: 0 }, mine: "Maroon", theirs: "White" },
};

/** ☰ Golf Schedule's round box in its states (the real ScheduleRoundBox); Tee sheet opens the real 85% slide-up. */
const SCHEDULE_ROUNDS: { label: string; competitive: boolean; round: ScheduleRound }[] = [
  { label: "Competition round, tee times set", competitive: true, round: { key: "0-0", day: 0, slot: 0, number: 1, date: "2027-04-22", course: "Pinehurst No. 2", picked: true, teeTimes: ["08:10", "08:20"], format: "Fourball",
    groups: [{ time: "08:10", players: ["Cade Barone", "Cam Latto", "Jake Parker", "Mike Chen"] }, { time: "08:20", players: ["Collin Ross", "Pete Peabody", "Alex Rivera", "Luke Sherrell"] }] } },
  { label: "Competition round, no format yet", competitive: true, round: { key: "1-0", day: 1, slot: 0, number: 2, date: "2027-04-23", course: "Pine Needles", picked: true, teeTimes: [], format: undefined, groups: [] } },
  { label: "No competition, course not picked", competitive: false, round: { key: "2-0", day: 2, slot: 0, number: 3, date: "2027-04-24", course: "Course TBD", picked: false, teeTimes: [], format: undefined, groups: [] } },
];

function GolfScheduleBoxSample() {
  const [open, setOpen] = useState<ScheduleRound | null>(null);
  return <View style={{ backgroundColor: colors.maroon900, borderRadius: 16, padding: gutter, gap: 12 }}>
    {SCHEDULE_ROUNDS.map((sample) => <View key={sample.label} style={{ gap: 6 }}>
      <Text style={[styles.bodyOnDark, { fontSize: 12, opacity: 0.6 }]}>{sample.label}</Text>
      <ScheduleRoundBox round={sample.round} competitive={sample.competitive} onTeeSheet={() => setOpen(sample.round)} />
    </View>)}
    {open && <TeeSheet round={open} onClose={() => setOpen(null)} />}
  </View>;
}
