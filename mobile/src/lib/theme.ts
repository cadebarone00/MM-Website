import Constants from "expo-constants";

/** Build-wide theme selection shared by screens and branding. */
export const appTheme = Constants.expoConfig?.extra?.appTheme ?? Constants.expoConfig?.extra?.launchTheme ?? (__DEV__ ? "christmas-1" : "general");

/** Balata's colors and fonts (same values as the website's globals.css). Use these, never hard-coded colors. */
export const maroonMastersColors = {
  // Shared dark page background. Lightened from #2c0407 app-wide (owner 2026-11-29) so it's easier to see and the
  // lifted boxes (`lift`) sit close to it.
  darkBackground: "#3a0b11",
  maroon900: "#3a0b11",
  maroon700: "#500001",
  cream: "#fbf8f1",
  /** Fairway greens (website --color-fairway-800 / -500): feed post headings and body on cream. */
  fairway800: "#143527",
  fairway500: "#2e6b4f",
  /** Gold dark enough to read on cream (website --color-gold-500). */
  goldOnCream: "#b8945a",
  /** Someone is playing right now: the red ring + LIVE box on their profile photo (owner 2026-12-07). */
  liveRed: "#d32f2f",
  card: "#ffffff",
  ink: "#240001",
  inkMuted: "#6b5552",
  gold: "#c9a86e",
  goldBright: "#e3c27f",
  onMaroon: "#f6eee8",
  tabInactive: "#8d7874",
  error: "#a3261c",
  errorOnMaroon: "#f2a9a0",
  line: "#e6ddd0",
  inputOnMaroon: "rgba(255,255,255,0.05)",
  maroon500: "#872a2e",
  // Avatar (website ProfileAvatar.module.css): thin gold ring, faint gold fill, gold initials.
  avatarGold: "#dcc495",
  avatarRing: "rgba(220,196,149,0.5)",
  avatarFill: "rgba(220,196,149,0.12)",
  // Sheet close X (website SheetClose.module.css): see-through maroon rounded square.
  closeFill: "rgba(135,42,46,0.45)",
  closeRing: "rgba(220,196,149,0.22)",
  pillOff: "#cfc6bb",
  // Standard search (website components/search/Search.module.css): solid maroon page.
  searchInk: "#f4efe6",
  searchMuted: "rgba(244,239,230,0.6)",
  searchFaint: "rgba(244,239,230,0.5)",
  searchField: "rgba(244,239,230,0.1)",
  searchLine: "rgba(244,239,230,0.15)",
  problem: "#9b1c1c",
  white: "#ffffff",
  money: { up: "#2e7d4f", down: "#a3261c" },
  // Play home (website components/platform/MobileHome.module.css).
  maroon950: "#3a0b11",
  homeCream: "#f4efe6",
  boardBorder: "#b99c6b",
  boardBorderSoft: "rgba(185,156,107,0.53)",
  boardGold: "#d7b77e",
  boardInk: "#e5d4c7",
  boardLink: "#f2d497",
  boardTop: "#42131c",
  boardBottom: "#2a0b12",
  paper: "#fff9ef",
  paperBorder: "rgba(213,183,127,0.5)",
  paperInk: "#35141a",
  paperInkSoft: "#462129",
  inviteFill: "#2b1219",
  // Golf trip page, TestFlight look (website GolfTripHome / TripBigBoard / TripMomentum / MomSection .module.css).
  tripGold: "#edcf91",
  tripLabel: "#d4bfa9",
  tripInk: "#fff5df",
  tripMuted: "#e3d3c7",
  tripBorder: "rgba(201,168,110,0.6)",
  tripGlow: "rgba(201,168,110,0.3)",
  tripLineFaint: "rgba(201,168,110,0.45)",
  tripFill: "rgba(255,255,255,0.05)",
  tripFillStrong: "rgba(251,248,241,0.08)",
  tripPillLine: "rgba(220,196,149,0.6)",
  tripPillFill: "rgba(220,196,149,0.1)",
  tripDotOff: "rgba(251,248,241,0.28)",
  tripLive: "#ff6b6b",
  tripTileTop: "#4a1525",
  tripTileMid: "#3a0f1c",
  tripTileLow: "#2b0a14",
  tripPlay: "#2e7d32",
  tripPlayInk: "#7fd39a",
  tripSit: "#ff9a9a",
  tripRose: "rgba(190,90,100,0.55)",
  rangePage: "#e6e2db",
  rangeFilterOn: "#fffdf8",
  // Setup pages, trip-builder look (website CreateTournament.module.css .wizard, PlayRound.module.css .wiz*).
  wizardFill: "rgba(251,248,241,0.08)",
  wizardLine: "rgba(201,168,110,0.35)",
  wizardMuted: "#e1cec4",
  wizardTrack: "rgba(251,248,241,0.12)",
  wizardDisabledFill: "rgba(251,248,241,0.1)",
  wizardDisabledInk: "rgba(251,248,241,0.35)",
  // Scoring sheet (website GolfTripScoring.module.css): light cream sheet, maroon ink.
  sheetTop: "#f8f3ea",
  sheetBottom: "#f2ebdf",
  sheetInk: "#240001",
  sheetMuted: "rgba(47,12,14,0.7)",
  sheetLine: "rgba(47,12,14,0.3)",
  sheetLineSoft: "rgba(47,12,14,0.22)",
  sheetGlass: "rgba(255,255,255,0.28)",
  sheetGrabber: "rgba(122,79,41,0.5)",
  sheetBackdrop: "rgba(20,4,6,0.55)",
} as const;

/** Subtle elevation for the full-width Play and Profile sections. */
export const sectionShadow = { shadowColor: "#240001", shadowOpacity: 0.18, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 3 } as const;

/**
 * Lifted box (project_specs.md "Lifted boxes + corner glow"): a lighter maroon box on the deep maroon page.
 * Shine = lighter top → darker bottom; topLight = the thin lit edge along the top; shadows = tight + wide, plus a faint warm glow.
 */
export const maroonMastersLift = {
  // The app's page maroon (same as colors.darkBackground).
  page: "#3a0b11",
  shineTop: "#4a131b",
  shineBottom: "#3d0d14",
  innerHighlight: "rgba(255,240,215,0.06)",
  // A box that runs up behind the clock: soft white light from the top of the screen, fading down into the box.
  screenGlow: "rgba(255,244,228,0.16)",
  topHairline: "rgba(255,236,205,0.16)",
  // Kalshi-thin outlines: gold all the way round on plain boxes; the leader's corner in its team color.
  goldLine: "rgba(220,196,149,0.7)",
  goldWidth: 0.5,
  cornerWidth: 1,
  // The leader's corner line (Kalshi): solid for the first part, then fading out near the bottom of the side and most of
  // the way along the top.
  cornerDown: 1,
  cornerAcross: 0.85,
  cornerSolid: 0.45,
  // How far the leader's glow reaches from its top corner (share of the box's width / height).
  glowAcross: 0.75,
  glowDown: 1,
  glowStrong: "d9",
  glowSoft: "55",
  wideShadow: { shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  tightShadow: { shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 2.5, shadowOffset: { width: 0, height: 2 } },
} as const;

/** The Maroon Masters Mod preserves the original shared palette for a future trip-specific treatment. */
export const maroonMastersMod = { colors: maroonMastersColors, lift: maroonMastersLift } as const;

/** Default app palette. Legacy token names keep existing screens consistent. */
export const colors = {
  ...maroonMastersColors,
  darkBackground: "#123c2d", maroon900: "#123c2d", maroon950: "#123c2d",
  maroon700: "#174d39", maroon500: "#33745a", ink: "#102a20", inkMuted: "#596a60",
  gold: "#e2d795", goldBright: "#f1e7a8", avatarGold: "#ede3ad",
  avatarRing: "rgba(237,227,173,0.5)", avatarFill: "rgba(237,227,173,0.12)",
  closeFill: "rgba(51,116,90,0.45)", closeRing: "rgba(237,227,173,0.22)",
  boardBorder: "#c9c18c", boardBorderSoft: "rgba(201,193,140,0.53)",
  boardGold: "#e7dd9e", boardLink: "#f3eab6", boardTop: "#194b38", boardBottom: "#0d3023",
  paperInk: "#16372a", paperInkSoft: "#254c39", inviteFill: "#102d22",
  tripGold: "#f1e7ad", tripBorder: "rgba(226,215,149,0.6)", tripGlow: "rgba(226,215,149,0.3)",
  tripLineFaint: "rgba(226,215,149,0.45)", tripPillLine: "rgba(237,227,173,0.6)", tripPillFill: "rgba(237,227,173,0.1)",
  tripTileTop: "#205841", tripTileMid: "#174631", tripTileLow: "#103526",
  wizardLine: "rgba(226,215,149,0.35)", sheetInk: "#102a20", sheetMuted: "rgba(16,42,32,0.7)",
  sheetLine: "rgba(16,42,32,0.3)", sheetLineSoft: "rgba(16,42,32,0.22)",
} as const;

export const lift = { ...maroonMastersLift, page: colors.darkBackground, shineTop: "#205440", shineBottom: "#174330", goldLine: "rgba(237,227,173,0.7)" } as const;

/** Rounded corners used everywhere. */
export const radius = { card: 16, control: 12, close: 10, pill: 999 } as const;

/** Smallest tap target (Apple's 44pt rule). */
export const minTap = 44;

export const fonts = {
  regular: "Spectral_400Regular",
  semibold: "Spectral_600SemiBold",
  bold: "Spectral_700Bold",
  /** Loaded where it's used (useFonts with Spectral_500Medium_Italic): "not set" lines on the trip page. */
  italic: "Spectral_500Medium_Italic",
  /** Barlow: ONLY for tiny ALL-CAPS labels (owner font rule). */
  capsSemibold: "Barlow_600SemiBold",
  capsBold: "Barlow_700Bold",
} as const;

/** Everything sits 16px from the phone's edges (same rule as the website's --page-gutter). */
export const gutter = 16;

/**
 * Nudge for a one-line Spectral Bold title in a row with `alignItems: "center"` so its capital letters sit exactly on the
 * row's middle (e.g. level with the ☰ menu). Spectral's line box is 1.059em above the baseline and 0.463em below, with
 * capitals 0.66em tall, so the capitals' middle sits 0.032em above the box's middle. Use with no lineHeight set.
 */
export const spectralCapCenter = (fontSize: number) => ({ transform: [{ translateY: Math.round(fontSize * 0.032 * 10) / 10 }] });
