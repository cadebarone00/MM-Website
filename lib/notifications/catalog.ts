/**
 * The master list of every notification The Maroon sends: one entry per type. The kinds list (`NOTIFICATION_KINDS`) and
 * the Settings → Notifications switches (`lib/profile/preferences.ts`) are both built from this file, so they can't drift
 * apart. Spec: project_specs.md → "Notifications cleanup — one catalog, every type on every screen" (2026-11-19).
 *
 * Wording: types written here have three versions (V1–V3); the app picks one. Golf highlights, travel alerts and organizer
 * messages keep their wording in the Highlights sheet (lib/highlights), so they point at its categories instead.
 * `approved: false` = preview wording only. All 3 versions of every type written here were approved 2026-11-21;
 * each send picks one at random with `pickWording` (never the same version twice in a row for one person). A type the
 * owner gave one chosen wording (the Balata Live follow pushes, 2026-12-22) keeps just that one, and every send uses it.
 */

/** Settings → Notifications switches, in the order Settings shows them. Ids are saved in profile_preferences. */
export const NOTIFICATION_SWITCHES = [
  { id: "friendRequests", label: "Friend requests", email: true },
  { id: "tripInvites", label: "Invites & requests", email: true },
  { id: "scoresPosted", label: "Round updates", email: false },
  { id: "bigMoments", label: "Big moments", email: false },
  { id: "travel", label: "Travel reminders", email: false },
  { id: "draftStarting", label: "Draft starting", email: false },
  { id: "yourPick", label: "Your turn to pick", email: false },
  { id: "chat", label: "Chat messages", email: false },
  { id: "friendRounds", label: "Friends' rounds", email: false },
  { id: "liveEngagement", label: "Reactions & comments", email: false },
  { id: "predict", label: "Predict", email: false },
] as const;
export type NotificationSwitch = (typeof NOTIFICATION_SWITCHES)[number]["id"];

/** Where a type shows: the phone notification (push), the bell's list, the banner at the top while the app is open. */
export type NotificationSurface = "phone" | "bell" | "banner";
/** Icon names (drawn with lucide-react by the screens). */
export const NOTIFICATION_ICONS = ["flame", "calendarClock", "clipboardCheck", "alertTriangle", "trophy", "userPlus", "check", "x", "mail", "link", "plane", "megaphone", "users", "listOrdered", "timer", "messageCircle", "flag"] as const;
export type NotificationIcon = (typeof NOTIFICATION_ICONS)[number];

export type Wording = { title: string; body: string };

export type CatalogEntry = {
  kind: string;
  name: string;
  /** Settings switch that turns it off. Null = always on (can't be turned off). */
  switch: NotificationSwitch | null;
  icon: NotificationIcon;
  /** Who gets it. */
  audience: string;
  /** What makes it send. */
  trigger: string;
  /** In-app path opened on tap; `{Trip ID}` is filled in. */
  link: string;
  surfaces: readonly NotificationSurface[];
  /** V1, V2, V3 with `{Blank}` slots. Null = wording lives in the Highlights sheet (`sheetCategories`). */
  wording: readonly Wording[] | null;
  /** Highlights sheet categories (rule metadata "Notification Category") whose rules send this type. */
  sheetCategories?: readonly string[];
  /** Owner-approved wording. Sheet types follow each rule's own status in the sheet. */
  approved: boolean;
  /** Extra note shown on the All types page. */
  note?: string;
  /** Not about a trip (e.g. a friend request): shown with no trip name, just "Balata". */
  personal?: boolean;
};

const ALL: readonly NotificationSurface[] = ["phone", "bell", "banner"];
const TRIP = "/golf-trips/{Trip ID}";

export const GOLF_SHEET_CATEGORIES = ["Individual performance", "Match play drama", "Team competition", "Individual leaderboard", "Trip and tournament milestones", "Fun and social highlights"] as const;
export const TRAVEL_SHEET_CATEGORIES = ["Flights", "Transportation", "Golf schedule", "Lodging", "Group activities", "Trip changes", "Trip milestones"] as const;

export const NOTIFICATION_CATALOG = [
  // ---------- Round updates ----------
  { kind: "teeTime", name: "Tee time soon", switch: "scoresPosted", icon: "calendarClock", audience: "Players with a tee time", trigger: "30 minutes before my tee time", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Tee time in 30 minutes", body: "Round {Round}, {Course}, {Time}" },
    { title: "Almost go time ⛳", body: "You tee off at {Time} at {Course}." },
    { title: "Head to the first tee", body: "Round {Round} starts at {Time}. Good luck!" },
  ] },
  { kind: "startRound", name: "Start your round", switch: "scoresPosted", icon: "timer", audience: "Players in a tee time that hasn't started", trigger: "5 minutes before my group's tee time (spec \"Start round\")", link: `${TRIP}/start`, surfaces: ["phone"], approved: true, wording: [
    { title: "Tee time in 5 minutes", body: "Start your round. Round {Round}, {Course}, {Time}" },
    { title: "Time to start your round", body: "Tap to start Round {Round} at {Course}. You tee off at {Time}." },
    { title: "On the tee at {Time}", body: "Press Start on your phone when you tee off." },
  ] },
  // Round Moments Step 4 (project_specs.md "Round Moments", owner 2026-12-16/17). Wording approved by the owner 2026-12-17.
  { kind: "nightBefore", name: "Night before a round", switch: "scoresPosted", icon: "calendarClock", audience: "Everyone playing tomorrow", trigger: "A random minute between 6 and 7 PM (trip time) the night before; once", link: `${TRIP}#golf`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Charge those phones tonight 🔋", body: "Round {Round} tees off {Time} at {Course}. We go live tomorrow." },
    { title: "Big day tomorrow ⛳", body: "Round {Round} at {Course}, first tee {Time}. Plug your phone in tonight." },
    { title: "Phones on the charger 🔌", body: "Tomorrow: Round {Round} at {Course}, {Time}." },
  ] },
  { kind: "roundLive", name: "Round is live", switch: "scoresPosted", icon: "flame", audience: "Everyone playing the round (not the organizer who turned it on)", trigger: "The organizer turns the round on", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Round {Round} is live", body: "Press Start when you're on the tee at {Course}." },
    { title: "We're live at {Course}", body: "Round {Round} is on. Start your round when you tee off." },
    { title: "Round {Round} has started", body: "The organizer turned it on. Press Start when you're ready." },
  ] },
  // Owner 2026-12-24 (no doubles): replaces the "Final round begins" Big Moment; the last round of a 2+ round trip.
  { kind: "finalRoundLive", name: "Final round is live", switch: "scoresPosted", icon: "trophy", audience: "Everyone playing the round (not the organizer who turned it on)", trigger: "The organizer turns on the trip's last round (trips with 2+ rounds)", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Final round is live", body: "Today a winner is crowned at {Course}. Press Start when you tee off." },
    { title: "Round {Round} is the last one", body: "We're live at {Course}. Someone lifts the trophy today." },
    { title: "It all comes down to today", body: "The final round is on at {Course}. Press Start when you're ready." },
  ] },
  { kind: "groupDone", name: "Your group is done", switch: "scoresPosted", icon: "clipboardCheck", audience: "Everyone in the group", trigger: "The last card in my group is submitted", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Your group is done", body: "Round {Round} at {Course} is in. See how you finished." },
    { title: "Cards are in ✅", body: "Everyone in your group submitted Round {Round}." },
    { title: "That's your group finished", body: "Round {Round} is in the books. Check the results." },
  ] },
  { kind: "groupWaiting", name: "Your group is waiting", switch: "scoresPosted", icon: "timer", audience: "The last player in a group who hasn't submitted", trigger: "15 and 30 minutes after everyone else in my group submitted", link: `${TRIP}#golf`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Your group is waiting on you", body: "Submit your Round {Round} card so it counts." },
    { title: "Last card out", body: "Everyone else in your group submitted Round {Round}. Turn yours in." },
    { title: "Don't forget your card", body: "Round {Round} isn't final until you submit." },
  ] },
  // Round Moments Step 5a: wording approved by the owner 2026-12-17.
  { kind: "roundDelay", name: "Play suspended", switch: "scoresPosted", icon: "alertTriangle", audience: "Everyone playing the round", trigger: "The organizer starts a rain / frost / other delay", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Round {Round}: {Delay}", body: "Play is suspended. We'll let you know when it resumes." },
    { title: "Play suspended ⛈️", body: "Round {Round} is on hold ({Delay}). Hang tight." },
    { title: "{Delay} at {Course}", body: "Round {Round} is paused. Watch for the all clear." },
  ] },
  // GPS scoring markers: wording approved by the owner 2026-12-18.
  { kind: "markerSet", name: "Tee or pin set", switch: "scoresPosted", icon: "flame", audience: "The trip's other pin setters", trigger: "A pin setter saves a shared tee box or pin for a hole", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "{Name} set Hole {Hole} {What}", body: "{Trip}" },
    { title: "{Name} set Hole {Hole} {What}", body: "{Trip}" },
    { title: "{Name} set Hole {Hole} {What}", body: "{Trip}" },
  ] },
  { kind: "roundResume", name: "Play resumed", switch: "scoresPosted", icon: "flame", audience: "Everyone playing the round", trigger: "The organizer resumes play after a delay", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Play has resumed", body: "Round {Round} is back on at {Course}." },
    { title: "We're back on ⛳", body: "The delay is over. Round {Round} is live again." },
    { title: "All clear", body: "Round {Round} has resumed. Back to it." },
  ] },
  { kind: "roundQuiet", name: "Round gone quiet", switch: "scoresPosted", icon: "timer", audience: "The organizer and co-organizers", trigger: "A turned-on round with no delay and no new score from anyone for 30 minutes (again after each 30 quiet minutes)", link: `${TRIP}#golf`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Round {Round} has gone quiet", body: "No new scores in 30 minutes. Is play delayed?" },
    { title: "Quiet out there", body: "Nobody has entered a Round {Round} score in 30 minutes. Start a delay?" },
    { title: "Is Round {Round} on hold?", body: "No scores for 30 minutes. Add a delay if play stopped." },
  ] },
  { kind: "markerMoved", name: "Pin moved", switch: "scoresPosted", icon: "flag", audience: "Players on the round who already plotted that hole", trigger: "A pin setter or organizer moves a shared tee box or pin (owner 2026-12-18)", link: `${TRIP}#golf`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Oops, Hole {Hole} {What} was not right.", body: "Tap to fix your shots." },
    { title: "Oops, Hole {Hole} {What} was not right.", body: "Tap to fix your shots." },
    { title: "Oops, Hole {Hole} {What} was not right.", body: "Tap to fix your shots." },
  ] },
  { kind: "pinSettersMissing", name: "No pin setters picked", switch: "scoresPosted", icon: "flag", audience: "The organizer, co-organizers and team captains", trigger: "An hour before the first tee time of a round with GPS Scoring, when nobody is a pin setter (owner 2026-12-30)", link: `${TRIP}#pin-setters`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "No pin setters picked", body: "First tee time is {Time}. Tap to pick them." },
    { title: "No pin setters picked", body: "First tee time is {Time}. Tap to pick them." },
    { title: "No pin setters picked", body: "First tee time is {Time}. Tap to pick them." },
  ] },
  { kind: "pinSetterPicked", name: "You're a pin setter", switch: "scoresPosted", icon: "flag", audience: "Each player picked", trigger: "An organizer or captain picks them as a pin setter (owner 2026-12-30)", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "You're a pin setter", body: "Set the tee and pin on each hole for {Trip}." },
    { title: "You're a pin setter", body: "Set the tee and pin on each hole for {Trip}." },
    { title: "You're a pin setter", body: "Set the tee and pin on each hole for {Trip}." },
  ] },
  { kind: "setupCheck", name: "Round not set up", switch: "scoresPosted", icon: "alertTriangle", audience: "The organizer and co-organizers", trigger: "The night before a round (6–8 PM) and about an hour before its first tee time, if the course, tee times, groups or teams are still missing (owner 2026-12-21); on a net round also when a player has no handicap or the course has no hole handicaps (owner 2026-12-30)", link: `${TRIP}/settings`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Round {Round} isn't set up yet", body: "{Missing}. Tap to finish it in Trip Settings." },
    { title: "Before Round {Round}: {Count} to fix", body: "{Missing}." },
    { title: "Round {Round} needs a few things", body: "{Missing}. Fix it before the first tee time." },
  ] },
  { kind: "groupQuiet", name: "Don't forget your scores", switch: "scoresPosted", icon: "timer", audience: "A group with no new score in 30 minutes while other groups keep scoring", trigger: "My group quiet 30 minutes, others scoring", link: `${TRIP}#golf`, surfaces: ["phone"], approved: true, wording: [
    { title: "Don't forget your scores", body: "Your group hasn't entered a Round {Round} score in a while." },
    { title: "Scorecard check ✍️", body: "Catch up on your Round {Round} holes when you get a sec." },
    { title: "Keep the card going", body: "The other groups are scoring. Add your Round {Round} holes." },
  ] },
  // Round Moments Step 5b (owner D6 2026-12-16): wording approved by the owner 2026-12-17.
  { kind: "roundRestarted", name: "Round restarted", switch: "scoresPosted", icon: "alertTriangle", audience: "Everyone in the round (not the organizer who restarted it)", trigger: "The organizer restarts a round (turned on by mistake, wrong tees / course / format)", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Phew, I was getting nervous 😅", body: "Round {Round} isn't live yet. The organizer restarted it." },
    { title: "Round {Round} restarted", body: "Scores were cleared. Wait for the organizer to turn it on again." },
    { title: "Hold up ✋", body: "Round {Round} was restarted. You'll get a ping when it's live." },
  ] },
  // Round Moments A4 / A5 / E7 / E8 (owner 2026-12-16): wording approved by the owner 2026-12-17.
  { kind: "teeTimeChanged", name: "Tee time changed", switch: "scoresPosted", icon: "calendarClock", audience: "Players in the changed tee time group", trigger: "The organizer changes a tee time for today or tomorrow (sent 5 minutes after the last edit; on round day only a move of 10+ minutes)", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Round {Round} tee time changed", body: "Now {Time} (was {Old Time}) at {Course}." },
    { title: "New tee time: {Time}", body: "Round {Round} at {Course} moved from {Old Time}." },
    { title: "Heads up: tee time moved ⏰", body: "Round {Round} is now {Time}, not {Old Time}." },
  ] },
  { kind: "openSpots", name: "Open spots", switch: "tripInvites", icon: "userPlus", audience: "The organizer", trigger: "9 AM the day before the first round and each round day, while the trip has open spots", link: `${TRIP}#players`, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "{Trip} has {Count} open spot(s)", body: "Golf starts soon. Invite someone to fill it." },
    { title: "Still room on {Trip}", body: "{Count} spot(s) open. Share the trip link to fill them." },
    { title: "Open spot(s) on {Trip}", body: "{Count} still to fill before the first tee." },
  ] },
  { kind: "inviteNotJoined", name: "Invite waiting", switch: "tripInvites", icon: "mail", audience: "People invited to the trip (with a Balata account) who haven't joined", trigger: "9 AM the day before the first round and each round day", link: "/invites", surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "{Trip} starts soon", body: "You're invited but haven't joined yet. Tap to join." },
    { title: "Your spot on {Trip} is waiting", body: "Join before the first tee so you're in the group." },
    { title: "Still coming to {Trip}?", body: "You haven't joined yet. Tap to accept the invite." },
  ] },
  // Start Trip Comp (owner 2026-12-31). Wording written with the approved spec.
  { kind: "compStarted", name: "Trip competition started", switch: "scoresPosted", icon: "flame", audience: "Everyone on the trip (not the organizer who started it)", trigger: "The organizer presses Start Trip Comp", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "The competition is on", body: "{Trip}: the teams and formats are locked. Round 1 is next." },
    { title: "{Trip} has started", body: "The competition is locked in. Good luck out there." },
    { title: "Game on at {Trip}", body: "The organizer started the competition. Teams and formats are set." },
  ] },
  // Start Day / End Day (owner 2027-01-01, lib/platform/tripFlow.ts). Wording written with the approved plan.
  { kind: "dayStarted", name: "Trip day started", switch: "scoresPosted", icon: "flame", audience: "Everyone on the trip (not the organizer who started it)", trigger: "The organizer presses Start Day", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Day {Day} is on", body: "{Trip}: the organizer started Day {Day}. Your round is next." },
    { title: "Day {Day} has started", body: "{Trip} is under way for the day. Good luck out there." },
    { title: "{Trip}: Day {Day}", body: "The day has started. Check your tee time." },
  ] },
  { kind: "dayEnded", name: "Trip day ended", switch: "scoresPosted", icon: "trophy", audience: "Everyone on the trip (not the organizer who ended it)", trigger: "The organizer presses End Day", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Day {Day} is final", body: "{Trip}: every card is in and the day is closed. See where you stand." },
    { title: "That's Day {Day}", body: "The day is final at {Trip}. Check the leaderboard." },
    { title: "{Trip}: Day {Day} is done", body: "The organizer ended the day. Results are official." },
  ] },
  { kind: "tripFinal", name: "Trip final", switch: "scoresPosted", icon: "trophy", audience: "Everyone on the trip", trigger: "The trip's last round is final", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "The trip is final 🏆", body: "{Trip} is over. See the final results." },
    { title: "That's a wrap on {Trip}", body: "Every round is final. Check who won." },
    { title: "Final results are in", body: "{Trip} is complete. See the final standings." },
  ] },
  { kind: "opponentSubmitted", name: "Opponent submitted", switch: "scoresPosted", icon: "clipboardCheck", audience: "Players in the same match or group", trigger: "Someone in my match submits their card before me", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "{Player} submitted Round {Round}", body: "Check their card against yours before you submit." },
    { title: "{Player}'s card is in", body: "Compare scores, then submit yours." },
    { title: "Your turn to submit", body: "{Player} already turned in Round {Round}." },
  ] },
  { kind: "cardMismatch", name: "Card mismatch", switch: "scoresPosted", icon: "alertTriangle", audience: "Both players whose cards disagree", trigger: "Submitted cards in a match have different scores on a hole", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Scores don't match on hole {Hole}", body: "You and {Player} have different scores. Take a look." },
    { title: "Quick check on hole {Hole}", body: "Your card and {Player}'s don't agree yet." },
    { title: "Card mismatch", body: "Hole {Hole} needs a second look before Round {Round} is final." },
  ] },
  // Finish Round (owner 2026-12-31): the organizer makes a round official. Wording written with the approved spec.
  { kind: "finishRound", name: "Finish the round", switch: "scoresPosted", icon: "clipboardCheck", audience: "The organizer and co-organizers", trigger: "The last card of a round is submitted", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "All cards are in for Round {Round}", body: "Finish the round to make it official and pay out Predict." },
    { title: "Round {Round} is ready to finish", body: "Every card is submitted. Open the trip to finish the round." },
    { title: "Time to finish Round {Round}", body: "All scores are in at {Course}. Finish the round to lock the results." },
  ] },
  // Submit for them (owner 2027-01-02): the organizer turned in a player's card because they never pressed Submit.
  { kind: "cardSubmittedForYou", name: "Card submitted for you", switch: "scoresPosted", icon: "clipboardCheck", audience: "The player whose card it is", trigger: "The organizer or a co-organizer submits a player's card for them", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Your Round {Round} card is in", body: "{Player} submitted it for you. Open the trip to see it." },
    { title: "Round {Round} submitted for you", body: "{Player} turned in your card at {Course}." },
    { title: "Your card was submitted", body: "{Player} submitted your Round {Round} card." },
  ] },
  { kind: "finishRoundReminder", name: "Round still not finished", switch: "scoresPosted", icon: "timer", audience: "The organizer and co-organizers", trigger: "30 minutes after the last card of a round was submitted, if the round is still not finished; once", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Round {Round} is still open", body: "All cards are in. Finish the round so the results and Predict are official." },
    { title: "Don't forget Round {Round}", body: "Everyone has submitted. Finish the round to pay out Predict." },
    { title: "Round {Round} is waiting on you", body: "The cards are in. Open the trip and finish the round." },
  ] },
  // Start Day / End Day reminders (owner 2027-01-01, lib/notifications/dayReminders.ts). Wording written with the approved plan.
  { kind: "startDayReminder", name: "Day not started yet", switch: "scoresPosted", icon: "timer", audience: "The organizer and co-organizers", trigger: "On a golf day that has not been started, from an hour before its first tee time (7 AM with no tee time); once", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Start Day {Day}", body: "{Trip}: golf is coming up. Start the day in Trip Control so its rounds can be turned on." },
    { title: "Day {Day} hasn't started", body: "Open Trip Control and start the day. If yesterday is still open, end it first." },
    { title: "Time to start Day {Day}", body: "{Trip} tees off soon. Start the day, then turn on the round." },
  ] },
  { kind: "endDayReminder", name: "Day still open", switch: "scoresPosted", icon: "timer", audience: "The organizer and co-organizers", trigger: "Every round of a started day is ended and the day is still open at 8 PM, or the next morning; once", link: TRIP, surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "End Day {Day}?", body: "Every round is ended at {Trip}. End the day so its results and Predict are official." },
    { title: "Day {Day} is still open", body: "All of the day's rounds are ended. End the day in Trip Control." },
    { title: "Don't forget Day {Day}", body: "{Trip}: end the day so tomorrow can start." },
  ] },
  { kind: "roundFinal", name: "Round final", switch: "scoresPosted", icon: "trophy", audience: "Everyone on the trip", trigger: "The organizer finishes the round (owner 2026-12-31; before that, the last card going in)", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Round {Round} is final", body: "See where you finished on the leaderboard." },
    { title: "That's a wrap on Round {Round} 🏁", body: "Results are in for {Course}." },
    { title: "Final scores are in", body: "Round {Round} at {Course} is locked. Check the standings." },
  ] },
  // Balata Live followers (project_specs.md "Balata Live — Follow", owner 2026-12-16; wording set 1 chosen and approved by the
  // owner 2026-12-22, so each type has that one wording and every send uses it). Followers aren't on the trip, so the tap
  // opens Balata Live (lib/notifications/followPushes.ts).
  { kind: "followRoundStarted", name: "Followed: round started", switch: "scoresPosted", icon: "flame", audience: "Followers of the trip on Balata Live (not its members)", trigger: "The first group of a round starts", link: "/live", surfaces: ["phone"], approved: true, wording: [
    { title: "{Trip} is underway", body: "Round {Round} just started at {Course}. Follow along live." },
  ] },
  { kind: "followRoundFinal", name: "Followed: round final", switch: "scoresPosted", icon: "trophy", audience: "Followers of the trip on Balata Live (not its members)", trigger: "Every card in the round is submitted", link: "/live", surfaces: ["phone"], approved: true, wording: [
    { title: "{Trip}: Round {Round} is final", body: "See the results from {Course}." },
  ] },
  { kind: "followTripFinal", name: "Followed: trip final", switch: "scoresPosted", icon: "trophy", audience: "Followers of the trip on Balata Live (not its members)", trigger: "The trip's last round is final", link: "/live", surfaces: ["phone"], approved: true, wording: [
    { title: "{Trip} is final", body: "See who won on Balata Live." },
  ] },
  // More notifications (owner-approved 2026-12-06, project_specs.md "More notifications"; lib/notifications/eventPushes.ts).
  { kind: "cardReminder", name: "Submit your card", switch: "scoresPosted", icon: "clipboardCheck", audience: "A player whose card is full but not submitted", trigger: "30 minutes after every hole has a score, if the card still isn't submitted (Trip, Tourney, League scorer, Play)", link: `${TRIP}/round`, surfaces: ALL, approved: true, personal: true, wording: [
    { title: "Don't forget to submit your card", body: "{Course}. Tap to submit" },
    { title: "Your card isn't in yet", body: "Submit your score from {Course}" },
    { title: "Your {Course} card is still open", body: "Tap to submit it" },
  ] },
  { kind: "leagueTeeTime", name: "League tee time soon", switch: "scoresPosted", icon: "calendarClock", audience: "Players in a league group with a tee time", trigger: "30 minutes before my league group's tee time (Central time)", link: "/leagues/{League ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "Tee time in 30 minutes", body: "{League}, {Course}, {Time}" },
    { title: "Almost go time ⛳", body: "You tee off at {Time} at {Course}." },
    { title: "Head to the first tee", body: "{League} starts at {Time}. Good luck!" },
  ] },
  { kind: "matchSet", name: "Your match is set", switch: "scoresPosted", icon: "listOrdered", audience: "Every player placed in the confirmed round", trigger: "The organizer confirms Match Selection for one round (made by hand or by the selection)", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Your match is set", body: "Round {Round}: {Matchup}" },
    { title: "Round {Round} matchups are in", body: "{Matchup}" },
    { title: "You've got your Round {Round} match", body: "{Matchup}" },
  ] },
  { kind: "matchesSet", name: "Your matches are set", switch: "scoresPosted", icon: "listOrdered", audience: "Every player placed in the confirmed rounds", trigger: "The organizer confirms a Match Selection that covers several rounds", link: `${TRIP}#golf`, surfaces: ALL, approved: true, wording: [
    { title: "Your matches are set", body: "Rounds {Rounds}. Tap to see who you're playing" },
    { title: "Matchups are in for {Trip}", body: "Rounds {Rounds}. See who you're playing" },
    { title: "Your Rounds {Rounds} matches are set", body: "{Trip}" },
  ] },
  { kind: "teamsSet", name: "Teams are set", switch: "scoresPosted", icon: "users", audience: "Every player on a saved team", trigger: "The organizer saves the teams (Save Teams, or confirms the Team Draft)", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're on {Team}", body: "{Trip} teams are set" },
    { title: "Teams are set for {Trip}", body: "You're on {Team}" },
    { title: "Welcome to {Team}", body: "Check out your teammates" },
  ] },
  // Lock Teams (owner 2026-12-13, project_specs.md "Trip member + team notifications cleanup"): unlock → move people → lock
  // again tells the whole trip who moved (nothing when the teams didn't change).
  { kind: "teamTrade", name: "Team trade", switch: "scoresPosted", icon: "users", audience: "Everyone on the trip except the organizer who locked the teams", trigger: "The organizer re-locks the teams with exactly two players swapped", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "Trade! {Player} and {Player 2}", body: "They switch teams: {Player} → {Team}, {Player 2} → {Team 2}" },
    { title: "There was a trade in {Trip}", body: "{Player} and {Player 2} switch teams" },
    { title: "{Player} ⇄ {Player 2}", body: "{Trip}. They switched teams" },
  ] },
  { kind: "teamMove", name: "Player moved teams", switch: "scoresPosted", icon: "users", audience: "Everyone on the trip except the organizer who locked the teams", trigger: "The organizer re-locks the teams with one player on a new team", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} moved to {Team}", body: "{Trip}" },
    { title: "Team change in {Trip}", body: "{Player} is now on {Team}" },
    { title: "{Player} joins {Team}", body: "{Trip} teams updated" },
  ] },
  { kind: "teamsChanged", name: "Teams changed", switch: "scoresPosted", icon: "users", audience: "Everyone on the trip except the organizer who locked the teams", trigger: "The organizer re-locks the teams with several players moved", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "Teams changed in {Trip}", body: "{Moves}" },
    { title: "New teams for {Trip}", body: "{Moves}" },
    { title: "{Trip} teams updated", body: "{Moves}" },
  ] },
  { kind: "teamRole", name: "Captain or co-captain", switch: "scoresPosted", icon: "users", audience: "The player given the role", trigger: "I'm made a saved team's captain or co-captain", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're the {Role} of {Team}", body: "{Trip}" },
    { title: "You're now {Team}'s {Role}", body: "{Trip}" },
    { title: "{Team} named you {Role}", body: "{Trip}" },
  ] },
  // Trip roles (owner 2026-12-17): wording approved by the owner 2026-12-17.
  { kind: "teamRoleRemoved", name: "Captain or co-captain removed", switch: "scoresPosted", icon: "users", audience: "The player who lost the role", trigger: "I'm no longer a saved team's captain or co-captain (removed or replaced)", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're no longer {Team}'s {Role}", body: "{Trip}" },
    { title: "{Team} has a new {Role}", body: "You're still on the team. {Trip}" },
    { title: "Role change on {Team}", body: "You're no longer the {Role}. {Trip}" },
  ] },
  { kind: "coOrganizer", name: "Co-organizer", switch: "scoresPosted", icon: "userPlus", audience: "The player made co-organizer", trigger: "The organizer makes me the trip's co-organizer", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're a co-organizer of {Trip}", body: "You can run the Golf Schedule and live rounds now." },
    { title: "{Trip}: you're co-organizer", body: "Turn rounds on, set delays and help run the trip." },
    { title: "New role on {Trip}", body: "The organizer made you co-organizer." },
  ] },
  { kind: "coOrganizerRemoved", name: "Co-organizer removed", switch: "scoresPosted", icon: "users", audience: "The player who was co-organizer", trigger: "The organizer removes me as co-organizer", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're no longer co-organizer of {Trip}", body: "You're still on the trip." },
    { title: "{Trip}: co-organizer role removed", body: "The organizer runs the trip from here. You're still playing." },
    { title: "Role change on {Trip}", body: "You're no longer the co-organizer." },
  ] },
  // Penalty Area hand-off (owner 2026-12-24, supabase/trip_handoff.sql): takes over right away once accepted.
  { kind: "tripHandoffAsked", name: "Asked to run the trip", switch: "tripInvites", icon: "users", audience: "The player the organizer hands the trip to", trigger: "The organizer hands me the trip in the Penalty Area", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "Run {Trip}?", body: "{Player} wants you to be the organizer. Open the trip to answer." },
    { title: "Take over {Trip}?", body: "{Player} asked you to be the organizer." },
    { title: "You've been asked to run {Trip}", body: "{Player} is handing it to you." },
  ] },
  { kind: "tripHandoffAccepted", name: "Trip handed off", switch: "tripInvites", icon: "users", audience: "The organizer who handed it off", trigger: "The player I asked takes over my trip", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} took over", body: "{Trip} is theirs to run now." },
    { title: "{Trip} has a new organizer", body: "{Player} accepted your hand-off." },
    { title: "Hand-off done", body: "{Player} is running {Trip} now." },
  ] },
  { kind: "tripHandoffDeclined", name: "Hand-off declined", switch: "tripInvites", icon: "users", audience: "The organizer who asked", trigger: "The player I asked won't take over my trip", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} said no", body: "Ask someone else to run {Trip} in the Penalty Area." },
    { title: "Hand-off declined", body: "{Player} won't take over {Trip}." },
    { title: "{Trip} is still yours", body: "{Player} declined the hand-off." },
  ] },
  { kind: "organizerOffer", name: "Asked to be organizer", switch: "tripInvites", icon: "users", audience: "The member the organizer asks", trigger: "The organizer asks me to take over the trip", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "Take over {Trip}?", body: "{Player} asked you to be the organizer. Accept in Settings." },
    { title: "{Player} wants you as organizer", body: "{Trip}: accept in Settings." },
    { title: "You've been asked to run {Trip}", body: "{Player} asked you to take over. Accept in Settings." },
  ] },
  { kind: "tourneyResults", name: "Tourney results", switch: "scoresPosted", icon: "trophy", audience: "Every player with a score", trigger: "The organizer ends the tourney", link: "/tourneys/{Tourney ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "Final: you finished {Place}", body: "{Tourney}, {Score} ({ToPar})" },
    { title: "{Tourney} results are in", body: "You finished {Place}, {Score} ({ToPar})" },
    { title: "That's a wrap on {Tourney}", body: "You finished {Place}. See the leaderboard" },
  ] },
  { kind: "leagueResults", name: "League results", switch: "scoresPosted", icon: "trophy", audience: "Every player with a score", trigger: "The organizer ends the league round", link: "/leagues/{League ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "Final: you finished {Place}", body: "{League}, {Score} ({ToPar})" },
    { title: "{League} results are in", body: "You finished {Place}, {Score} ({ToPar})" },
    { title: "That's a wrap on {League}", body: "You finished {Place}. See the leaderboard" },
  ] },
  // ---------- Big moments (Highlights sheet) ----------
  { kind: "highlight", name: "Big moment", switch: "bigMoments", icon: "flame", audience: "Everyone on the trip (per rule)", trigger: "A Highlights rule fires during live scoring (birdie streaks, match swings, team leads …)", link: `${TRIP}#momentum`, surfaces: ALL, approved: false, wording: null, sheetCategories: GOLF_SHEET_CATEGORIES },
  // ---------- Travel (Highlights sheet, travel tab) ----------
  { kind: "travel", name: "Travel reminder", switch: "travel", icon: "plane", audience: "Travelers the item belongs to (per rule)", trigger: "A travel rule's reminder time (e.g. 24h before a flight)", link: `${TRIP}#itinerary`, surfaces: ALL, approved: false, wording: null, sheetCategories: TRAVEL_SHEET_CATEGORIES },
  { kind: "announcement", name: "Organizer message", switch: null, icon: "megaphone", audience: "Everyone on the trip", trigger: "The organizer posts an announcement", link: TRIP, surfaces: ALL, approved: false, wording: null, sheetCategories: ["Organizer messages"], note: "Always on: players can't turn off messages from their organizer." },
  // ---------- Trip invites & requests ----------
  { kind: "invited", name: "Trip invite", switch: "tripInvites", icon: "mail", audience: "The person invited", trigger: "Someone invites me to a trip", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're invited to {Trip}", body: "{Player} invited you. Tap to accept or decline." },
    { title: "New trip invite ⛳", body: "{Player} wants you on {Trip}." },
    { title: "Join {Trip}?", body: "{Player} sent you an invite." },
  ] },
  { kind: "pastTripInvited", name: "Past trip invite", switch: "tripInvites", icon: "mail", audience: "The person invited", trigger: "Someone imported a past trip I played and sends me my spot", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Trip} ({Year})", body: "{Player} invited you to {Trip} from {Year}. Join to add it to your profile." },
    { title: "{Trip} ({Year}) is on Balata", body: "{Player} added your past trip. Join to put it on your profile." },
    { title: "Claim your spot on {Trip}", body: "{Player} invited you. Tap to join." },
  ] },
  // Appeal an imported score (owner 2026-12-14, supabase/imported_round_appeals.sql): the importer hears about it (opens
  // the chat with the Accept / Decline card); the player hears the answer.
  { kind: "roundAppealed", name: "Score appeal", switch: "tripInvites", icon: "mail", audience: "The person who imported the trip", trigger: "A player appeals one of their imported scores", link: "/messages/{Profile ID}", surfaces: ALL, approved: true, wording: [
    { title: "{Player} appealed a score", body: "{Trip} Round {Round} at {Course}: imported {Score}, should be {New Score}." },
    { title: "Score appeal from {Player}", body: "Round {Round} at {Course}: {Score} → {New Score}. Accept or decline." },
    { title: "Check a score on {Trip}", body: "{Player} says Round {Round} should be {New Score}, not {Score}." },
  ] },
  { kind: "roundAppealAnswered", name: "Score appeal answered", switch: "tripInvites", icon: "check", audience: "The player who appealed", trigger: "The importer accepts or declines my score appeal", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "Your appeal was {Answer}", body: "{Trip} Round {Round} at {Course} counts as {Score}." },
    { title: "{Player} {Answer} your appeal", body: "Round {Round} at {Course}: {Score}." },
    { title: "Score appeal {Answer}", body: "{Trip} Round {Round} counts as {Score}." },
  ] },
  // "Accepted" notifications (owner-approved wording 2026-12-06; lib/notifications/acceptPushes.ts): to whoever sent the
  // request or in-app invite. Declines and share-link joins send nothing.
  { kind: "tripInviteAccepted", name: "Trip invite accepted", switch: "tripInvites", icon: "check", audience: "The person who sent the invite", trigger: "Someone accepts my in-app trip invite", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} is in for {Trip}", body: "They accepted your invite" },
    { title: "{Player} accepted your invite", body: "{Trip}" },
    { title: "{Player} joined {Trip}", body: "Check out the trip" },
  ] },
  { kind: "tripJoined", name: "Someone joined your trip", switch: "tripInvites", icon: "userPlus", audience: "Everyone on the trip (owner 2026-12-13), not the person who joined", trigger: "Anyone joins the trip (invite, share link or code); not sent to whoever already got \"accepted\" for them", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} joined {Trip}", body: "Check out who's coming" },
    { title: "New player in {Trip}", body: "{Player} just joined" },
    { title: "{Player} is in", body: "{Trip}" },
  ] },
  { kind: "tripMemberRemoved", name: "Someone removed from your trip", switch: "tripInvites", icon: "x", audience: "Everyone on the trip except whoever removed them (and not the removed player)", trigger: "The organizer removes a player who had joined; cancelling an unanswered invite sends nothing", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "{Player} was removed", body: "{Trip}. The trip roster was updated" },
    { title: "{Trip} roster update", body: "{Player} was removed from the trip" },
    { title: "{Player} is off {Trip}", body: "The organizer removed them" },
  ] },
  { kind: "joinRequest", name: "Join request", switch: "tripInvites", icon: "userPlus", audience: "The trip organizer", trigger: "Someone asks to join the trip", link: `${TRIP}/settings`, surfaces: ALL, approved: true, wording: [
    { title: "{Player} wants to join", body: "{Trip}. Tap to accept or decline" },
    { title: "New join request", body: "{Player} asked to join {Trip}." },
    { title: "Someone wants in", body: "{Player} would like to join {Trip}. Accept or decline." },
  ] },
  { kind: "requestAccepted", name: "Request accepted", switch: "tripInvites", icon: "check", audience: "The person who asked", trigger: "The organizer accepts my join request", link: TRIP, surfaces: ALL, approved: true, wording: [
    { title: "You're in! 🎉", body: "{Player} accepted your request to join {Trip}." },
    { title: "Welcome to {Trip}", body: "Your request was accepted. Take a look around." },
    { title: "Request accepted", body: "You've joined {Trip}." },
  ] },
  { kind: "requestDeclined", name: "Request declined", switch: "tripInvites", icon: "x", audience: "The person who asked", trigger: "The organizer declines my join request", link: "/golf-trips", surfaces: ["phone", "bell"], approved: true, wording: [
    { title: "Request not accepted", body: "{Trip} isn't taking new players right now." },
    { title: "No spot this time", body: "Your request to join {Trip} wasn't accepted." },
    { title: "Join request update", body: "{Trip} declined your request." },
  ] },
  { kind: "linkRequest", name: "Add past rounds", switch: "tripInvites", icon: "link", audience: "The player whose past rounds were entered", trigger: "An organizer links past trip rounds to my account", link: "/profile", surfaces: ALL, approved: true, wording: [
    { title: "{Trip} wants to add past rounds", body: "Add {Count} past rounds to your profile? Accept or decline." },
    { title: "Past rounds found", body: "{Trip} has {Count} rounds of yours. Add them to your profile?" },
    { title: "Link your history", body: "Accept to add {Count} rounds from {Trip} to your profile." },
  ] },
  // Shared itinerary plans (project_specs.md "Itinerary: real Invite + organizer Save & Assign", approved 2026-12-06):
  // someone invites me to a plan (Accept / Decline on my itinerary), the organizer assigns me one (already on it), the
  // person who made it changes or cancels it (everyone still on it hears). All open the trip's Itinerary.
  { kind: "planInvite", name: "Plan invite", switch: "tripInvites", icon: "mail", audience: "The trip members invited", trigger: "Someone invites me to a plan on the trip itinerary (Save & Invite)", link: `${TRIP}#itinerary`, surfaces: ALL, approved: true, wording: [
    { title: "{Player} invited you", body: "{Plan}, {Trip}. Tap to accept or decline." },
    { title: "New plan invite", body: "{Player} wants you at {Plan}." },
    { title: "Join {Plan}?", body: "{Player} invited you on {Trip}. Accept or decline in your itinerary." },
  ] },
  { kind: "planAssigned", name: "Plan assigned", switch: "tripInvites", icon: "calendarClock", audience: "The trip members the organizer assigned", trigger: "The organizer puts a plan on my itinerary (Save & Assign)", link: `${TRIP}#itinerary`, surfaces: ALL, approved: true, wording: [
    { title: "Added to your itinerary", body: "{Player} added {Plan} to your {Trip} itinerary." },
    { title: "{Plan} is on your itinerary", body: "{Player} put you down for it on {Trip}." },
    { title: "New on your itinerary", body: "{Player} assigned you {Plan}." },
  ] },
  { kind: "planChanged", name: "Plan changed", switch: "tripInvites", icon: "calendarClock", audience: "Everyone still on the plan (going, invited or assigned)", trigger: "The person who made a shared plan edits it", link: `${TRIP}#itinerary`, surfaces: ALL, approved: true, wording: [
    { title: "{Plan} changed", body: "{Player} {Change}." },
    { title: "Update: {Plan}", body: "{Player} {Change}. Check your itinerary." },
    { title: "Heads-up on {Plan}", body: "{Player} {Change} on {Trip}." },
  ] },
  { kind: "planCancelled", name: "Plan cancelled", switch: "tripInvites", icon: "x", audience: "Everyone still on the plan (going, invited or assigned)", trigger: "The person who made a shared plan deletes it", link: `${TRIP}#itinerary`, surfaces: ALL, approved: true, wording: [
    { title: "{Plan} cancelled", body: "{Player} cancelled it. It's off your itinerary." },
    { title: "Plan cancelled", body: "{Player} cancelled {Plan}." },
    { title: "{Plan} is off", body: "{Player} took it off the {Trip} itinerary." },
  ] },
  // Invite friends to a Tourney or League (project_specs.md, approved 2026-12-01): opens the chat with the inviter, where
  // the invite is a card with Accept / Decline (spec "Feature: Messages").
  { kind: "tourneyInvited", name: "Tourney invite", switch: "tripInvites", icon: "mail", audience: "The friend invited", trigger: "A friend invites me to a tourney", link: "/messages/{Profile ID}", surfaces: ALL, approved: true, wording: [
    { title: "You're invited to {Tourney}", body: "{Player} invited you. Tap to accept or decline." },
    { title: "New tourney invite ⛳", body: "{Player} wants you in {Tourney}." },
    { title: "Join {Tourney}?", body: "{Player} sent you an invite." },
  ] },
  { kind: "tourneyInviteAccepted", name: "Tourney invite accepted", switch: "tripInvites", icon: "check", audience: "The person who sent the invite", trigger: "Someone accepts my in-app tourney invite", link: "/tourneys/{Tourney ID}", surfaces: ALL, approved: true, wording: [
    { title: "{Player} is in for {Tourney}", body: "They accepted your invite" },
    { title: "{Player} accepted your invite", body: "{Tourney}" },
    { title: "{Player} joined {Tourney}", body: "Check out the tourney" },
  ] },
  { kind: "tourneyJoined", name: "Someone joined your tourney", switch: "tripInvites", icon: "userPlus", audience: "The tourney's organizer", trigger: "Anyone joins the tourney (invite, share link or code)", link: "/tourneys/{Tourney ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} joined {Tourney}", body: "Check out who's coming" },
    { title: "New player in {Tourney}", body: "{Player} just joined" },
    { title: "{Player} is in", body: "{Tourney}" },
  ] },
  { kind: "leagueInvited", name: "League invite", switch: "tripInvites", icon: "mail", audience: "The friend invited", trigger: "A friend invites me to a league", link: "/messages/{Profile ID}", surfaces: ALL, approved: true, wording: [
    { title: "You're invited to {League}", body: "{Player} invited you. Tap to accept or decline." },
    { title: "New league invite ⛳", body: "{Player} wants you in {League}." },
    { title: "Join {League}?", body: "{Player} sent you an invite." },
  ] },
  { kind: "leagueInviteAccepted", name: "League invite accepted", switch: "tripInvites", icon: "check", audience: "The person who sent the invite", trigger: "Someone accepts my in-app league invite", link: "/leagues/{League ID}", surfaces: ALL, approved: true, wording: [
    { title: "{Player} is in for {League}", body: "They accepted your invite" },
    { title: "{Player} accepted your invite", body: "{League}" },
    { title: "{Player} joined {League}", body: "Check out the league" },
  ] },
  { kind: "leagueJoined", name: "Someone joined your league", switch: "tripInvites", icon: "userPlus", audience: "The league's organizer", trigger: "Anyone joins the league (invite, share link or code)", link: "/leagues/{League ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} joined {League}", body: "Check out who's coming" },
    { title: "New player in {League}", body: "{Player} just joined" },
    { title: "{Player} is in", body: "{League}" },
  ] },
  // ---------- Play rounds ----------
  { kind: "playTeeReminder", name: "Play tee time reminder", switch: "scoresPosted", icon: "calendarClock", audience: "The host and joined players", trigger: "30 and 5 minutes before a scheduled Play round", link: "/invites", surfaces: ["phone"], approved: false, personal: true, wording: [
    { title: "Tee time in {Minutes} minutes", body: "Your round at {Course} is coming up." },
    { title: "Your round is almost here", body: "Tee off at {Course} in {Minutes} minutes." },
    { title: "Get ready to play", body: "{Course}. Tee time in {Minutes} minutes." },
  ] },
  { kind: "playInviteReminder", name: "Play invitation reminder", switch: "tripInvites", icon: "mail", audience: "Invited players who have not answered", trigger: "30 and 5 minutes before a scheduled Play round", link: "/invites", surfaces: ["phone"], approved: false, personal: true, wording: [
    { title: "Your round invite is waiting", body: "Tee time at {Course} is in {Minutes} minutes. Join if you're playing." },
    { title: "You've been invited to play", body: "The round at {Course} starts in {Minutes} minutes. Tap to respond." },
    { title: "Tee time is coming up", body: "You were invited to {Course} in {Minutes} minutes. Join your group." },
  ] },
  { kind: "roundInvite", name: "Round invite", switch: "tripInvites", icon: "mail", audience: "The person invited", trigger: "Someone invites me to their Play round (at the start, from Round Settings or from my profile)", link: "/invites", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} invited you to play", body: "{Course}. Tap to join" },
    { title: "Round invite ⛳", body: "{Player} wants you in their round at {Course}." },
    { title: "Join {Player}'s round?", body: "{Course}. Tap to join or decline" },
  ] },
  { kind: "roundInviteAccepted", name: "Play invite accepted", switch: "tripInvites", icon: "check", audience: "The round's host", trigger: "Someone joins my Play round from my invite", link: "/rounds/{Round ID}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} is in", body: "Joined your round at {Course}" },
    { title: "{Player} accepted your invite", body: "{Course}" },
    { title: "{Player} joined your round", body: "{Course}" },
  ] },
  // Friends' live rounds (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md, approved 2026-12-06): only to
  // the player's friends who may watch; each sent once per round (supabase/friend_live_rounds.sql). Opens the player's
  // profile with their live round slid up (owner 2026-12-07); no username → the old /live-round/<id> link.
  // Started + Finished wording: owner's V1 ("just teed off" + "Follow along" / "just carded a 76 (+4)" + "Check out their round"), 2026-12-06.
  // Eagle / hole-in-one push removed by owner 2026-12-06. {A Score} = "a 76" / "an 82" (scores starting with an "eight" sound take "an").
  { kind: "friendRoundStarted", name: "Friend started a round", switch: "friendRounds", icon: "users", audience: "The player's friends", trigger: "A friend starts a round (Play, Trip, Tourney or League)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} just teed off", body: "Follow along" },
    { title: "{Player} is on the course", body: "Follow along" },
    { title: "{Player}'s round is underway", body: "Follow along" },
  ] },
  { kind: "friendRoundFinished", name: "Friend finished a round", switch: "friendRounds", icon: "trophy", audience: "The player's friends", trigger: "A friend submits their card", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} just carded {A Score} ({ToPar})", body: "Check out their round" },
    { title: "{Player} signed for {A Score} ({ToPar})", body: "Check out their round" },
    { title: "{Player} posted {A Score} ({ToPar})", body: "Check out their round" },
  ] },
  // Round alerts (Part 2, docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md + plan
  // docs/superpowers/plans/2026-12-24-round-alerts.md): wording approved by the owner 2026-12-24 ("approve all"). Owner style:
  // 38 (+2), "scoring average" (never "usually shoots"), no he / she (the name or "their").
  { kind: "watch59Start", name: "59 Watch starts", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "On pace for 59 or better after 6+ holes (once in holes 6 to 13)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "59 WATCH: {Player}", body: "{ToPar} thru {Thru}. On pace for {Pace}." },
    { title: "{Player} is on 59 Watch", body: "{ToPar} thru {Thru}. Follow along." },
    { title: "59 Watch is on for {Player}", body: "{ToPar} thru {Thru}. Don't look away." },
  ] },
  { kind: "watch59Update", name: "59 Watch update", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "Still on pace for 59 or better, every hole from 14 on", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Still on 59 Watch", body: "{Player} is {ToPar} thru {Thru}." },
    { title: "{Player} is still on 59 Watch", body: "{ToPar} thru {Thru}. On pace for {Pace}." },
    { title: "59 Watch: {Thru} down", body: "{Player} is {ToPar}. Keep watching." },
  ] },
  { kind: "watch59Close", name: "59 Watch close call", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "Drops off 59 pace in the last 5 holes after being on it", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "So close", body: "{Player} made {Shot} on {Hole}. 59 Watch ends at {ToPar}." },
    { title: "59 Watch is over", body: "{Player} made {Shot} on {Hole}. Still {ToPar}." },
    { title: "{Player} was so close to 59", body: "It ends with {Shot} on {Hole}. {ToPar} thru {Thru}." },
  ] },
  { kind: "watchPrStart", name: "PR Watch starts", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "On pace to beat their best 18 after 6+ holes (5+ saved rounds)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "PR WATCH: {Player}", body: "{ToPar} thru {Thru}. On pace to beat their best of {Best}." },
    { title: "{Player} is on PR Watch", body: "On pace for {Pace}. Their best is {Best}." },
    { title: "PR Watch is on for {Player}", body: "{ToPar} thru {Thru}. Their best is {Best}." },
  ] },
  { kind: "watchPrUpdate", name: "PR Watch update", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "Still on pace for a new best, every hole from 14 on", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Still on PR Watch", body: "{Player} is {ToPar} thru {Thru}. Their best is {Best}." },
    { title: "{Player} is still on PR Watch", body: "On pace for {Pace}. Their best is {Best}." },
    { title: "PR Watch: {Thru} down", body: "{Player} is {ToPar}. On pace for {Pace}." },
  ] },
  { kind: "watchPrClose", name: "PR Watch close call", switch: "friendRounds", icon: "flame", audience: "Followers, friends and trip / tourney / league mates", trigger: "Drops off PR pace in the last 5 holes after being on it", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "So close", body: "{Player} made {Shot} on {Hole}. PR Watch is over." },
    { title: "PR Watch is over", body: "{Player} made {Shot} on {Hole}. Their best stays {Best}." },
    { title: "{Player} was so close to a PR", body: "It ends with {Shot} on {Hole}. {ToPar} thru {Thru}." },
  ] },
  // Birdie streaks (3+), eagles, albatrosses, holes in one and the new-PR finish use the trip Highlights wording
  // (owner 2026-12-24, lib/notifications/roundAlertWords.ts), sent under this one type.
  { kind: "followedBigPlay", name: "Followed round: big play", switch: "friendRounds", icon: "flame", audience: "People following the round (trip members get the trip Highlight instead)", trigger: "Birdie streak (3+), eagle, albatross, hole in one, or a new PR finish", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: false, personal: true, wording: null, sheetCategories: ["Individual performance"] },
  { kind: "turn", name: "The turn", switch: "friendRounds", icon: "flame", audience: "People following the round", trigger: "Finishes 9 holes", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} makes the turn", body: "{Score} through 9." },
    { title: "{Player} is through 9", body: "{Score}. Nine to go." },
    { title: "Turn: {Player} at {Score}", body: "Follow the back nine." },
  ] },
  { kind: "hot", name: "Running hot", switch: "friendRounds", icon: "flame", audience: "People following the round", trigger: "3+ shots better than their scoring average pace (once)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} is running hot", body: "{ToPar} thru {Thru}. Their scoring average is {Average}." },
    { title: "{Player} is dialed in", body: "{ToPar} thru {Thru}. Scoring average {Average}." },
    { title: "Hot start for {Player}", body: "{ToPar} thru {Thru}. Their scoring average is {Average}." },
  ] },
  { kind: "struggling", name: "Struggling", switch: "friendRounds", icon: "flame", audience: "People following the round", trigger: "3+ shots worse than their scoring average pace (once, not on 16 to 18; the golfer can switch it off)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Rough start for {Player}", body: "{ToPar} thru {Thru}. Their scoring average is {Average}." },
    { title: "{Player} is fighting it", body: "{ToPar} thru {Thru}. Send some support." },
    { title: "Tough going for {Player}", body: "{ToPar} thru {Thru}. Their scoring average is {Average}." },
  ] },
  { kind: "followedRoundFinished", name: "Followed round finished", switch: "friendRounds", icon: "trophy", audience: "People following the round", trigger: "The golfer submits their card (followers; friends who don't follow get the friend alert)", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} signs for {Score}", body: "Their scoring average is {Average}." },
    { title: "{Player} posted {Score}", body: "Their scoring average is {Average}." },
    { title: "{Player} is in with {Score}", body: "Their scoring average is {Average}." },
  ] },
  { kind: "followedRound59", name: "Followed round: 59", switch: "friendRounds", icon: "trophy", audience: "People following the round", trigger: "The golfer finishes at 59 or better", link: "/profile/{Username}/live", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "{Player} shoots {Score}", body: "59 Watch came through." },
    { title: "{Player} broke 60", body: "{Score}. Unreal round." },
    { title: "59 for {Player}", body: "{Score}. You were watching." },
  ] },
  // Live round reactions + comments (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md): the golfer's
  // bundled summary, never one push per reaction / comment. Due when it's gone quiet after activity, 45+ min apart, max 3;
  // then one final wrap-up after they finish (lib/platform/liveRoundEngagement.ts summaryDue). Opens their own round.
  { kind: "engagementSummary", name: "Reactions & comments on my round", switch: "liveEngagement", icon: "messageCircle", audience: "The golfer playing", trigger: "People reacted or commented on my live round, then it went quiet (at most 3 per round, 45+ minutes apart)", link: "/live-round/{Profile ID}/mine", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Your round is getting love 🔥", body: "{Activity}. Tap to see" },
    { title: "People are following your round", body: "{Activity} so far" },
    { title: "People are watching 👀", body: "{Activity} on your round" },
  ] },
  { kind: "engagementFinal", name: "Round wrap-up: reactions & comments", switch: "liveEngagement", icon: "messageCircle", audience: "The golfer who just finished", trigger: "After I finish, anything people added that a summary didn't cover yet", link: "/live-round/{Profile ID}/mine", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Your round got some love 🔥", body: "{Activity}. Tap to see them" },
    { title: "Round wrap-up", body: "{Activity} on your round" },
    { title: "People followed your round", body: "{Activity}. See what they said" },
  ] },
  // Part 3 (2026-12-24, docs/superpowers/plans/2026-12-24-golfer-round-digest.md): wording approved by the owner 2026-12-24.
  { kind: "engagementLater", name: "Your round, days after", switch: "liveEngagement", icon: "messageCircle", audience: "The golfer", trigger: "After the wrap-up, new likes, sends or comments came in (at most once a day, after it goes quiet)", link: "/live-round/{Profile ID}/mine", surfaces: ["phone", "banner"], approved: true, personal: true, wording: [
    { title: "Your round is still getting love 🔥", body: "{Activity} since your last update" },
    { title: "People are still on your round", body: "{Activity}. Tap to see" },
    { title: "More love for your round", body: "{Activity} since your last update" },
  ] },
  // ---------- Friends ----------
  { kind: "friendRequest", name: "Friend request", switch: "friendRequests", icon: "users", audience: "The person asked", trigger: "Someone sends me a friend request", link: "/profile/friends", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} sent you a friend request", body: "Tap to accept or decline." },
    { title: "New friend request", body: "{Player} wants to be friends on Balata." },
    { title: "{Player} wants to connect", body: "Accept to see each other's rounds." },
  ] },
  { kind: "friendRequestAccepted", name: "Friend request accepted", switch: "friendRequests", icon: "userPlus", audience: "The person who sent the request", trigger: "Someone accepts my friend request", link: "/profile/{Username}", surfaces: ALL, approved: true, personal: true, wording: [
    { title: "{Player} accepted your friend request", body: "You're now friends" },
    { title: "You and {Player} are now friends", body: "Check out their profile" },
    { title: "{Player} is now your friend", body: "Check out their profile" },
  ] },
  // ---------- Drafts ----------
  { kind: "draftStarting", name: "Draft starting", switch: "draftStarting", icon: "listOrdered", audience: "Everyone in the draft", trigger: "15 minutes before the scheduled draft", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "The draft starts in 15 minutes", body: "{Trip}. Get your picks ready." },
    { title: "Draft day 📋", body: "The {Trip} draft starts at {Time}." },
    { title: "Draft room is opening", body: "Join the {Trip} draft at {Time}." },
  ] },
  // The organizer taps Start in the Draft Room (owner 2026-12-15): everyone in the draft hears it's live now.
  { kind: "draftLive", name: "Draft has started", switch: "draftStarting", icon: "listOrdered", audience: "Everyone in the draft", trigger: "The organizer starts the draft", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "The draft has started 📋", body: "Make your picks in the {Trip} Draft Room." },
    { title: "Draft is live", body: "The {Trip} draft is underway. Open the Draft Room." },
    { title: "Draft room is open", body: "Start picking for {Trip}." },
  ] },
  { kind: "matchDraftLive", name: "Match Selection Starting", switch: "draftStarting", icon: "listOrdered", audience: "Everyone on the trip", trigger: "The organizer starts match selection", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "Match Selection Starting 🏌️", body: "{Trip}: watch the matches get picked." },
    { title: "Match Selection Starting", body: "{Trip} match selection is live." },
    { title: "Selection Room is open", body: "{Trip}: see who plays who." },
  ] },
  { kind: "matchesNotSet", name: "Matches not picked", switch: "draftStarting", icon: "listOrdered", audience: "The captains, co-captains and organizer", trigger: "6 PM the night before and 3 hours before a round whose matches aren't picked", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "Round {Round} matches aren't set ⛳️", body: "Pick them before {When}'s round at {Course}." },
    { title: "Matches still open for Round {Round}", body: "Start the match draft for {When}'s round at {Course}." },
    { title: "Pick your Round {Round} matches", body: "{Course} is {When}. The matches aren't picked yet." },
  ] },
  { kind: "yourPick", name: "Your turn to pick", switch: "yourPick", icon: "timer", audience: "The captain on the clock", trigger: "It becomes my pick in a draft", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "You're on the clock ⏱️", body: "It's your pick in the {Trip} draft." },
    { title: "Your turn to pick", body: "Make your pick in the {Trip} draft." },
    { title: "Pick time", body: "The {Trip} draft is waiting on you." },
  ] },
  // Owner 2026-12-20: a captain on the clock in Match Selection hears it anywhere but the room (the room shows a toast).
  { kind: "selectionPick", name: "On the clock in Match Selection", switch: "yourPick", icon: "timer", audience: "The captain and co-captains of the team on the clock", trigger: "My team goes on the clock in Match Selection", link: `${TRIP}#draft`, surfaces: ALL, approved: true, wording: [
    { title: "You're on the clock ⏱️", body: "{Trip} match selection" },
    { title: "Your pick", body: "{Trip} match selection" },
    { title: "On the clock", body: "{Trip} match selection" },
  ] },
  // ---------- Predict (owner 2026-12-08) ----------
  { kind: "predictWhale", name: "Whale bet on you", switch: "predict", icon: "flame", audience: "The player a big bet is about", trigger: "Someone puts 200+ coins on one bet about me (not my own bet)", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "🐋 Whale alert", body: "Someone put {Coins} coins {Pick}." },
    { title: "🐋 A whale just bet on you", body: "{Coins} coins {Pick}." },
    { title: "🐋 Big money on you", body: "A whale put {Coins} coins {Pick}." },
  ] },
  { kind: "predictChallenge", name: "Head To Head challenge", switch: "predict", icon: "users", audience: "The other player in a Head To Head", trigger: "A player bets on themselves to beat me in a Head To Head", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "⚔️ You've been challenged by {Player}", body: "{Coins} coins on {Line} against you." },
    { title: "⚔️ {Player} challenged you", body: "{Player} put {Coins} coins on {Line}." },
    { title: "⚔️ Challenge from {Player}", body: "{Coins} coins say {Line}." },
  ] },
  { kind: "predictTail", name: "Tail a bet", switch: "predict", icon: "trophy", audience: "Everyone else on the trip", trigger: "Someone bets 200+ coins on a Head To Head between two other players", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player} has bet against {Against}", body: "{Coins} coins. Tail?" },
    { title: "{Player} is fading {Against}", body: "{Coins} coins on it. Do you want to tail?" },
    { title: "{Player} bet against {Against}", body: "{Coins} coins down. Tail?" },
  ], note: "Retired 2026-12-21: replaced by Big Pick." },
  // ---------- Predict, round 2 (owner 2026-12-21, project_specs.md "Predict notifications, round 2") ----------
  { kind: "predictBigPick", name: "Big pick", switch: "predict", icon: "flame", audience: "Everyone on the trip but the bettor and the player it's about", trigger: "Someone puts 25%+ of the starting coins AND 25%+ of their own coins on one pick", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "🐋 Big pick", body: "Someone put {Coins} on {Pick}" },
    { title: "🐋 Big pick on {Trip}", body: "Someone just put {Coins} coins on {Pick}" },
    { title: "🐋 Someone went big", body: "{Coins} coins on {Pick}" },
  ] },
  { kind: "predictBoldPick", name: "Bold pick", switch: "predict", icon: "trophy", audience: "Everyone on the trip but the bettor", trigger: "Someone puts 50+ coins on a pick at 15% or less", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player} just took {Coins} → {Payout}", body: "{Pick}. Tap to see the pick." },
    { title: "{Player}: {Coins} → {Payout}", body: "{Pick}. Join {Player}?" },
    { title: "Bold pick from {Player}", body: "{Coins} coins on {Pick} pays {Payout}. Tap to see it." },
  ] },
  { kind: "predictUnderdog", name: "Underdog love", switch: "predict", icon: "flame", audience: "The player a long-shot pick is on", trigger: "Someone puts 50+ coins on me at 20% or less", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "🐶 Underdog love", body: "Someone bet {Coins} on you at {Chance}" },
    { title: "🐶 Someone believes in you", body: "{Coins} coins on you at {Chance}" },
    { title: "🐶 Backing the underdog", body: "Someone put {Coins} on you at {Chance}" },
  ] },
  { kind: "predictCopycat", name: "Copycat", switch: "predict", icon: "users", audience: "The first person on a pick", trigger: "3 others take the same side within an hour after me", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "🦜 {Count} people copied your pick", body: "{Pick}" },
    { title: "🦜 You started something", body: "{Count} people followed your pick: {Pick}" },
    { title: "🦜 Copycats", body: "{Count} people took your side: {Pick}" },
  ] },
  { kind: "predictAgainst", name: "Bets against you", switch: "predict", icon: "users", audience: "The player picks are against", trigger: "50+ coins against me; every pick in 15 minutes goes in one message; the tap opens the newest one", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
  ], note: "Title and body come from againstSummary (lib/platform/predictBetPushes.ts)." },
  // Part 2 (owner 2026-12-21): set off by a price move (lib/platform/predictMomentum.ts).
  { kind: "predictHeatingUp", name: "Heating up", switch: "predict", icon: "flame", audience: "Everyone on the trip", trigger: "A pick rises 15+ points within an hour with 3+ people betting it", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "📈 {Pick} is heating up", body: "{From} → {To} this hour" },
    { title: "📈 {Pick} is on the move", body: "Up from {From} to {To} in the last hour" },
    { title: "📈 Everyone's on {Pick}", body: "{From} → {To} this hour. Tap to see it." },
  ] },
  { kind: "predictPileOn", name: "Crowd pile-on", switch: "predict", icon: "users", audience: "Everyone on the trip but the people piling on", trigger: "5+ bets on one side from 3+ people within 20 minutes", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Count} bets on {Pick} in 20 min", body: "The crowd is piling on." },
    { title: "The crowd likes {Pick}", body: "{Count} bets in the last 20 minutes." },
    { title: "{Pick} is busy", body: "{Count} bets in 20 minutes. Join them?" },
  ] },
  { kind: "predictFading", name: "Fading fast", switch: "predict", icon: "trophy", audience: "Everyone on the trip", trigger: "A 40%+ pick falls 15+ points within an hour after a score", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "📉 {Pick} is fading", body: "{From} → {To}" },
    { title: "📉 {Pick} is slipping", body: "Down from {From} to {To} this hour" },
    { title: "📉 Trouble for {Pick}", body: "{From} → {To}. Tap to see it." },
  ] },
  { kind: "predictYourPrice", name: "Your price moved", switch: "predict", icon: "trophy", audience: "The player the odds are about", trigger: "My odds to win the trip or shoot the low round move 20+ points from the day's first price (max 2 a day)", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Your odds {What}", body: "{From} → {To}" },
    { title: "Your odds {What} moved", body: "{From} → {To} today" },
    { title: "Your odds {What} changed", body: "Now {To}, from {From} this morning" },
  ] },
  { kind: "predictSwing", name: "Swing alert", switch: "predict", icon: "trophy", audience: "The person holding the bet", trigger: "My bet's price moves 30+ points from what I bought at", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Your bet swung", body: "{Pick}: {From} → {To}" },
    { title: "Big swing on your bet", body: "{Pick} went {From} → {To}" },
    { title: "Your bet moved", body: "{Pick}: bought at {From}, now {To}" },
  ] },
  { kind: "predictCashOut", name: "Cash out window", switch: "predict", icon: "trophy", audience: "The person holding the bet", trigger: "Selling my bet now pays 1.5× what I paid and 50+ coins profit", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Up {Profit} coins on {Pick}", body: "Sell now for {Value}?" },
    { title: "Your pick is up {Profit} coins", body: "{Pick} sells for {Value} right now." },
    { title: "Cash out? +{Profit} coins", body: "{Pick} sells for {Value} now. Tap to see it." },
  ] },
  { kind: "predictUpset", name: "Upset watch", switch: "predict", icon: "flame", audience: "Everyone on the trip", trigger: "A match side that was 20% or less before the round is now the favourite (50%+)", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Upset watch 👀", body: "{Pick} was {From} before the round, now {To}" },
    { title: "👀 Upset brewing", body: "{Pick}: {From} before the round, {To} now" },
    { title: "👀 Don't look now", body: "{Pick} went from {From} to {To}" },
  ] },
  // Part 3 (owner 2026-12-21): how picks turned out (lib/platform/predictResults.ts). Singles only.
  { kind: "predictSettled", name: "Bet settled", switch: "predict", icon: "trophy", audience: "The person holding the bet", trigger: "My bet is decided; several at once come as one message (not counted in the 3-an-hour limit); the tap opens the newest one", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
  ], note: "Title and body come from settledMessage (lib/platform/predictResults.ts)." },
  { kind: "predictBadBeat", name: "Bad beat", switch: "predict", icon: "trophy", audience: "The person holding the bet", trigger: "My bet lost after being 90%+ today (instead of Bet settled; not counted in the 3-an-hour limit)", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Lost on {Pick} 😬", body: "It was {High} today." },
    { title: "😬 Bad beat: {Pick}", body: "It was {High} today. Lost." },
    { title: "😬 So close on {Pick}", body: "It was up to {High} today, then lost." },
  ] },
  { kind: "predictCalledIt", name: "Called it", switch: "predict", icon: "trophy", audience: "Everyone on the trip but the bettor", trigger: "A bet bought at 10% or less wins 300+ coins", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player} called it 🎯", body: "{Pick} at {Chance}: +{Profit}" },
    { title: "🎯 {Player} hit the long shot", body: "{Pick} at {Chance} won +{Profit}" },
    { title: "🎯 {Player} saw it coming", body: "{Pick} at {Chance}: +{Profit} coins" },
  ] },
  { kind: "predictHotHand", name: "Hot hand", switch: "predict", icon: "flame", audience: "Everyone on the trip but the bettor", trigger: "Someone wins 5 bets in a row, then 10 (pushes don't count)", link: TRIP, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player} has won {Count} in a row 🔥", body: "{Trip}" },
    { title: "🔥 {Player} is on a heater", body: "{Count} winning bets in a row on {Trip}" },
    { title: "🔥 {Count} straight for {Player}", body: "{Trip}. Tap to see the board." },
  ] },
  { kind: "predictPassed", name: "Leaderboard change", switch: "predict", icon: "trophy", audience: "The person passed", trigger: "Someone passes me on the Predict board when the odds change after a score (top 3 only, max 2 a day)", link: TRIP, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player} passed you", body: "You're #{Rank} on the Predict board." },
    { title: "{Player} just passed you", body: "You're #{Rank} on the Predict board now." },
    { title: "You've been passed", body: "{Player} moved ahead. You're #{Rank} on the Predict board." },
  ] },
  { kind: "predictPicksReturned", name: "Picks returned", switch: "predict", icon: "trophy", audience: "Every player holding a pick on the reopened rounds' matches", trigger: "The organizer or a co-organizer reopens confirmed matches (Reopen Matches): the coins paid for each open pick on them come back", link: TRIP, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "Rounds {Rounds} matches were reopened", body: "Your Predict picks on them were returned." },
    { title: "Your picks were returned", body: "Rounds {Rounds} matches were reopened on {Trip}." },
    { title: "Matches reopened on {Trip}", body: "Rounds {Rounds}. Your Predict picks on them were returned." },
  ], note: "Reopen Matches (owner 2026-12-31): the first wording is the one approved with the spec; the other two say the same thing." },
  { kind: "predictDayWinner", name: "Biggest winner of the day", switch: "predict", icon: "trophy", audience: "Everyone on the trip", trigger: "When the day's last round is settled: who won the most coins on bets decided today", link: TRIP, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "🏆 {Player} won +{Profit} today", body: "Biggest winner on {Trip}." },
    { title: "🏆 Today's biggest winner: {Player}", body: "+{Profit} coins on {Trip}." },
    { title: "🏆 {Player} took the day", body: "+{Profit} coins today on {Trip}." },
  ] },
  { kind: "predictMovesGrouped", name: "Odds moved (grouped)", switch: "predict", icon: "trophy", audience: "Anyone 2+ odds-move notifications would go to after one score", trigger: "One score sets off 2+ of Fading fast / Your price moved / Swing alert / Cash out window / Upset watch for me: one push instead", link: `${TRIP}/predict/{Bet}/{Outcome}`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
    { title: "{Title}", body: "{Body}" },
  ], note: "Title and body come from groupedMoveWords (lib/platform/predictMomentum.ts); the tap opens the biggest move." },
  // ---------- Chat ----------
  { kind: "chat", name: "Chat message", switch: "chat", icon: "messageCircle", audience: "Everyone in the chat except the sender", trigger: "A new message in a trip chat", link: `${TRIP}#chat`, surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player}, {Trip}", body: "{Message}" },
    { title: "{Player} in {Trip}", body: "{Message}" },
    { title: "{Trip}", body: "{Player}: {Message}" },
  ], note: "The message itself is the body. Chat stays in the chat, not the bell." },
  // Messages (project_specs.md "Feature: Messages", 2026-12-01): only chats I've accepted (never Message Requests).
  { kind: "directMessage", name: "Direct message", switch: "chat", icon: "messageCircle", audience: "The person messaged", trigger: "Someone I've accepted messages from sends me a message", link: "/messages/{Profile ID}", surfaces: ["phone", "banner"], approved: true, wording: [
    { title: "{Player}", body: "{Message}" },
    { title: "{Player} sent a message", body: "{Message}" },
    { title: "Message from {Player}", body: "{Message}" },
  ], note: "Never for Message Requests. The message itself is the body. Not in the bell." },
  { kind: "testimonialAsk", name: "Share a review", switch: "scoresPosted", icon: "megaphone", audience: "A golfer who just hit a milestone", trigger: "Once, after their 5th round, first trip, first tourney, first league season, or 30 days (project_specs.md \"Testimonial collector\"). Each milestone has its own words, sent by lib/testimonials; the 3 versions here are for the test menu only.", link: "/", surfaces: ["phone"], approved: false, personal: true, wording: [
    { title: "How's Balata going?", body: "Share a quick review. It takes a minute." },
    { title: "Tell us what you think", body: "Open Balata to share a review." },
    { title: "Enjoying Balata?", body: "Share a review next time you open the app." },
  ] },
] as const satisfies readonly CatalogEntry[];

export type NotificationKind = (typeof NOTIFICATION_CATALOG)[number]["kind"];
export const NOTIFICATION_KINDS = NOTIFICATION_CATALOG.map((entry) => entry.kind) as NotificationKind[];

export function catalogEntry(kind: NotificationKind): CatalogEntry {
  return NOTIFICATION_CATALOG.find((entry) => entry.kind === kind)!;
}

/** The types a Settings switch turns off. */
export function kindsForSwitch(id: NotificationSwitch): NotificationKind[] {
  return NOTIFICATION_CATALOG.filter((entry) => entry.switch === id).map((entry) => entry.kind);
}

/** Fills `{Blank}` slots ("{Trip}", "{Trip ID}"); a blank with no value stays as written so it's easy to spot. */
export function fillBlanks(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{([^{}]+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** Every `{Blank}` a text uses. */
export function blanksIn(text: string): string[] {
  return [...text.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]);
}

/** Typical values for previews and length checks. */
export const CATALOG_SAMPLE_VALUES: Record<string, string> = {
  Thru: "11", Pace: "59", Best: "71", Average: "79", Shot: "a bogey", Par: "5", Strokes: "3", Streak: "3",
  Year: "2024", "New Score": "75", Answer: "accepted", When: "tomorrow",
  Missing: "Tee times missing, 2 players aren't in a group and teams not set", Player: "Collin Ross", Trip: "Desert Classic", Delay: "Rain delay", Day: "2", "Old Time": "8:10", "Trip ID": "00000000-0000-4000-8000-000000000001", Round: "2", Course: "PGA West Stadium",
  Time: "2:10 PM", Minutes: "30", Hole: "14", Count: "2", "Profile ID": "00000000-0000-4000-8000-000000000002", Tourney: "Member-Guest", League: "Tuesday Night League", Message: "Who's driving to dinner tonight? I can take four.", Score: "77", "A Score": "a 77", ToPar: "+5", "Tourney ID": "00000000-0000-4000-8000-000000000003", "League ID": "00000000-0000-4000-8000-000000000004", "Round ID": "00000000-0000-4000-8000-000000000005", Username: "collinross", Matchup: "you vs Ty Fox", Activity: "12 reactions and 4 comments", Rounds: "1–3", Team: "Team Maroon", "Team 2": "Team Gold", "Player 2": "Ty Fox", Moves: "Ty Fox → Team Gold, Sam Lee → Team Maroon, Cam Ross → Team Gold + 1 more", Role: "captain", Place: "3rd",
  Name: "Collin Ross", What: "pin", Plan: "Dinner at Ruth's Chris", Change: "moved it to Fri, Apr 23 at 7:30 PM",
  Coins: "250", Pick: "on you to shoot over 71.5", Line: "Collin -1.5 in Round 2", Against: "Ty Fox", Bet: "cm91bmRTY29yZTox", Outcome: "0",
  Payout: "3,750", Chance: "12%", Title: "Collin Ross bet against you", Body: "150 coins on you to shoot over 78.5",
  From: "38%", To: "55%", Profit: "120", Value: "270", High: "92%", Rank: "2",
};
/** Worst cases (long names) for the push length check. */
export const CATALOG_LONG_VALUES: Record<string, string> = {
  ...CATALOG_SAMPLE_VALUES, Player: "Christopher Montgomery-Wellington", Trip: "Annual Scottsdale Spring Classic 2027", Course: "PGA West Jack Nicklaus",
  Delay: "Course backed up on the back nine", Tourney: "Annual Club Championship 2027", League: "Thursday Evening Men's League",
  Plan: "Dinner at Ruth's Chris Steak House Old Town", Change: "changed the place to Old Town Scottsdale Waterfront",
  Pick: "against you to finish in the top 3 of the trip", Line: "Christopher -2.5 over the whole trip", Against: "Alexander Fitzgerald-Hamilton",
  Message: "Running ten minutes late, save me a seat and order the wings. Also, does anyone have an extra sleeve of balls? Lost mine on 14.",
  Matchup: "you & Christopher Montgomery-Wellington vs Alexander Fitzgerald & Benjamin Hartley", Team: "The Thursday Night Sandbaggers", "Team 2": "The Saturday Morning Grinders", "Player 2": "Alexander Fitzgerald-Hamilton",
  Payout: "1,000,000", Title: "Christopher Montgomery-Wellington bet against you",
  Body: "to finish in the top 3 of the trip on Day 2, to shoot over 79.5 on the front 9 in Round 3, to have over 3.5 threeputts +47 more",
  Moves: "Christopher Montgomery-Wellington → The Thursday Night Sandbaggers, Alexander Fitzgerald-Hamilton → The Saturday Morning Grinders + 5 more", Role: "co-captain",
  What: "to shoot the low round", Profit: "1,000,000", Value: "1,000,000",
};

/**
 * Picks which version (1–3) of a type's wording to send, at random, never the one this person got last time for this type,
 * so nobody sees the same words twice in a row. Null for sheet types: the Highlights engine picks their wording.
 * `random` is only swapped out by tests.
 */
export function pickWording(kind: NotificationKind, lastVersion?: number | null, random: () => number = Math.random): { version: number; wording: Wording } | null {
  const wording = catalogEntry(kind).wording;
  if (!wording?.length) return null;
  const choices = wording.map((_, index) => index + 1).filter((version) => wording.length === 1 || version !== lastVersion);
  const version = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
  return { version, wording: wording[version - 1] };
}

/**
 * One notification setting instead of a switch per type (owner 2026-12-08): All · Important · Big moments · None.
 * Since 2026-12-13 the screens only show On (saved as "all") / Off ("none"); older saved values still read back.
 * Each type's group; "always" = organizer messages, which come at every level except None… and even then (they're the
 * organizer's way to reach everyone).
 */
export type NotificationLevel = "all" | "important" | "big" | "none";
export const NOTIFICATION_LEVELS: { id: NotificationLevel; label: string }[] = [
  { id: "all", label: "All" }, { id: "important", label: "Important" }, { id: "big", label: "Big moments" }, { id: "none", label: "None" }];
const IMPORTANT = new Set(["teeTime", "startRound", "cardReminder", "opponentSubmitted", "cardMismatch", "leagueTeeTime", "matchSet", "matchesSet", "teamsSet", "teamRole", "organizerOffer", "tripHandoffAsked", "tripHandoffAccepted", "tripHandoffDeclined", "teamTrade", "teamMove", "teamsChanged",
  "tripJoined", "tripInviteAccepted", "tripMemberRemoved", "friendRequestAccepted",
  "invited", "pastTripInvited", "roundAppealed", "roundAppealAnswered", "tourneyInvited", "leagueInvited", "roundInvite", "playTeeReminder", "playInviteReminder", "joinRequest", "requestAccepted", "requestDeclined", "linkRequest",
  "planInvite", "planAssigned", "planChanged", "planCancelled", "travel", "draftStarting", "draftLive", "matchDraftLive", "matchesNotSet", "yourPick", "selectionPick", "friendRequest", "directMessage"]);
const BIG = new Set(["roundFinal", "tourneyResults", "leagueResults", "highlight", "predictWhale", "predictChallenge"]);
/** Which group a type is in. */
export const levelOf = (kind: string): "important" | "big" | "all" | "always" => kind === "announcement" ? "always" : IMPORTANT.has(kind) ? "important" : BIG.has(kind) ? "big" : "all";
/** Notifications On / Off (owner 2026-12-13, replaces the 4 levels): any saved level but "none" = On = every type;
 *  "none" = Off = nothing at all (not even organizer messages). The groups above stay for dialing it in later. */
export const allowedAtLevel = (_kind: string, level: NotificationLevel) => level !== "none";
/** Not picked yet = On. */
export const notificationsOn = (level: NotificationLevel | null | undefined) => level !== "none";
