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
import { RoundRecapView } from "~/components/RoundRecap.tsx";
import { PillToggle } from "~/components/PillToggle.tsx";
import { SearchBar, SearchNote, SearchProblem, SearchRow } from "~/components/Search.tsx";
import { SelectField } from "~/components/SelectField.tsx";
import { StateSlot, type SlotState } from "~/components/StateSlot.tsx";
import { useTabBadges } from "~/lib/tabBadges.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { NotificationTester } from "~/components/dev/NotificationTester.tsx";
import { TripCard } from "~/components/trips/TripCard.tsx";
import { TRIP_CARD_SAMPLES } from "~/components/trips/tripCardSamples.ts";

type GallerySection = "All" | "Screens" | "Components" | "States" | "Simulators" | "Notifications";
const GalleryContext = createContext<GallerySection>("All");
const screenSections = new Set(["Loading screen", "Full-screen notifications", "Slide-up (85%)"]);
const simulatorSections = new Set(["Golf tab simulator"]);
const stateSections = new Set(["Fixed-size slot (no jumping)", "Tab badge"]);

/** Dev only (Profile → Building blocks): every shared piece in every state, to check on the phone (Step 0). */
export default function BuildingBlocks() {
  const [category, setCategory] = useState<GallerySection>("All");
  const [showLoading, setShowLoading] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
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
      <RoundRecapView round={showRecap ? { course: { name: "Eagle Pointe Golf Club", place: "", ref: null }, total: 78, holesPlayed: 18 } : null} onContinue={() => setShowRecap(false)} onViewRounds={() => setShowRecap(false)} />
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
          <Button label="Open round recap" variant="dark" onPress={() => setShowRecap(true)} />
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
