import "server-only";
import { SIDE_GAME_REGISTRY } from "@/lib/platform/golfTripGames";
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { GOLF_TRIP_TABS, GOLF_TRIP_SECTIONS } from "@/lib/platform/golfTripNavigation";
import { SIMULATOR_FEATURES, SIMULATOR_SOURCES, SIMULATOR_STAGES, type SimulatorConditional, type SimulatorPage, type SimulatorStage } from "./simulator";
import { DEV_ACCOUNTS } from "./devAccounts";
import { TV_GROUPS, TV_KINDS, TV_TEAMS } from "./livePreviews";
import { TV_PHASES, type TvPhase } from "@/lib/platform/liveTv";
import { GAMES } from "@/lib/platform/roundGames";
import { defaultSamplePlayers, ROUND_MOMENTS, roundSampleOptionsFor } from "./sampleRoundGames";

/** TV mode Conditionals, "When" section: the four stages of an event. */
const TV_PHASE_LABEL: Record<TvPhase, string> = { before: "Before it starts", live: "During a round", between: "Between rounds", final: "Completed" };
import { AUTH_SCREENS } from "./authScreens";
import { onboardingEnabled } from "@/lib/account/onboardingFlag";
import { GOLF_MATCH_PREVIEWS } from "@/lib/platform/golfTripPreviewFixture";
import { NOTIFICATION_PREVIEWS, NOTIFICATION_PREVIEW_LABELS, NOTIFICATION_TYPE_CHOICES, NOTIFICATION_WORDINGS } from "./sampleNotifications";
import { catalogEntry } from "@/lib/notifications/catalog";
import { DRAFT_SIM_DEFAULTS, MATCH_SEL_PER_TEAM, MATCH_SEL_TYPES, TEAM_DRAFT_PAGE_COUNTS, TEAM_DRAFT_TYPES } from "./draftSim";
import { teamDraftSize } from "@/lib/platform/teamDraft";
import { MOCK_DRAFT_PRESETS } from "./mockDraft";
import { MOCK_MATCH_PRESETS } from "./mockMatchSelection";
import { mockPeople } from "./mockPeople";

/** The MM-Website-authdev workspace's dev server (node authdev-start.mjs), connected only to maroon-auth-dev. */
const AUTHDEV_ORIGIN = "http://localhost:3002";

/** Discover existing static dev routes. No duplicate page implementation or dynamic ids. */
export function simulatorPages(): SimulatorPage[] {
  const pages: SimulatorPage[] = [];
  function walk(directory: string, path: string) {
    if (existsSync(join(directory, "page.tsx")) && path !== "/dev") {
      // Same condition as isPlayDemoEnabled() in lib/platform/playDemo.ts, checked here because only /dev/play may import
      // the demo module (playDemo.test.ts). This only hides list entries; the /dev/play pages enforce the real gate.
      if (path.startsWith("/dev/play") && !(process.env.NODE_ENV === "development" && process.env.DEV_PLAY_DEMO === "true")) return;
      pages.push({ id: path, path, label: path === "/dev/tournament" ? "Golf Trip · Home" : path === "/dev/tournament/settings" ? "Golf Trip · Settings preview" : path.replace("/dev/play", "Tournament app").replaceAll("/", " · "), fixtures: path.startsWith("/dev/tournament") });
    }
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory() && !/[\[(@]/.test(entry.name)) walk(join(directory, entry.name), `${path}/${entry.name}`);
    }
  }
  walk(join(process.cwd(), "app/dev"), "/dev");
  // Each feature's Onboarding ends with receiving an invite to it.
  for (const [slug, label, group] of [["trip-accept", "Golf Trip · Receive invite", "Golf Trips"], ["tourney-accept", "Tournament · Receive invite", "Tourneys"], ["league-accept", "League · Receive invite", "Leagues"], ["play-accept", "Play · Receive invite", "Play"]]) {
    pages.push({ id: `invite-${slug}`, path: `/dev/invites/${slug}`, label, group, stage: "Onboarding", fixtures: false, conditions: [] });
  }
  pages.push(
    // Website: each page once; the Website desktop / Website mobile switch up top picks the size (owner request 2026-11-21).
    { id: "website-landing", path: "/dev-website", label: "Landing page", group: "Website", fixtures: false, viewport: "desktop", standalone: true, conditions: [] },
    ...[0, 1, 3, 12].map(count => ({ id: `website-live-${count}`, path: `/dev-website?view=live&trips=${count}`, label: `The Maroon Live / ${count} ${count === 1 ? "trip" : "trips"}`, group: "Website", fixtures: false, viewport: "desktop" as const, standalone: true, conditions: [] })),
  );
  const brandStudio = pages.find(page => page.path === "/dev/brand");
  const appLibrary = pages.find(page => page.path === "/dev/app-library");
  if (appLibrary) Object.assign(appLibrary, { group: "App Launch", label: "App library", conditions: [] });
  if (brandStudio) Object.assign(brandStudio, { group: "App Launch", label: "Logo studio", conditions: [] });
  const brandIntro = pages.find(page => page.path === "/dev/brand/intro");
  if (brandIntro) Object.assign(brandIntro, {
    group: "App Launch", label: "Logo entrance", conditions: [
      { id: "brand-gold", label: "Gold shimmer", state: { brandStyle: "gold" } },
      { id: "brand-clean", label: "Clean handwriting", state: { brandStyle: "clean" } },
      { id: "brand-drawing", label: "Drawing entrance", state: { brandStage: "drawing" } },
      { id: "brand-finished", label: "Finished logo", state: { brandStage: "finished" } },
      { id: "brand-reduced", label: "Reduced motion", state: { brandStage: "reduced" } },
    ],
  });
  const home = pages.find(page => page.path === "/dev/tournament");
  if (home) {
    home.navigation = { tab: "Home" };
    pages.splice(pages.indexOf(home) + 1, 0,
      ...GOLF_TRIP_TABS.filter(tab => tab !== "Home").map(tab => ({ ...home, id: `trip-${tab}`, label: `Golf Trip · ${tab}`, navigation: { tab } })),
      ...GOLF_TRIP_SECTIONS.filter(section => section !== "Overview").map(section => ({ ...home, id: `trip-${section}`, label: `Golf Trip · ${section}`, navigation: { tab: "Golf" as const, golfSection: section } })),
    );
  }
  // Authentication: every account screen, numbered in signup order (placeholders until each is designed).
  AUTH_SCREENS.forEach(([slug, label], index) => pages.push({ id: "auth-" + slug, path: "/dev/auth/" + slug, label: `${index + 1}. ${label}`, group: "Authentication", fixtures: false, conditions: [] }));
  // Sign up: the plain screen, and an email that already has an account (owner decision 2026-11-20).
  const signUp = pages.find(page => page.id === "auth-sign-up");
  if (signUp) signUp.conditions = [
    { id: "sign-up-empty", label: "New email", state: { signUpStage: "empty" } },
    { id: "sign-up-account-exists", label: "Email already has an account", state: { signUpStage: "account-exists" } },
  ];
  // Sign-up simulation (owner request 2026-11-21): the real screens with fake answers, start to End of simulation.
  pages.push({ id: "auth-signup-sim", path: "/dev/signup-sim", label: "Sign-up simulation", group: "Authentication", fixtures: false, conditions: [
    { id: "signup-sim-new", label: "New person", state: { signUpSimCase: "new" } },
    { id: "signup-sim-exists", label: "Email already has an account", state: { signUpSimCase: "exists" } },
    { id: "signup-sim-under13", label: "Under 13", state: { signUpSimCase: "under13" } },
    { id: "signup-sim-wrong-code", label: "Wrong code first", state: { signUpSimCase: "wrong-code" } },
  ] });
  // Profile Photo: each state of the photo step (pick -> Move and scale -> round result), so the cropper can be designed.
  const birthday = pages.find(page => page.id === "auth-age-check");
  if (birthday) birthday.conditions = [
    { id: "birthday-empty", label: "No birthday yet", state: { birthdayStage: "empty" } },
    { id: "birthday-calendar", label: "Calendar open", state: { birthdayStage: "calendar" } },
    { id: "birthday-picked", label: "Birthday picked", state: { birthdayStage: "picked" } },
  ];
  const photo = pages.find(page => page.id === "auth-photo");
  if (photo) photo.conditions = [
    { id: "photo-empty", label: "No photo yet", state: { photoStage: "empty" } },
    { id: "photo-ios-menu", label: "iPhone: choose source", state: { photoStage: "ios-menu" } },
    { id: "photo-ios-library", label: "iPhone: photo library", state: { photoStage: "ios-library" } },
    { id: "photo-android", label: "Android: photo picker", state: { photoStage: "android-picker" } },
    { id: "photo-crop", label: "Move and scale (sample photo)", state: { photoStage: "crop" } },
    { id: "photo-chosen", label: "Photo chosen", state: { photoStage: "chosen" } },
  ];
  // Live V2 Auth (dev project): the REAL sign-up / onboarding screens, served by the MM-Website-authdev workspace
  // (http://localhost:3002, maroon-auth-dev) and shown in this phone. Only where V2 is off here, so a server connected to
  // another Supabase project never runs these screens itself.
  if (!onboardingEnabled()) {
    for (const [path, label] of [["/start", "Welcome"], ["/start/sign-up", "Sign up (real)"], ["/start/log-in", "Log in (real)"],
      ["/start/forgot", "Forgot password (real)"], ["/onboarding", "Carry on setup"], ["/account/status", "Account status"]]) {
      pages.push({ id: "authdev-v2" + path.replaceAll("/", "-"), path, origin: AUTHDEV_ORIGIN, label, group: "Live V2 Auth (dev project)", fixtures: false, conditions: [] });
    }
  } else {
    // Live V2 Auth: the REAL sign-up / onboarding routes (not previews), against this server's own Supabase project. Listed
    // only where those routes exist (MAROON_V2_ONBOARDING=on); each screen moves on by itself inside the phone.
    for (const [path, label] of [["/start", "Welcome"], ["/start/sign-up", "Sign up (real)"], ["/start/log-in", "Log in (real)"],
      ["/start/forgot", "Forgot password (real)"], ["/onboarding", "Carry on setup"], ["/account/status", "Account status"]]) {
      pages.push({ id: "live-v2" + path.replaceAll("/", "-"), path, label, group: "Live V2 Auth", fixtures: false, conditions: [] });
    }
  }
  for (const [path, label] of [["/new-user", "New User"], ["/signup", "Create an Account"], ["/", "Play / Home"], ["/golf-trips", "Golf Trips"], ["/profile", "Profile"], ["/tournaments/join", "Tourneys"], ["/leagues", "Leagues"], ["/golf-trips/new", "Create Golf Trip"], ["/golf-trips/trip/settings", "Golf Trip · App settings"], ["/login", "Log In welcome"], ["/login/email", "Email sign in"]]) {
    if (existsSync(join(process.cwd(), "app", path, "page.tsx"))) pages.push({ id: path, path, label, fixtures: false });
  }
  // Trip Builder: the first-time Learn screen and the full tour.
  pages.push({ id: "/golf-trips/new/learn", path: "/golf-trips/new/learn", label: "Learn about Golf Trips", fixtures: false, group: "Golf Trip Onboarding", conditions: [] });
  pages.push({ id: "/golf-trips/new/tour", path: "/golf-trips/new/tour", label: "Golf Trips tour", fixtures: false, group: "Golf Trip Onboarding", conditions: [] });
  pages.push({ id: "trip-tips", path: "/dev/trip-builder/tips", label: "Trip home tips (coach marks)", fixtures: false, group: "Golf Trip Onboarding", conditions: [
    { id: "tips-organizer", label: "Organizer, first visit", state: { tripBuilderStage: "tips-organizer" } },
    { id: "tips-member", label: "Member, first visit", state: { tripBuilderStage: "tips-member" } },
    { id: "tips-seen", label: "Already seen", state: { tripBuilderStage: "tips-seen" } },
  ] });
  pages.push({ id: "trip-ready", path: "/dev/trip-builder/ready", label: "Your trip is ready + invite", fixtures: false, group: "Golf Trip Onboarding", conditions: [] });
  // Trip Builder: the shareable link's "Join this trip" page, in every state.
  pages.push({ id: "trip-join-link", path: "/dev/trip-builder/join", label: "Join this trip", fixtures: false, group: "Golf Trip Onboarding", conditions: [
    { id: "join-signed-out", label: "Signed out", state: { tripBuilderStage: "join-signed-out" } },
    { id: "join-open", label: "Signed in, not on trip", state: { tripBuilderStage: "join-open" } },
    { id: "join-member", label: "Already on trip", state: { tripBuilderStage: "join-member" } },
    { id: "join-expired", label: "Link expired (30 min)", state: { tripBuilderStage: "join-expired" } },
    { id: "join-invalid", label: "Link not working", state: { tripBuilderStage: "join-invalid" } },
  ] });
  // Dynamic setup route has a real, fixed Golf Trip branch.
  // Trip Builder steps (Flights, Transportation and Review are no longer in the flow, owner 2026-11-03).
  const stepLabels: Record<string, string> = { dates: "Dates + travel", players: "People + competing", teams: "Team structure", golf: "Where are you playing", courses: "Courses", format: "Formats", lodging: "Lodging + Create" };
  for (const step of Object.keys(stepLabels)) {
    const path = "/golf-trips/new/" + step;
    if (existsSync(join(process.cwd(), "app", path, "page.tsx"))) pages.push({ id: path, path, label: stepLabels[step], fixtures: false });
  }
  for (const page of pages) {
    page.group ??= page.path.startsWith("/golf-trips/new") ? "Golf Trip Onboarding" : page.path.startsWith("/dev/tournament") || page.path === "/golf-trips/trip/settings" || page.path === "/dev/gps" ? "Golf Trip Active" : page.path.startsWith("/dev/play") ? "Tournament Active" : ["/login", "/login/email", "/signup", "/new-user"].includes(page.path) ? "Authentication" : "Public / Marketing";
    page.label = page.label.replace(/^Golf Trip \u00b7 /, "");
    if (page.path === "/golf-trips/new") page.label = "Trip Basics";
    if (page.conditions) continue;
    page.conditions = [];
    if (!page.path.startsWith("/dev/tournament")) continue;
    page.conditions = SIMULATOR_SOURCES.map(item => ({ id: "source-" + item.id, label: item.label, source: item.id }));
    if (page.navigation?.tab === "Home") page.conditions.push({ id: "dual-draft-momentum", label: "Upcoming Team Draft", state: { dualDraftMomentum: true, matchDraftPreview: "off" } });
    if (page.navigation?.tab === "Home") page.conditions.push(...(["Response", "Ranks", "Randomized"] as const).map(method=>({id:"home-match-draft-"+method.toLowerCase(),label:"Match Draft - "+method,state:{dualDraftMomentum:true,matchDraftPreview:method}})));
    if (page.navigation?.tab === "Home") page.conditions.push({id:"home-draft-configured",label:"Use configured draft rounds",state:{dualDraftMomentum:false,matchDraftPreview:"off"}});
    if (page.navigation?.tab === "Home" || page.navigation?.tab === "Golf") page.conditions.push(
      { id: "competition-source", label: "Competition from data source", state: { competition: "source" } },
      { id: "competitive", label: "Competitive", state: { competition: "yes" } },
      { id: "social", label: "Non-competitive", state: { competition: "no" } },
      { id: "players", label: "Player count", playerCount: true });
    if (page.navigation?.tab === "Golf" && page.navigation.golfSection !== "Games") page.conditions.push(
      { id: "format-source", label: "Format from data source", state: { format: "source" } },
      ...Object.entries(GOLF_MATCH_PREVIEWS).map(([key, sample]) => ({ id: "format-" + key, label: sample.format, state: { format: key } })),
    );
    // Round state, on every Golf Trip Active trip page.
    if (page.navigation?.tab) page.conditions.push(
      { id: "round-source", label: "Round state from data source", state: { roundStatus: "source" } },
      { id: "scheduled", label: "Pre-tournament / before round 1", state: { roundStatus: "scheduled" } },
      { id: "round-live", label: "Live round", state: { roundStatus: "live" } },
      { id: "round-end-match", label: "End of round, unsubmitted — scores match", state: { roundStatus: "roundEnd", opponentCard: "match" } },
      { id: "round-end-mismatch", label: "End of round, unsubmitted — scores don't match", state: { roundStatus: "roundEnd", opponentCard: "mismatch" } },
      { id: "round-between", label: "Between rounds (round 3 done, round 4 next)", state: { roundStatus: "between" } },
      { id: "round-complete", label: "Trip complete (all rounds done)", state: { roundStatus: "complete" } });
    // The Scoring sheet sits on every trip tab.
    if (page.navigation?.tab) page.conditions.push(
      { id: "opponent-card-match", label: "Opponent's card matches", state: { opponentCard: "match" } },
      { id: "opponent-card-mismatch", label: "Opponent's card has a mismatch", state: { opponentCard: "mismatch" } });
    // Player rounds preview: which mock account is signed in (trip Submit & Save saves to them).
    if (page.navigation?.tab) page.conditions.push(...signedInAs());
    if (page.navigation?.golfSection === "Games") page.conditions.push(
      { id: "games-saved", label: "Your saved games", state: { sampleGames: false } },
      { id: "games-sample", label: "Sample games, mid-round (every game)", state: { sampleGames: true, sampleGame: undefined, roundStatus: "live" } },
      // One game at a time (owner request 2026-11-24): use with the round state above (Live round / End of round / Trip complete).
      ...GAMES.map(game => ({ id: `games-sample-${game.id}`, label: game.name, section: "Sample game", state: { sampleGames: true, sampleGame: game.id } })),
      { id: "games-started", label: "Started", section: "Sample game setup", state: { sampleGamesStarted: true } },
      { id: "games-not-started", label: "Not started yet (pre-round options)", section: "Sample game setup", state: { sampleGamesStarted: false } });
    if (page.navigation?.golfSection === "Stats") page.conditions.push(
      { id: "trip-stats-saved", label: "Trip stats from saved cards", state: { sampleTripStats: false } },
      { id: "trip-stats-sample", label: "Sample trip stats (every player, 3 courses)", state: { sampleTripStats: true } });
    if (page.navigation?.tab === "Venue") page.conditions.push(
      { id: "weather-off", label: "Normal weather", state: { loading: "off" } },
      { id: "weather-loading", label: "Weather loading", state: { loading: "weather" } });
  }
  const gps = pages.find(page => page.path === "/dev/gps");
  if (gps) gps.label = "GPS prototype";
  const settings = pages.find(page => page.path === "/dev/tournament/settings");
  if (settings) {
    settings.label = "Settings preview";
    const add = (view: string, label: string, parentId: string, section?: string) => pages.push({
      ...settings, id: `settings-${view}`, label, parentId, section,
      navigation: { tab: "Home", settingsView: view },
      conditions: settings.conditions?.map(condition => ({ ...condition })),
    });
    add("player", "Player settings", settings.id, "Player");
    for (let index = 1; index <= 6; index++) add(`placeholder-${index}`, `Place holder ${index}`, settings.id, "Player");
    add("organizer", "Organizer settings", settings.id, "Organizer");
    add("match-selection", "Match Selection settings", settings.id, "Organizer");
    pages.push({ ...settings, id: "trip-match-selector", label: "Match Selector", parentId: undefined, navigation: { tab: "Home", settingsView: "match-draft-room" }, conditions: [...(settings.conditions ?? []), ...(["Response", "Ranks", "Randomized"] as const).map(method=>({id:"match-draft-"+method.toLowerCase(),label:method+" match draft",state:{matchDraftPreview:method}})), {id:"match-draft-configured",label:"Use configured draft rounds",state:{matchDraftPreview:"off" as const}}] });
    for (const [view, label] of [["players", "Players"], ["schedule", "Golf Schedule"], ["competition", "Competition"], ["skins", "Skins"], ["games", "Games"], ["history", "History"], ["placeholder-7", "Place holder 1"], ["placeholder-8", "Place holder 2"]]) add(view, label, settings.id, "Organizer");
    const rolePlayers = pages.find(page=>page.id==="settings-players");
    if(rolePlayers) rolePlayers.conditions?.push(...([
      ["organizer","View as organizer"],["captain-a","View as first captain"],["captain-b","View as second captain"],["player","View as player"],
    ] as const).map(([value,label])=>({id:"player-role-"+value,label,state:{playerRoleViewer:value}})));
    add("competition-rounds", "Rounds", "settings-competition");
    for (const game of [{ id: "skins", name: "Skins" }, ...SIDE_GAME_REGISTRY.filter(game => game.id !== "skins" && game.id !== "coin-flip")]) add(`game-${game.id}`, game.name, "settings-games");
  }
  // Notifications group: phone notifications, Live Activity and in-app, each with its preview screens (spec: Notifications).
  for (const [path, label, surface] of [["/dev/notifications/phone", "Phone notifications", "phone"], ["/dev/notifications/live-activity", "Live Activity", "live"], ["/dev/notifications/in-app", "In-app notifications", "inApp"]] as const) {
    const page = pages.find(item => item.path === path);
    if (page) {
      const walls = surface === "inApp" ? [] : [
        { id: "wall-default", label: "Wallpaper · default", state: { wallpaper: "default" as const } },
        { id: "wall-dark", label: "Wallpaper · darker", state: { wallpaper: "dark" as const } },
        { id: "wall-light", label: "Wallpaper · lighter", state: { wallpaper: "light" as const } },
      ];
      // Phone + In-app: every screen can draw any type from the master list, in any wording version (cleanup 2026-11-19).
      const types = surface === "live" ? [] : notificationTypeConditions();
      Object.assign(page, { label, group: "Notifications", conditions: [...walls, ...NOTIFICATION_PREVIEWS[surface].map(id => ({ id: "notify-" + id, label: NOTIFICATION_PREVIEW_LABELS[id], state: { notificationPreview: id } })), ...types] });
      pages.push(...pages.splice(pages.indexOf(page), 1)); // keep this order: phone, Live Activity, in-app
    }
  }
  // Home screen widget (spec: Home screen widget): sits after Live Activity, before In-app.
  const widget = pages.find(item => item.path === "/dev/notifications/widget");
  if (widget) {
    const choices = <K extends string>(section: string, key: string, labels: Record<K, string>) =>
      (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ id: `widget-${key}-${value}`, section, label, state: { [`widget${key[0].toUpperCase()}${key.slice(1)}`]: value } }));
    Object.assign(widget, { label: "Home screen widget", group: "Notifications", conditions: [
      ...choices("Size", "size", { small: "Small (square)", medium: "Medium (rectangle)", large: "Large (big square)", lock: "Lock screen" }),
      ...choices("State", "state", { next: "Coming up", live: "Live round", long: "Live · long names", nothing: "Nothing coming up" }),
      ...choices("Phone", "phone", { ios: "iPhone", android: "Android" }),
      ...choices("iPhone size", "iphone", { pro: "Pro (158 / 338)", proMax: "Pro Max (170 / 364)" }),
    ] });
    pages.splice(pages.indexOf(widget), 1);
    const inApp = pages.findIndex(item => item.path === "/dev/notifications/in-app");
    pages.splice(inApp >= 0 ? inApp : pages.length, 0, widget);
  }
  const allTypes = pages.find(item => item.path === "/dev/notifications/types");
  if (allTypes) {
    Object.assign(allTypes, { label: "All types", group: "Notifications", conditions: notificationTypeConditions() });
    pages.push(...pages.splice(pages.indexOf(allTypes), 1));
  }
  // Tourneys group: a sample tournament joined by code (lib/dev/sampleTourney.ts), no sign-in, nothing saved.
  const tourney = pages.find(page => page.path === "/dev/tourney");
  if (tourney) Object.assign(tourney, { label: "Tournament (sample)", group: "Tourneys", stage: "Active", state: { tourneyPreview: "player" }, conditions: [
    { id: "tourney-player", label: "Player · round in progress", state: { tourneyPreview: "player" } },
    { id: "tourney-player-net", label: "Player · Net, round 2 (round 1 done)", state: { tourneyPreview: "player-net" } },
    { id: "tourney-organizer", label: "Organizer (playing) · settings wheel", state: { tourneyPreview: "organizer" } },
    { id: "tourney-organizer-out", label: "Organizer not playing", state: { tourneyPreview: "organizer-out" } },
    { id: "tourney-spectator", label: "Spectator (watch code)", state: { tourneyPreview: "spectator" } },
    { id: "tourney-final", label: "Tournament ended (final)", state: { tourneyPreview: "final" } },
  ] });
  // Tourneys → Onboarding: the sample's create and join screens, each its own page (owner request 2026-11-21).
  if (tourney) for (const [view, label] of [["create", "Create a tournament"], ["join", "Join with code"]] as const) {
    pages.push({ ...tourney, id: `tourney-${view}`, label, stage: "Onboarding", state: { tourneyPreview: view }, conditions: [] });
  }
  // The Maroon Live group (project_specs.md, "Feature: The Maroon Live"): every screen on made-up data, in the order a
  // person meets them: the directory, an event's live page, who can watch (settings), then TV mode (desktop size).
  const LIVE_PAGES: [string, string, [string, string][]][] = [
    ["/dev/live/directory", "Directory (/tap-in)", [["dir-events", "Live, Upcoming and Past events"], ["dir-empty", "Nothing public yet"], ["dir-unavailable", "Not set up (database)"]]],
    ["/dev/live/event", "Event live page (/tap-in/<code>)", [["event-trip", "Golf trip"], ["event-tournament", "Tournament"], ["event-league", "League"], ["event-missing", "Private or deleted (not available)"]]],
    ["/dev/live/settings", "Who can watch (Trip Settings)", [["watch-organizer-link", "Organizer · Link only"], ["watch-organizer-public", "Organizer · Public"], ["watch-organizer-private", "Organizer · Private"],
      ["watch-player-share", "Player · can share the link"], ["watch-player-no-share", "Player · sharing turned off"]]],
  ];
  for (const [path, label, conditions] of LIVE_PAGES) {
    const page = pages.find(item => item.path === path);
    if (!page) continue;
    Object.assign(page, { label, group: "The Maroon Live", conditions: conditions.map(([id, name]) => ({ id: `live-${id}`, label: name, state: { livePreview: id } })) });
    // Event live page, Board / TV mode pills (owner 2026-11-23): Board always first; TV mode with the stats panel open
    // (big screens) or the phone's TV screen full screen. Pick the View (App / Mobile web / Desktop / TV) to see each.
    if (path === "/dev/live/event") page.conditions!.push(
      { id: "live-mode-board", label: "Board", section: "Board / TV mode", state: { liveMode: "board" } },
      { id: "live-mode-tv", label: "TV mode", section: "Board / TV mode", state: { liveMode: "tv" } },
      { id: "live-stats-closed", label: "Stats closed", section: "TV mode", state: { liveStats: "closed" } },
      { id: "live-stats-open", label: "Stats open (desktop / TV slide-out)", section: "TV mode", state: { liveMode: "tv", liveStats: "open" } },
      { id: "live-full-off", label: "Not full screen", section: "Phone full screen", state: { liveFull: "off" } },
      { id: "live-full-on", label: "Full screen (phone)", section: "Phone full screen", state: { liveMode: "tv", liveFull: "on" } },
    );
    pages.push(...pages.splice(pages.indexOf(page), 1));
  }
  const tv = pages.find(item => item.path === "/dev/tv");
  if (tv) pages.splice(pages.indexOf(tv), 1);
  // Each TV page: the stage (before the trip / league / tourney, during a round, between rounds, completed) and which
  // kind of event it is (owner 2026-11-22). The simulator passes them to the page's address (phase=, kind=).
  const tvConditions = (): SimulatorConditional[] => [
    ...TV_PHASES.map(phase => ({ id: `tv-phase-${phase}`, label: TV_PHASE_LABEL[phase], section: "When", state: { tvPhase: phase } })),
    ...TV_KINDS.map(([kind, label]) => ({ id: `tv-kind-${kind}`, label, section: "Event", state: { tvKind: kind } })),
    // Our comp structure (owner 2026-11-23): the team type, and players per tee time (lines between groups before a round).
    ...TV_TEAMS.map(([teams, label]) => ({ id: `tv-teams-${teams}`, label, section: "Teams", state: { tvTeams: teams } })),
    ...TV_GROUPS.map(([group, label]) => ({ id: `tv-group-${group}`, label, section: "Group size", state: { tvGroup: group } })),
  ];
  for (const [show, label] of [["both", "TV mode · both boards take turns"], ["individual", "TV mode · individual"], ["match", "TV mode · match play"]]) {
    pages.push({ id: `live-tv-${show}`, path: `/dev/tv?show=${show}`, label, group: "The Maroon Live", fixtures: false, viewport: "desktop", standalone: true, conditions: tvConditions() });
  }
  pages.push({ id: "live-tv-few", path: "/dev/tv?show=individual&players=8", label: "TV mode · 8 players (fits, no scroll)", group: "The Maroon Live", fixtures: false, viewport: "desktop", standalone: true, conditions: tvConditions() });
  // Play → Cancel round (2026-11-22): the host's Save & exit / Delete round, and a player's Leave round, on the sample round.
  pages.push({ id: "play-round-cancel", path: "/dev/round?view=cancel", label: "Round · Cancel round (host)", fixtures: false, conditions: [] });
  pages.push({ id: "play-round-player", path: "/dev/round?view=player", label: "Round · Leave round (player)", fixtures: false, conditions: [] });
  // Play → Games mid round (owner request 2026-11-24): one page per game on the real round screen, with only the group
  // sizes and options that game has. Picking a game starts on a foursome when it allows one.
  for (const game of GAMES) {
    const offers = roundSampleOptionsFor(game.id);
    const pair = (section: string, key: string, off: string, on: string, onFirst = false): SimulatorConditional[] =>
      (onFirst ? [[true, on], [false, off]] as const : [[false, off], [true, on]] as const).map(([value, label]) => ({ id: `round-${game.id}-${key}-${value}`, label, section, state: { [key]: value } }));
    pages.push({ id: `play-game-${game.id}`, path: `/dev/round?game=${game.id}`, label: game.name, group: "Play", stage: "Active", section: "Games mid round", fixtures: false,
      state: { roundPlayers: defaultSamplePlayers(game.id) },
      conditions: [
        ...game.players.map(n => ({ id: `round-${game.id}-players-${n}`, label: `${n} players`, section: "Players", state: { roundPlayers: n } })),
        ...ROUND_MOMENTS.map(([thru, label]) => ({ id: `round-${game.id}-thru-${thru}`, label, section: "Where in the round", state: { roundThru: thru } })),
        ...(offers.net ? pair("Scoring", "roundNet", "Gross", "Net") : []),
        ...(offers.birdies ? (["off", "birdies", "eagles"] as const).map(b => ({ id: `round-${game.id}-birdies-${b}`, label: { off: "No bonus", birdies: "Birdies double points", eagles: "Eagles triple, birdies double" }[b], section: "Birdies", state: { roundBirdies: b } })) : []),
        ...pair("Money", "roundMoney", "No money", "Money on"),
        ...(offers.doubles ? pair("Double bet", "roundDoubled", "Off", "On (hole 5 doubled)") : []),
        ...(offers.carryovers ? pair("Carry-overs", "roundCarry", "Off (tied skins are dead)", "On", true) : []),
        ...(offers.autoPress ? pair("Auto-press", "roundPress", "Off", "On") : []),
        ...pair("Side games", "roundSide", "None", "Greenies, longest drive, closest to the pin"),
        ...(["host", "player"] as const).map(v => ({ id: `round-${game.id}-viewer-${v}`, label: v === "host" ? "Scorekeeper (host)" : "Player watching", section: "You are", state: { roundViewer: v } })),
      ] });
  }
  // Mock people: each main tab for 5 pretend people (lib/dev/mockPeople.ts) sits in that feature's Main (Profile in Profile).
  for (const [slug, group] of [["play", "Play"], ["golf-trips", "Golf Trips"], ["tourneys", "Tourneys"], ["leagues", "Leagues"], ["profile", "Profile"]]) {
    const page = pages.find(item => item.path === `/dev/people/${slug}`);
    if (!page) continue;
    Object.assign(page, { label: group === "Profile" ? "Profile · mock people" : "Mock people", group, stage: group === "Profile" ? undefined : "Main", conditions: mockPeople().map(person => ({ id: `mock-person-${person.id}`, label: `Signed in as ${person.label}`, state: { mockPerson: person.id } })) });
    pages.push(...pages.splice(pages.indexOf(page), 1));
  }
  // Golf Trips → Import past trip on sample data: real checks, nothing saved (lib/dev/samplePastTrips.ts).
  const importTrip = pages.find(page => page.path === "/dev/import-trip");
  if (importTrip) Object.assign(importTrip, { label: "Import past trip (sample)", group: "Golf Trip Active", conditions: [] });
  // Golf Trip Active → Home: the after-visit rating prompt ("How was yesterday?", phase 4 of the Venue places plan).
  // Home's Conditionals are grouped under headings: the whole trip first, then each Home section top to bottom.
  const tripHome = pages.find(page => page.id === "/dev/tournament");
  if (tripHome) {
    const isDraft = (id: string) => id === "dual-draft-momentum" || id === "home-draft-configured" || id.startsWith("home-match-draft-");
    const existing = tripHome.conditions ?? [];
    const section = (name: string, conditions: SimulatorConditional[]) => conditions.map(condition => ({ ...condition, section: name }));
    // Home keeps the whole-trip conditionals; each thing on Home gets its own page under it, with its own conditionals.
    tripHome.conditions = section("Whole trip", existing.filter(condition => !isDraft(condition.id)));
    const sub = (slug: string, label: string, conditions: SimulatorConditional[]) => pages.splice(pages.indexOf(tripHome) + 1 + pages.filter(page => page.parentId === tripHome.id).length, 0,
      { ...tripHome, id: "home-" + slug, label, parentId: tripHome.id, section: undefined, navigation: { tab: "Home" }, conditions });
    sub("overview", "Overview", [
      ...section("Overview", [
        { id: "home-overview-source", label: "From trip data", state: { homeOverview: "source" } },
        { id: "home-overview-normal", label: "Normal (destination, dates, weather)", state: { homeOverview: "normal" } },
        { id: "home-overview-weather-loading", label: "Weather loading", state: { homeOverview: "weather-loading" } },
        { id: "home-overview-no-destination", label: "No destination (no weather)", state: { homeOverview: "no-destination" } },
        { id: "home-overview-no-dates", label: "No dates yet", state: { homeOverview: "no-dates" } },
      ]),
    ]);
    sub("big-board", "Big Board", [
      ...section("Big Board · top", [
        { id: "home-momentum-source", label: "From trip data", state: { homeMomentum: "source" } },
        { id: "home-momentum-team-scores", label: "Team scores + highlights", state: { homeMomentum: "team-scores" } },
        { id: "home-momentum-split", label: "Team + Top 5 split (Team & Individual)", state: { homeMomentum: "split" } },
        { id: "home-momentum-leader", label: "Individual leader + highlights", state: { homeMomentum: "leader" } },
        { id: "home-momentum-highlights", label: "Highlights rotating", state: { homeMomentum: "highlights" } },
        { id: "home-momentum-arrival", label: "Countdown to arrival", state: { homeMomentum: "arrival" } },
        { id: "home-momentum-next-round", label: "Next round", state: { homeMomentum: "next-round" } },
        { id: "home-momentum-empty", label: "Nothing yet", state: { homeMomentum: "empty" } },
      ]),
      ...section("Big Board · upcoming", [
        { id: "home-upcoming-source", label: "From trip data", state: { homeUpcoming: "source" } },
        { id: "home-upcoming-live", label: "Live round, then 4 more plans", state: { homeUpcoming: "live" } },
        { id: "home-upcoming-next", label: "Next, then 3 more plans", state: { homeUpcoming: "next" } },
        { id: "home-upcoming-none", label: "Nothing else coming up", state: { homeUpcoming: "none" } },
        { id: "home-upcoming-flights", label: "No itinerary (Flights slide)", state: { homeUpcoming: "flights" } },
      ]),
    ]);
    sub("team-draft", "Team Draft", teamDraftConditions());
    // Team Draft → one room page per team type; its "start here" sample opens the room.
    const teamDraftPage = pages.find(page => page.id === "home-team-draft")!;
    pages.splice(pages.indexOf(teamDraftPage) + 1, 0, ...TEAM_DRAFT_TYPES.map(type => ({ ...teamDraftPage, id: "home-team-draft-" + type.toLowerCase().replace(/\s+/g, "-"),
      label: type + " room", parentId: teamDraftPage.id, conditions: teamDraftConditions(type) })));
    // Team Draft → Mock draft (test run): run a whole saved draft against a pretend server, with the test panel beside the
    // phone (who's in control, what to do next, checks, log). Each conditional = one setup; picking one starts it fresh.
    pages.splice(pages.indexOf(teamDraftPage) + 1 + TEAM_DRAFT_TYPES.length, 0, { ...teamDraftPage, id: "home-team-draft-mock", label: "Mock draft (test run)", parentId: teamDraftPage.id, conditions: [
      { id: "mock-draft-off", label: "Off (trip data)", section: "Setup", state: { mockDraft: "off" } },
      ...MOCK_DRAFT_PRESETS.map(preset => ({ id: "mock-draft-" + preset.id, label: preset.label, section: "Setup", state: { mockDraft: preset.id, draftSim: "off" as const, mockDraftViewer: "organizer" as const } })),
    ] });
    sub("match-selection", "Match Selection", matchSelectionConditions());
    // Match Selection → Mock match selection (test run): a whole saved selection against a pretend server, with the test
    // panel beside the phone (who's in control, what to do next, checks, log, Jump the clock).
    const matchPage = pages.find(page => page.id === "home-match-selection")!;
    pages.splice(pages.indexOf(matchPage) + 1, 0, { ...matchPage, id: "home-match-selection-mock", label: "Mock match selection (test run)", parentId: matchPage.id, conditions: [
      { id: "mock-match-off", label: "Off (trip data)", section: "Setup", state: { mockMatch: "off" } },
      ...MOCK_MATCH_PRESETS.map(preset => ({ id: "mock-match-" + preset.id, label: preset.label, section: "Setup", state: { mockMatch: preset.id, mockDraft: "off" as const, draftSim: "off" as const, mockMatchViewer: "organizer" as const } })),
    ] });
    sub("invite", "Invite players", [
      ...section("Invite players", [
        { id: "home-invite-source", label: "From trip data", state: { homeInvite: "source" } },
        { id: "home-invite-ready", label: "Link ready", state: { homeInvite: "ready" } },
        { id: "home-invite-loading", label: "Getting the link", state: { homeInvite: "loading" } },
        { id: "home-invite-copied", label: "Link copied", state: { homeInvite: "copied" } },
        { id: "home-invite-off", label: "Invite links switched off", state: { homeInvite: "off" } },
      ]),
    ]);
    sub("players", "Players", [
      ...section("Players", [
        { id: "home-players-source", label: "From trip data", state: { homePlayers: "source" } },
        { id: "home-players-none", label: "No players yet", state: { homePlayers: "none" } },
        { id: "home-players-list", label: "Players list", state: { homePlayers: "list" } },
        { id: "home-players-photos", label: "Some players with profile photos", state: { homePlayers: "photos" } },
      ]),
      // After the team draft: the Team Draft section goes away and Players becomes Teams (gold team names). Each one is a
      // finished sample draft (lib/dev/draftSim.ts); "Before the draft" and "one left over" should still say Players.
      ...section("After the team draft", [
        { id: "home-teams-before", label: "Before the draft (Players + Team Draft)", state: { homePlayers: "source", draftSim: "team", teamDraftType: "2 Teams", teamDraftPlayers: 8, teamDraftPicked: "none", draftWhen: "countdown", draftRoom: "closed" } },
        ...([["2 Teams", 8, "2 teams of 4"], ["Pairs", 8, "4 pairs"], ["3-Ball", 12, "4 teams of 3"], ["4-Ball", 16, "4 teams of 4"]] as const).map(([type, count, shape]) => (
          { id: "home-teams-" + type.toLowerCase().replace(/\s+/g, "-"), label: `After the draft · ${type} (${shape})`, state: { homePlayers: "source" as const, draftSim: "team" as const, teamDraftType: type, teamDraftPlayers: count, teamDraftPicked: "all" as const, draftWhen: "reached" as const, draftRoom: "closed" as const } })),
        { id: "home-teams-leftover", label: "Wrong number · Pairs with 7 (can't draft, stays Players)", state: { homePlayers: "source", draftSim: "team", teamDraftType: "Pairs", teamDraftPlayers: 7, teamDraftPicked: "all", draftWhen: "reached", draftRoom: "closed" } },
        { id: "home-teams-off", label: "Back to trip data", state: { homePlayers: "source", draftSim: "off" } },
      ]),
    ]);
    sub("competition", "Competition", [
      ...section("Competition", [
        { id: "home-competition-source", label: "From trip data", state: { homeCompetition: "source", dualDraftMomentum: false, matchDraftPreview: "off" } },
        { id: "home-competition-none", label: "No competition", state: { homeCompetition: "none", dualDraftMomentum: false, matchDraftPreview: "off" } },
        { id: "home-competition-empty", label: "Sample summary", state: { homeCompetition: "empty", dualDraftMomentum: false, matchDraftPreview: "off" } },
      ]),
    ]);
    sub("rating", "Rating prompt", [
      ...section("Rating prompt", [
        { id: "rating-off", label: "Rating prompt · hidden", state: { ratingStage: "off" } },
        { id: "rating-prompt", label: "Rating prompt · How was yesterday?", state: { ratingStage: "prompt" } },
        { id: "rating-one", label: "Rating prompt · one place rated", state: { ratingStage: "one" } },
        { id: "rating-done", label: "Rating prompt · thank you", state: { ratingStage: "done" } },
      ]),
    ]);
  }
  // Golf Trip Active → Venue: the place-recommendation states (project_specs.md "Venue tab → Places recommendations").
  const venue = pages.find(page => page.id === "trip-Venue");
  if (venue) venue.conditions = [
    ...(venue.conditions ?? []),
    { id: "venue-list", label: "Places list", state: { venueStage: "list" } },
    { id: "venue-loading", label: "Loading places", state: { venueStage: "loading" } },
    { id: "venue-category", label: "Category picked (Bars & Breweries)", state: { venueStage: "category" } },
    { id: "venue-saved", label: "Place saved + added to itinerary", state: { venueStage: "saved" } },
    { id: "venue-empty", label: "No places found", state: { venueStage: "empty" } },
    { id: "venue-no-destination", label: "No destination set", state: { venueStage: "no-destination" } },
  ];
  // Profile group. First (the default): the real profile screens on a sample profile, no sign-in needed.
  const profile = pages.find(page => page.path === "/dev/profile");
  if (profile) Object.assign(profile, { label: "Profile (sample)", group: "Profile", conditions: [
    { id: "profile-preview-sample", label: "My profile · sample stats (25 rounds)", state: { profilePreview: "sample", sampleStats: true, profileSearch: undefined } },
    { id: "profile-preview-few", label: "My profile · not enough rounds for a handicap (2 rounds)", state: { profilePreview: "few", sampleStats: false, profileSearch: undefined } },
    { id: "profile-preview-none", label: "My profile · no rounds yet", state: { profilePreview: "none", sampleStats: false, profileSearch: undefined } },
    { id: "profile-preview-public", label: "Someone else's Public profile (Instagram layout)", state: { profilePreview: "public", sampleStats: false, profileSearch: undefined } },
    { id: "profile-preview-private", label: "Someone else's Private profile (no Friends count, tabs greyed out)", state: { profilePreview: "private", sampleStats: false, profileSearch: undefined } },
  ] });
  // Every Profile screen listed straight under the Profile group (owner request 2026-11-19), not hidden as sub-pages.
  for (const [path, label] of [["/dev/profile/settings", "Settings (sample)"], ["/dev/profile/edit", "Edit profile (sample)"]]) {
    const page = pages.find(item => item.path === path);
    if (page) Object.assign(page, { label, group: "Profile", conditions: path === "/dev/profile/settings" ? [
      { id: "settings-default", label: "Default (sample choices)", state: { settingsPreview: "default" } },
      { id: "settings-all-off", label: "Notifications all off", state: { settingsPreview: "allOff" } },
      { id: "settings-offer", label: "Organizer · an offer waiting", state: { settingsPreview: "offer" } },
      { id: "settings-admin", label: "Organizer · content admin", state: { settingsPreview: "admin" } },
    ] : [] });
  }
  // Search page (2026-11-19, Instagram-style) on sample golfers.
  const searchPage = pages.find(item => item.path === "/dev/profile/search");
  if (searchPage) Object.assign(searchPage, { label: "Search (sample)", group: "Profile", conditions: [
    { id: "profile-search-empty", label: "Before typing · friend requests, Recent, Suggested for you", state: { profileSearch: "empty" } },
    { id: "profile-search-results", label: "2 letters typed (\"ke\") · results, Public + Private", state: { profileSearch: "results" } },
    { id: "profile-search-none", label: "No results", state: { profileSearch: "none" } },
    { id: "profile-search-friends", label: "Friends tab · your friends (type to narrow)", state: { profileSearch: "friends" } },
    { id: "profile-search-suggested", label: "Suggested tab · Suggested for you", state: { profileSearch: "suggested" } },
  ] });
  // Someone else's profile, as you'd see it after searching (Instagram layout).
  for (const [path, label] of [["/dev/profile/public", "Public profile (sample · Jake Parker)"], ["/dev/profile/private", "Private profile (sample · Mike Chen)"]]) {
    const page = pages.find(item => item.path === path);
    if (page) Object.assign(page, { label, group: "Profile", conditions: [] });
  }
  // The real Profile (signed-in account): real data, or made-up rounds to preview the Stats tab and Compare.
  const realProfile = pages.find(page => page.path === "/profile");
  if (realProfile) Object.assign(realProfile, { label: "My profile (live account)", group: "Profile", conditions: [
    { id: "profile-real-data", label: "My real rounds", state: { sampleStats: false } },
    { id: "profile-sample-data", label: "Sample stats data (25 made-up rounds + a sample golfer to compare)", state: { sampleStats: true } },
  ] });
  // Profile group order: my profile, Edit profile, Settings, Search, Public, Private, then the live account.
  const profileOrder = ["/dev/profile", "/dev/profile/edit", "/dev/profile/settings", "/dev/profile/search", "/dev/profile/public", "/dev/profile/private"]
    .map((path) => pages.find((page) => page.path === path)).filter((page): page is SimulatorPage => Boolean(page));
  const profileList = [...profileOrder, ...(realProfile ? [realProfile] : [])];
  const profileAt = profileList.length ? Math.min(...profileList.map((page) => pages.indexOf(page))) : -1;
  if (profileAt >= 0) {
    for (const page of profileList) pages.splice(pages.indexOf(page), 1);
    pages.splice(profileAt, 0, ...profileList);
  }
  const onboardingOrder = ["/golf-trips/new/learn", "/golf-trips/new/tour", "/golf-trips/new", ...Object.keys(stepLabels).map(step => "/golf-trips/new/" + step), "/dev/trip-builder/join"];
  // The 4 feature groups (owner request 2026-11-21): Golf Trips, Tourneys, Leagues, Play, each split into Main (the
  // bottom-menu page), Active (inside the feature, its samples and tests) and Onboarding (getting into one).
  const MOVED: Record<string, [string, SimulatorStage]> = { "Golf Trip Active": ["Golf Trips", "Active"], "Golf Trip Onboarding": ["Golf Trips", "Onboarding"], "Tournament Active": ["Tourneys", "Active"] };
  const BY_PATH: Record<string, [string, SimulatorStage | undefined]> = {
    "/golf-trips": ["Golf Trips", "Main"], "/tournaments/join": ["Tourneys", "Main"], "/leagues": ["Leagues", "Main"], "/": ["Play", "Main"],
    "/dev/leagues": ["Leagues", "Active"], "/dev/round": ["Play", "Active"], "/dev/round?view=cancel": ["Play", "Active"], "/dev/round?view=player": ["Play", "Active"],
    "/dev/round-complete": ["Play", "Active"], "/dev/simulators/scoring": ["Simulators", undefined],
  };
  for (const page of pages) {
    const moved = BY_PATH[page.path] ?? MOVED[page.group ?? ""];
    if (moved) [page.group, page.stage] = moved;
    if (page.path === "/dev/leagues") page.label = "League (sample)";
    if (page.path === "/dev/round") page.label = "Round (sample)";
    if (page.path === "/dev/round-complete") page.label = "Round complete (sample)";
    // Simulators > Scoring: the control page for the pretend phones (npm run sim); a plain desktop page.
    if (page.path === "/dev/simulators/scoring") Object.assign(page, { label: "Scoring", standalone: true, viewport: "desktop" as const, fixtures: false, conditions: [] });
  }
  const features: string[] = [...SIMULATOR_FEATURES];
  const reviewGroups = ["Simulators", "Website"];
  const groupOrder = [...features, ...reviewGroups, ...Array.from(new Set(pages.map(page => page.group ?? "Other"))).filter(group => !features.includes(group) && !reviewGroups.includes(group))];
  const stageRank = (page: SimulatorPage) => SIMULATOR_STAGES.indexOf(page.stage ?? "Main");
  // Onboarding: the invite last. Golf Trips follows the trip builder's order (pages not in it, coach marks + ready, first).
  const onboardingRank = (page: SimulatorPage) => page.id.startsWith("invite-") ? 999 : page.group === "Golf Trips" ? onboardingOrder.indexOf(page.path) : 0;
  return pages.sort((a, b) => a.group !== b.group ? groupOrder.indexOf(a.group ?? "Other") - groupOrder.indexOf(b.group ?? "Other")
    : stageRank(a) !== stageRank(b) ? stageRank(a) - stageRank(b)
    : a.stage === "Onboarding" ? onboardingRank(a) - onboardingRank(b) : 0);
}

/**
 * Home → Team Draft: every way the team draft can be set up (lib/dev/draftSim.ts). Each one turns the sample on. With a
 * team type (the room pages), every conditional keeps that type and the sample opens the room.
 */
function teamDraftConditions(type?: (typeof TEAM_DRAFT_TYPES)[number]): SimulatorConditional[] {
  const team = (id: string, label: string, section: string, state: NonNullable<SimulatorConditional["state"]>) =>
    ({ id: "team-draft-" + id, label, section, state: { draftSim: "team" as const, ...(type ? { teamDraftType: type } : {}), ...state } });
  return [
    { id: "team-draft-source", label: "From trip data", section: "Show", state: { draftSim: "off" } },
    type ? team("sample", `Sample ${type} draft, room open (start here)`, "Show", { ...DRAFT_SIM_DEFAULTS, teamDraftType: type, teamDraftPlayers: type === "3-Ball" ? 12 : 8, draftRoom: "open" })
      : team("sample", "Sample team draft (start here)", "Show", { ...DRAFT_SIM_DEFAULTS }),
    ...(type ? [] : TEAM_DRAFT_TYPES.map(item => team("type-" + item.toLowerCase().replace(/\s+/g, "-"), item, "Team type", { teamDraftType: item }))),
    team("captains", "Captain's Picks", "Draft type", { teamDraftMethod: "Captain's Picks" }),
    team("duck-race", "Duck Race", "Draft type", { teamDraftMethod: "Duck Race" }),
    team("snake", "Snake (A, B, B, A…)", "Draft order", { teamDraftOrder: "Snake" }),
    team("straight", "Straight (A, B, A, B…)", "Draft order", { teamDraftOrder: "Straight" }),
    ...TEAM_DRAFT_PAGE_COUNTS[type ?? "2 Teams"].map(count => {
      const size = teamDraftSize(type), over = size ? count % size : 0;
      // Everyone on a team, equal teams (owner rule): counts that don't fit are there to check the room refuses.
      return team("players-" + count, `${count} players` + (over || (!size && count % 2) ? " (wrong number — can't draft)" : size ? ` (${count / size} teams)` : ""), "Players", { teamDraftPlayers: count });
    }),
    team("when-unset", "No date set yet", "When", { draftWhen: "unset" }),
    team("when-countdown", "Countdown running (about a day away)", "When", { draftWhen: "countdown" }),
    team("when-reached", "Draft time reached", "When", { draftWhen: "reached" }),
    team("viewer-organizer", "Viewing as the organizer (Start Draft Now)", "Viewing as", { draftViewer: "organizer" }),
    team("viewer-player", "Viewing as a player (Waiting To Start at zero)", "Viewing as", { draftViewer: "player" }),
    team("picked-none", "No one picked yet", "Teams", { teamDraftPicked: "none" }),
    team("picked-half", "Half the players picked", "Teams", { teamDraftPicked: "half" }),
    team("partial-room", "Some players chosen (open room)", "Teams", { ...DRAFT_SIM_DEFAULTS, ...(type ? { teamDraftType: type, teamDraftPlayers: type === "3-Ball" ? 12 : 8 } : {}), teamDraftPicked: "half", draftWhen: "reached", draftRoom: "open", mockDraft: "off", mockMatch: "off" }),
    team("picked-all", "Everyone picked", "Teams", { teamDraftPicked: "all" }),
    team("room-closed", "Draft Room closed", "Draft Room", { draftRoom: "closed" }),
    team("room-open", "Draft Room open", "Draft Room", { draftRoom: "open" }),
  ];
}

/** Home → Match Selection: every way a round's match selection can be set up (lib/dev/draftSim.ts). */
function matchSelectionConditions(): SimulatorConditional[] {
  const match = (id: string, label: string, section: string, state: NonNullable<SimulatorConditional["state"]>) =>
    ({ id: "match-sel-" + id, label, section, state: { draftSim: "match" as const, ...state } });
  return [
    { id: "match-sel-source", label: "From trip data", section: "Show", state: { draftSim: "off" } },
    match("sample", "Sample match selection (start here)", "Show", { ...DRAFT_SIM_DEFAULTS }),
    { id: "match-sel-partial-singles", label: "Some matches selected · Singles (open room)", section: "Progress", state: { draftSim: "off", mockDraft: "off", mockMatch: "response-singles-partial", mockMatchViewer: "organizer" } },
    { id: "match-sel-partial-pairs", label: "Some matches selected · Pairs (open room)", section: "Progress", state: { draftSim: "off", mockDraft: "off", mockMatch: "response-pairs-partial", mockMatchViewer: "organizer" } },
    ...MATCH_SEL_TYPES.map(type => match("type-" + type.toLowerCase(), type, "Type", { matchSelType: type })),
    match("singles", "Singles (1 v 1)", "Format", { matchSelFormat: "singles" }),
    match("pairs", "Pairs (2 v 2)", "Format", { matchSelFormat: "pairs" }),
    ...MATCH_SEL_PER_TEAM.map(size => match("size-" + size, size === "5v4" ? "Uneven teams (5 v 4)" : size + " players per team", "Players per team", { matchSelPerTeam: size })),
    match("when-unset", "No date set yet", "When", { draftWhen: "unset" }),
    match("when-countdown", "Countdown running (about a day away)", "When", { draftWhen: "countdown" }),
    match("when-reached", "Start time reached", "When", { draftWhen: "reached" }),
    match("viewer-organizer", "Viewing as the organizer (Start Draft Now)", "Viewing as", { draftViewer: "organizer" }),
    match("viewer-player", "Viewing as a player (Waiting To Start at zero)", "Viewing as", { draftViewer: "player" }),
    match("open-round", "Round not played yet", "Round", { matchSelLocked: false }),
    match("locked", "Round already played (locked)", "Round", { matchSelLocked: true }),
    match("room-closed", "Match Room closed", "Match Room", { draftRoom: "closed" }),
    match("room-open", "Match Room open", "Match Room", { draftRoom: "open" }),
  ];
}

/** "Signed in as <mock account>" conditions for the player-rounds preview. */
function signedInAs() {
  return DEV_ACCOUNTS.map((account) => ({ id: `view-as-${account.id}`, label: `Signed in as ${account.name}`, state: { viewAs: account.id } }));
}

/** Notifications group: "Type" (mixed samples or one catalog type) and "Wording" (V1–V3) choices. */
function notificationTypeConditions(): SimulatorConditional[] {
  return [
    ...NOTIFICATION_TYPE_CHOICES.map(kind => ({ id: "notify-type-" + kind, section: "Type", label: kind === "mixed" ? "Mixed samples (default)" : catalogEntry(kind).name, state: { notificationType: kind } })),
    ...NOTIFICATION_WORDINGS.map(version => ({ id: "notify-wording-" + version, section: "Wording", label: `V${version}`, state: { notificationWording: version } })),
  ];
}
