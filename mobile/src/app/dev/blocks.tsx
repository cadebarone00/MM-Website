import { createContext, useContext, useState, type ReactNode } from "react";
import { useDarkStatusBar } from "~/lib/statusBar.ts";
import { router } from "expo-router";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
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
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";
import { NotificationTester } from "~/components/dev/NotificationTester.tsx";
import { AppLaunchPreview } from "~/components/dev/AppLaunchPreview.tsx";
import { TripCardSimulator } from "~/components/dev/TripCardSimulator.tsx";
import { ProfileHeroSimulator } from "~/components/dev/ProfileHeroSimulator.tsx";
import { LiveRoundSimulator } from "~/components/dev/LiveRoundSimulator.tsx";
import { TripPlayerCardSimulator } from "~/components/dev/TripPlayerCardSimulator.tsx";
import { StoryStickerSamples } from "~/components/dev/StoryStickerSamples.tsx";
import { VenuePlaceCard } from "~/components/trips/TripVenue.tsx";
import { FeedPostCard } from "~/components/play/Feed.tsx";
import { RoundBox, ScheduleRoundBox, TeeSheet, type ScheduleRound } from "~/components/trips/TripGolfSchedule.tsx";
import type { Place, PlaceCategory } from "@/lib/platform/venuePlaces";

type GallerySection = "All" | "Screens" | "Components" | "States" | "Simulators" | "Notifications";
const GalleryContext = createContext<GallerySection>("All");
const screenSections = new Set(["App Skins", "Loading screen","Full-screen notifications", "Slide-up (85%)"]);
const simulatorSections = new Set(["Account Creation simulator", "Profile Photo simulator","Friends simulator", "Live Activity designs", "Trip simulator", "Maroon Masters scoring simulator", "Trip onboarding simulator", "Round Moments simulator", "Match Selection simulator", "Match Selection animation", "Trip player cards", "Profile top (bio + socials)", "Friends' live rounds", "Import Round simulator", "Play simulator", "Tourney scoring simulator", "GPS Scoring simulator", "Play: 2 Players", "Start Round page", "Join screen simulator", "Scorecard simulator", "Live round simulator", "Player live round simulator", "Play tab: during a round", "Play Tab Leaderboard Sim", "Testimonial ask"]);
const stateSections = new Set(["Fixed-size slot (no jumping)", "Tab badge"]);

/** Dev only (Profile → Building blocks): every shared piece in every state, to check on the phone (Step 0). */
export default function BuildingBlocks() {
  useDarkStatusBar(); // cream page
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
        <Section title="App Skins">
          <AppLaunchPreview />
        </Section>
        <Section title="Loading screen">
          <View style={styles.loadingInline}><LoadingScreen preview /></View>
          <Button label="Open loading screen" variant="dark" onPress={() => setShowLoading(true)} />
        </Section>
        <Section title="Full-screen notifications">
          <Button label="Open round recap" variant="dark" onPress={() => setShowRecap("stroke")} />
          <Button label="Open round recap (trip match)" variant="dark" onPress={() => setShowRecap("match")} />
          <Button label="Open round recap (league)" variant="dark" onPress={() => setShowRecap("league")} />
        </Section>
        <Section title="Account Creation simulator">
          <Text style={styles.body}>Every Sign up and Log in screen, start to finish: email, code (123456), password, name, birthday, photo, Last step, Profile Created, plus Log in and Forgot password. Tap Terms of Service or Privacy Policy to read the drafts. Pretend only: no account, no email, nothing saved. Tap SIM for who's signing up and what goes wrong.</Text>
          <Button label="Open Account Creation simulator" variant="dark" onPress={() => router.push("/dev/signup-sim")} />
        </Section>
        <Section title="Profile Photo simulator">
          <Text style={styles.body}>Sign-up photo step and Edit profile with the new circle cropper: pick a photo, drag and pinch the circle, Preview, Submit. Shows the photo's size before and after. Pretend upload unless SIM → Upload is Real (that changes YOUR photo). Tap SIM for what goes wrong.</Text>
          <Button label="Open Profile Photo simulator" variant="dark" onPress={() => router.push("/dev/photo-sim")} />
        </Section>
        <Section title="Live Activity designs">
          <Text style={styles.body}>Every Live Activity on one page: lock screen card, Dynamic Island pill, long-press and tiny circle, for trips and Play rounds, in Balata or Maroon Masters colors. Sample data only. "Show the real one" puts a sample on your real lock screen.</Text>
          <Button label="Open Live Activity designs" variant="dark" onPress={() => router.push("/dev/live-activity")} />
        </Section>
        <Section title="Trip simulator">
          <Text style={styles.body}>The real trip page on a made-up trip: every tab, Golf Schedule, Trip Settings, Start round. Changes are pretend. Tap SIM (top right) for the controls.</Text>
          <Button label="Open Trip simulator" variant="dark" onPress={() => router.push("/dev/trip")} />
        </Section>
        <Section title="Maroon Masters scoring simulator">
          <Text style={styles.body}>Run a sample day from Trip Control through Start Round, scoring and submission. Tap SIM to switch between organizer and player.</Text>
          <Button label="Open Maroon Masters scoring" variant="dark" onPress={() => router.push("/dev/trip-scoring")} />
        </Section>
        <Section title="Trip onboarding simulator">
          <Text style={styles.body}>Every Create a Trip page, start to finish: name, place and dates, what's next, rounds, competition, flights, hotel, rental car, then Create Trip and the invite link. Type anything: nothing is saved and no trip is made. Tap SIM to jump to a page or start over.</Text>
          <Button label="Open Trip onboarding simulator" variant="dark" onPress={() => router.push("/dev/trip-onboarding")} />
        </Section>
        <Section title="Round Moments simulator">
          <Text style={styles.body}>Be one player on a made-up 2-day, 4-round trip. Press Play (or jump the clock), turn rounds on as the organizer, and watch their real Home golf box, their lock screen (Live Activity + notifications as they arrive) and the moment timeline change. Nothing is saved.</Text>
          <Button label="Open Round Moments simulator" variant="dark" onPress={() => router.push("/dev/round-moments")} />
        </Section>
        <Section title="Import Round simulator">
          <Text style={styles.body}>The real Import Round page on a sample course: Totals, Hole By Hole, Hole By Hole With Stats. Saves are pretend. Tap SIM (top right) for the controls.</Text>
          <Button label="Open Import Round simulator" variant="dark" onPress={() => router.push("/dev/import-round")} />
        </Section>
        <Section title="QR Invites">
          <Text style={styles.body}>The Join card (Play, Trip, Tourney, League with allowed and greyed-out rows, tap one for its QR) and my friend QR, on made-up data. Tap SIM to switch.</Text>
          <Button label="Open QR Invites" variant="dark" onPress={() => router.push("/dev/qr-invites")} />
        </Section>
        <Section title="Testimonial ask">
          <Text style={styles.body}>After a milestone (5th round, first trip, first tourney, first league, 30 days) the Share a Review! slide-up appears the next time the app opens. Also the optional lock-screen push for each milestone. Nothing is saved or sent. Tap SIM to switch.</Text>
          <Button label="Open Testimonial ask" variant="dark" onPress={() => router.push("/dev/testimonial-ask")} />
        </Section>
        <Section title="Fairway Background">
          <Text style={styles.body}>The slow, blurred, green-tinted fairway video that plays behind pages like Friends. Tap SIM to try lighter or darker tint.</Text>
          <Button label="Open Fairway Background" variant="dark" onPress={() => router.push("/dev/fairway-background")} />
        </Section>
        <Section title="Start Round page">
          <Text style={styles.body}>The page every round starts from: Play, Trip, Maroon Masters, Tourney or League; stroke or match play; attesting on (who you're marking) or off. Tap SIM to switch.</Text>
          <Button label="Open Start Round page" variant="dark" onPress={() => router.push("/dev/start-round")} />
        </Section>
        <Section title="Join screen simulator">
          <Text style={styles.body}>The page that opens when you tap an invite (link, Messages, Activity): Trip, Tourney, League (new Start Round look with Who's in) or Play; link or friend invite, needs handicap, already in, closed, broken link, loading, join failed. Tap SIM to switch.</Text>
          <Button label="Open Join screen simulator" variant="dark" onPress={() => router.push("/dev/join")} />
        </Section>
        <Section title="Play: 2 Players">
          <Text style={styles.body}>One pretend round played from both phones: the floating button switches between Cade (host) and Cam (invited friend). Create the round, attest on or off, join, score both sides, submit. Nothing is saved.</Text>
          <Button label="Open Play: 2 Players" variant="dark" onPress={() => router.push("/dev/play-two")} />
        </Section>
        <Section title="Play simulator">
          <Text style={styles.body}>The real Play round screen and scorecard on a sample course, with or without stats. Your real round on this phone isn't touched. Tap SIM for the controls.</Text>
          <Button label="Open Play simulator" variant="dark" onPress={() => router.push("/dev/play-round")} />
        </Section>
        <Section title="Tourney scoring simulator">
          <Text style={styles.body}>The real Tourney scoring screen on the round sheet, against a pretend tournament: Attesting or Individual, your attester's copy matching, one hole off or not in yet, and saving with no signal. Nothing reaches the server. Tap SIM for the controls.</Text>
          <Button label="Open Tourney scoring simulator" variant="dark" onPress={() => router.push("/dev/tourney-round")} />
        </Section>
        <Section title="GPS Scoring simulator">
          <Text style={styles.body}>The real Play round screen on a pretend GPS-ready course: set the tee and pin, drop your shots, answer the questions and submit each hole. Tap SIM for every hole state, no signal, course not ready and location denied. Your real round and GPS data on this phone aren't touched.</Text>
          <Button label="Open GPS Scoring simulator" variant="dark" onPress={() => router.push("/dev/gps-scoring")} />
        </Section>
        <Section title="Scorecard simulator">
          <Text style={styles.body}>Try the scorecard with sample scores. Tap SIM to turn stats and attesting on or off.</Text>
          <Button label="Open Scorecard simulator" variant="dark" onPress={() => router.push("/dev/scorecard")} />
        </Section>
        <Section title="Live round simulator">
          <Text style={styles.body}>The real profile and Friends → Playing screens with made-up friends playing. Starts on a pretend lock screen: tap the notification and the live round slides up on their profile. Tap SIM for the round type, stage and states.</Text>
          <Button label="Open Live round simulator" variant="dark" onPress={() => router.push("/dev/live-round")} />
        </Section>
        <Section title="Round alerts simulator">
          <Text style={styles.body}>Play a made-up round hole by hole and see which alerts go out (59 Watch, PR Watch, birdie streaks, eagles, aces, the turn, hot and struggling), their wording and who gets them. Nothing is sent.</Text>
          <Button label="Open Round alerts simulator" variant="dark" onPress={() => router.push("/dev/round-alerts")} />
        </Section>
        <Section title="Friends simulator">
          <Text style={styles.body}>Start on Play, open Friends, and use SIM to change the number of fictional friends in each activity section.</Text>
          <Button label="Open Friends simulator" variant="dark" onPress={() => router.push("/dev/friends-sim")} />
        </Section>
        <Section title="Player live round simulator">
          <Text style={styles.body}>Score a made-up round and open your live sheet. Switch between Play, Trip, Tourney and League, with attesting and stats on or off. Comments and reactions stay in the simulator.</Text>
          <Button label="Open Player live round simulator" variant="dark" onPress={() => router.push("/dev/player-live-round")} />
        </Section>
        <Section title="Balata Live watch screen">
          <Text style={styles.body}>A real past Maroon Masters trip, played back as if it were live. Tap SIM to pick the trip, the day and the time of day. The TV board itself only plays on a real event; on the computer, see it at /dev/live/past.</Text>
          <Button label="Open Balata Live watch" variant="dark" onPress={() => router.push("/dev/live-watch")} />
        </Section>
        <Section title="Play tab: during a round">
          <Text style={styles.body}>The real top of the Play tab with a made-up round. Tap SIM to switch Play, Trip, League or Tourney, the point in the round (before tee off, mid-round, waiting to attest, finished today), match play, hole and score.</Text>
          <Button label="Open Play tab simulator" variant="dark" onPress={() => router.push("/dev/play-tab")} />
        </Section>
        <Section title="Play Tab Leaderboard Sim">
          <Text style={styles.body}>The course video board on the Play tab. Try board videos (the Maroon Masters video with Play, Pause, Stop and sound), sponsor panels and the ticker.</Text>
          <Button label="Open Play Tab Leaderboard Sim" variant="dark" onPress={() => router.push("/dev/leaderboard-sim")} />
        </Section>
        <Section title="Match Selection simulator">
          <Button label="Open Match Selection simulator" variant="dark" onPress={() => router.push("/dev/match-selection")} />
        </Section>
        <Section title="Match Selection animation">
          <Button label="Open Match Selection animation" variant="dark" onPress={() => router.push("/dev/match-selection-animation")} />
        </Section>
        <Section title="Trip player cards">
          <TripPlayerCardSimulator />
        </Section>
        <Section title="Box depth (lifted boxes + lead glow)">
          <Button label="Open box depth samples" variant="dark" onPress={() => router.push("/dev/depth")} />
        </Section>
        <Section title="Trip cards (My Trips)">
          <TripCardSimulator />
        </Section>
        <Section title="Profile top (bio + socials)">
          <ProfileHeroSimulator />
        </Section>
        <Section title="Friends' live rounds">
          <LiveRoundSimulator />
        </Section>
        <Section title="Golf Schedule round box">
          <GolfScheduleBoxSample />
        </Section>
        <Section title="Venue place card">
          <VenueCardSample />
        </Section>
        <Section title="Story stickers (Instagram)">
          <StoryStickerSamples />
        </Section>
        <Section title="Feed post (Play home)">
          <FeedPostSample />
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

/**
 * The real Venue tab place card (TripVenue's VenuePlaceCard) with conditionals: how many reviews, how many stars, category,
 * heart, itinerary button and a long name — so every look of the box can be checked on the phone.
 */
/** Play home's Feed post box (components/play/Feed.tsx) with conditionals: picture, button, short / long text, how old. */
function FeedPostSample() {
  const [picture, setPicture] = useState(true);
  const [button, setButton] = useState(true);
  const [long, setLong] = useState(false);
  const [sponsored, setSponsored] = useState(true);
  const [age, setAge] = useState<"now" | "hours" | "days" | "old">("hours");
  const [now] = useState(() => Date.now());
  const ago = { now: 20_000, hours: 3 * 3_600_000, days: 4 * 86_400_000, old: 40 * 86_400_000 }[age];
  const post = {
    id: "sample-post", sponsored, publishedAt: new Date(now - ago).toISOString(),
    title: long ? "Golf Trips are here: plan the whole trip with your group in one place" : "Golf Trips are here",
    body: long ? "Set the schedule, pick teams with a live draft, score every round on your phone and follow the live leaderboard. Invite your group with a code, add flights and plans to the itinerary, and see who's playing each day." : "Plan your next trip with the group.",
    imageUrl: picture ? "https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=800" : null,
    button: button ? { label: "Start a trip", action: "screen" as const, target: "/golf-trips" } : null,
  };
  const chips = <T extends string | boolean>(label: string, items: [T, string][], value: T, set: (v: T) => void) => (
    <View style={styles.condRow}>
      <Text style={styles.condLabel}>{label}</Text>
      <View style={styles.row}>
        {items.map(([v, text]) => <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ checked: value === v }} onPress={() => set(v)}
          style={[styles.condChip, value === v && styles.filterActive]}><Text style={[styles.condText, value === v && styles.filterTextActive]}>{text}</Text></Pressable>)}
      </View>
    </View>
  );
  return <>
    <Text style={styles.condHeading}>Conditionals</Text>
    {chips("Picture", [[true, "On"], [false, "Off"]], picture, setPicture)}
    {chips("Button", [[true, "On"], [false, "Off"]], button, setButton)}
    {chips("Text", [[false, "Short"], [true, "Long"]], long, setLong)}
    {chips("Sponsored", [[true, "On"], [false, "Off"]], sponsored, setSponsored)}
    {chips("Posted", [["now", "Just now"], ["hours", "Hours ago"], ["days", "Days ago"], ["old", "Weeks ago"]], age, setAge)}
    <View style={[styles.darkBackground, { marginHorizontal: -gutter, borderRadius: 0 }]}>
      <FeedPostCard post={post} now={now} />
    </View>
  </>;
}

const LIKER_SAMPLES =["Cam Smith", "Uncle Rob", "Jake Miller", "Tyler Brooks", "Matt Reyes", "Sam Ortiz"].map((name, i) => ({ profileId: `sample-${i}`, name }));

function VenueCardSample() {
  const [reviews, setReviews] = useState<0 | 1 | 12 | 240>(12);
  const [stars, setStars] = useState(4.5);
  const [category, setCategory] = useState<PlaceCategory>("food");
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(false);
  const [canAdd, setCanAdd] = useState(true);
  const [long, setLong] = useState(false);
  const [tripAdds, setTripAdds] = useState(0);
  const [others, setOthers] = useState(2);
  // Who liked it: the rest of the group, plus me when my heart is on.
  const likers = [...LIKER_SAMPLES.slice(0, others), ...(saved ? [{ profileId: "me", name: "Cade Barone" }] : [])];
  const place: Place = {
    id: "sample-place", category, latitude: 33.5, longitude: -111.93, tripAdds, savedByGroup: likers.length > 0,
    name: long ? "The Original Old Town Scottsdale Steakhouse & Whiskey Bar" : "Mastro's Steakhouse",
    address: long ? "8852 East Pinnacle Peak Road, Suite 101, Scottsdale, AZ 85255" : "8852 E Pinnacle Peak Rd, Scottsdale",
    detail: "Steakhouse · $$$", ratingCount: reviews, ratingAverage: reviews ? stars * 2 : undefined,
  };
  const chips = <T extends string | number | boolean>(label: string, items: [T, string][], value: T, set: (v: T) => void, disabled = false) => (
    <View style={[styles.condRow, disabled && { opacity: 0.35 }]}>
      <Text style={styles.condLabel}>{label}</Text>
      <View style={styles.row}>
        {items.map(([v, text]) => <Pressable key={String(v)} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: value === v }} onPress={() => set(v)}
          style={[styles.condChip, value === v && styles.filterActive]}><Text style={[styles.condText, value === v && styles.filterTextActive]}>{text}</Text></Pressable>)}
      </View>
    </View>
  );
  return <>
    <Text style={styles.condHeading}>Conditionals</Text>
    {chips("Reviews", [[0, "None"], [1, "1"], [12, "12"], [240, "240"]], reviews, setReviews)}
    {chips("Stars", [[1, "1"], [2, "2"], [2.5, "2.5"], [3, "3"], [3.5, "3.5"], [4, "4"], [4.5, "4.5"], [5, "5"]], stars, setStars, reviews === 0)}
    {chips("Category", [["food", "Food"], ["bars", "Bars"], ["golf", "Golf"], ["coffee", "Coffee"], ["todo", "To do"]], category, setCategory)}
    {chips("My heart", [[false, "Off"], [true, "On"]], saved, setSaved)}
    {chips("Others in the group who liked it", [[0, "None"], [1, "1"], [2, "2"], [3, "3"], [6, "6"]], others, setOthers)}
    {chips("Added by other trips", [[0, "None"], [1, "1 trip"], [7, "7 trips"]], tripAdds, setTripAdds)}
    {chips("Add to itinerary", [[true, "Shown"], [false, "Hidden"]], canAdd, setCanAdd)}
    {chips("Itinerary button", [[false, "Add"], [true, "Added"]], added, setAdded, !canAdd)}
    {chips("Name + address", [[false, "Short"], [true, "Long"]], long, setLong)}
    <View style={[styles.darkBackground, { paddingHorizontal: 0, paddingVertical: 0, marginHorizontal: -gutter, borderRadius: 0 }]}>
      <VenuePlaceCard place={place} origin={{ latitude: 33.49, longitude: -111.92 }} saved={saved} added={added} likers={likers}
        onSave={() => setSaved(!saved)} onAdd={canAdd ? () => setAdded(!added) : undefined} />
    </View>
  </>;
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
  loadingInline: { height: 420, borderRadius: radius.sheet, overflow: "hidden" },
  previewClose: { position: "absolute", top: 55, right: 16, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  previewCloseText: { color: colors.cream, fontSize: 32 },
  darkBackground: { backgroundColor: colors.darkBackground, borderRadius: radius.card, padding: gutter, minHeight: 80, justifyContent: "center" },
  gutter: { paddingHorizontal: gutter },
  filters: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: gutter, paddingBottom: 16, gap: 8 },
  filter: { flexGrow: 1, minHeight: 40, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  filterActive: { backgroundColor: colors.page, borderColor: colors.page },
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
  searchPage: { backgroundColor: colors.page, borderRadius: radius.card, padding: gutter },
  condHeading: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, opacity: 0.7, textTransform: "uppercase", letterSpacing: 0.6 },
  condRow: { gap: 6 },
  condLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  condChip: { minHeight: 34, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  condText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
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
  { label: "Competition round, tee times set", competitive: true, round: { key: "0-0", day: 0, slot: 0, number: 1, date: "2027-04-22", course: "Pinehurst No. 2", picked: true, teeTimes: ["08:10", "08:20"], format: "Fourball", formatLine: "Fourball · Stroke Play",
    groups: [{ time: "08:10", players: ["Cade Barone", "Cam Latto", "Jake Parker", "Mike Chen"] }, { time: "08:20", players: ["Collin Ross", "Pete Peabody", "Alex Rivera", "Luke Sherrell"] }] } },
  { label: "Competition round, team format not set (default)", competitive: true, round: { key: "1-0", day: 1, slot: 0, number: 2, date: "2027-04-23", course: "Pine Needles", picked: true, teeTimes: [], format: undefined, formatLine: "Singles", groups: [] } },
  { label: "Round taken out of the competition", competitive: true, round: { key: "1-1", day: 1, slot: 1, number: 3, date: "2027-04-23", course: "Mid Pines", picked: true, teeTimes: [], format: undefined, formatLine: "Not in the competition", groups: [] } },
  { label: "No competition, course not picked", competitive: false, round: { key: "2-0", day: 2, slot: 0, number: 4, date: "2027-04-24", course: "Course TBD", picked: false, teeTimes: [], format: undefined, formatLine: null, groups: [] } },
];

/** THE round box (owner 2026-12-16): Golf Schedule, Team and Individual settings all use it. */
const ROUND_BOXES: { label: string; number: number; date: string; course: string; info: { tee: string | null; ratingSlope: string | null; comp: string | null } }[] = [
  { label: "Team & Indi, everything set", number: 1, date: "2027-04-22", course: "Pinehurst No. 2", info: { tee: "Blue", ratingSlope: "74.1 / 135", comp: "Team & Indi" } },
  { label: "Team only", number: 2, date: "2027-04-23", course: "Pine Needles", info: { tee: "White", ratingSlope: "71.2 / 128", comp: "Team" } },
  { label: "Round set to None", number: 3, date: "2027-04-23", course: "Mid Pines", info: { tee: "Gold", ratingSlope: "70.4 / 124", comp: "Not in comp" } },
  { label: "Older round: no rating / slope saved; no comp", number: 4, date: "2027-04-24", course: "Tobacco Road", info: { tee: "Black", ratingSlope: null, comp: null } },
  { label: "Course not picked", number: 5, date: "2027-04-25", course: "Course TBD", info: { tee: null, ratingSlope: null, comp: "Indi" } },
];

function GolfScheduleBoxSample() {
  const [open, setOpen] = useState<ScheduleRound | null>(null);
  return <View style={{ backgroundColor: colors.page, borderRadius: radius.card, padding: gutter, gap: 12 }}>
    {ROUND_BOXES.map((sample) => <View key={sample.label} style={{ gap: 6 }}>
      <Text style={[styles.bodyOnDark, { fontSize: 12, opacity: 0.6 }]}>{sample.label}</Text>
      <RoundBox number={sample.number} date={sample.date} course={sample.course} info={sample.info} />
    </View>)}
    <Text style={[styles.bodyOnDark, { fontSize: 12, opacity: 0.6, marginTop: 8 }]}>Older big box (Match Selection keeps its own):</Text>
    {SCHEDULE_ROUNDS.map((sample) => <View key={sample.label} style={{ gap: 6 }}>
      <Text style={[styles.bodyOnDark, { fontSize: 12, opacity: 0.6 }]}>{sample.label}</Text>
      <ScheduleRoundBox round={sample.round} competitive={sample.competitive} onTeeSheet={() => setOpen(sample.round)} />
    </View>)}
    {open && <TeeSheet round={open} onClose={() => setOpen(null)} />}
  </View>;
}
