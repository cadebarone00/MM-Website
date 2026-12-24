import Constants from "expo-constants";

/** Build-wide theme selection shared by screens and branding. */
export const appTheme = Constants.expoConfig?.extra?.appTheme ?? Constants.expoConfig?.extra?.launchTheme ?? (__DEV__ ? "christmas-1" : "general");

/** Balata's colors and fonts (same values as the website's globals.css). Use these, never hard-coded colors. */
export const maroonMastersColors = {
  // Shared dark page background. Lightened from #2c0407 app-wide (owner 2026-11-29) so it's easier to see and the
  // lifted boxes (`lift`) sit close to it.
  darkBackground: "#3a0b11",
  /** The page / sheet base color (was maroon900). */
  page: "#3a0b11",
  /** Raised base: selected tab tint, toasts, accent on light (was maroon700). */
  raised: "#500001",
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
  /** Control base: − / + buttons, hole cells, action faces (was maroon500). */
  control: "#872a2e",
  // Avatar (website ProfileAvatar.module.css): thin gold ring, faint gold fill, gold initials.
  // Two golds only (owner 2026-12-22): brass #c9a86e for edges / labels, bright brass #e3c27f for the key number or action.
  avatarGold: "#c9a86e",
  avatarRing: "rgba(201,168,110,0.5)",
  avatarFill: "rgba(201,168,110,0.12)",
  // Sheet close X (website SheetClose.module.css): see-through maroon rounded square.
  closeFill: "rgba(135,42,46,0.45)",
  closeRing: "rgba(201,168,110,0.22)",
  pillOff: "#cfc6bb",
  // Standard search (website components/search/Search.module.css): solid maroon page.
  searchInk: "#f4efe6",
  searchMuted: "rgba(244,239,230,0.6)",
  searchFaint: "rgba(244,239,230,0.62)",
  searchField: "rgba(244,239,230,0.1)",
  searchLine: "rgba(244,239,230,0.15)",
  problem: "#9b1c1c",
  white: "#ffffff",
  money: { up: "#2e7d4f", down: "#a3261c" },
  // Play home (website components/platform/MobileHome.module.css).
  homeCream: "#f4efe6",
  boardBorder: "#c9a86e",
  boardBorderSoft: "rgba(201,168,110,0.53)",
  boardGold: "#c9a86e",
  boardInk: "#e5d4c7",
  boardLink: "#e3c27f",
  boardTop: "#42131c",
  boardBottom: "#2a0b12",
  paper: "#fff9ef",
  paperBorder: "rgba(201,168,110,0.5)",
  paperInk: "#35141a",
  paperInkSoft: "#462129",
  inviteFill: "#2b1219",
  // Golf trip page, TestFlight look (website GolfTripHome / TripBigBoard / TripMomentum / MomSection .module.css).
  tripGold: "#e3c27f",
  tripLabel: "#d4bfa9",
  tripInk: "#fff5df",
  tripMuted: "#e3d3c7",
  tripBorder: "rgba(201,168,110,0.6)",
  tripGlow: "rgba(201,168,110,0.3)",
  tripLineFaint: "rgba(201,168,110,0.45)",
  tripFill: "rgba(255,255,255,0.05)",
  tripFillStrong: "rgba(251,248,241,0.08)",
  tripPillLine: "rgba(201,168,110,0.6)",
  tripPillFill: "rgba(201,168,110,0.1)",
  tripDotOff: "rgba(251,248,241,0.28)",
  /** Same red as liveText (owner 2026-12-22: one LIVE red). */
  tripLive: "#ff5a5a",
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
  // Score colors (DESIGN.md, owner 2026-12-22): ONE red for under par everywhere, gold for even, white for over.
  scoreUnder: "#ef4444",
  scoreEven: "#c9a86e",
  scoreOver: "#ffffff",
  /** LIVE words and dots on a dark page (badge fills and photo rings use liveRed). */
  liveText: "#ff5a5a",
  /** Ups and downs on a dark page (Predict prices, money moves, volume bars). */
  gainOnDark: "#7fd39a",
  lossOnDark: "#ff9a9a",
  /** Scoring sheet: a hole with no score yet / no stats yet; a missed fairway or green. */
  missingScore: "#ef4444",
  missingStats: "#facc15",
  shotMiss: "#b52b2b",
  /** Scoring sheet hole header: the big hole number and its detail line. */
  sheetNumber: "#fffaf0",
  sheetDetail: "#e9ddc6",
  /** The LED video board on Play (GrassLeaderboard, BoardPages). */
  ledFrame: "#1b1e1d",
  ledScreen: "#060807",
  ledTicker: "#ffb547",
  ledLine: "#303a34",
  ledInk: "#c9d3cc",
  black: "#000000",
} as const;

/**
 * A see-through version of a theme color: withAlpha(colors.cream, 0.12) → "rgba(251,248,241,0.12)". Use this instead of
 * typing rgba() by hand, so the green app and the Maroon Masters mod each get their own tint.
 */
export function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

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
  goldLine: "rgba(201,168,110,0.7)",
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
  darkBackground: "#123c2d", page: "#123c2d",
  raised: "#174d39", control: "#33745a", ink: "#102a20", inkMuted: "#596a60",
  // Gold and ivory are SHARED with the Maroon Masters mod (owner 2026-12-22: one brass gold #c9a86e everywhere); a palette
  // only swaps its base colors (greens here, maroons in the mod). Future team palettes work the same way.
  closeFill: "rgba(51,116,90,0.45)",
  boardTop: "#194b38", boardBottom: "#0d3023",
  paperInk: "#16372a", paperInkSoft: "#254c39", inviteFill: "#102d22",
  tripTileTop: "#205841", tripTileMid: "#174631", tripTileLow: "#103526",
  sheetInk: "#102a20", sheetMuted: "rgba(16,42,32,0.7)",
  sheetLine: "rgba(16,42,32,0.3)", sheetLineSoft: "rgba(16,42,32,0.22)",
  // Was a maroon-black in the green app (owner 2026-12-22: maroon only inside Maroon Masters).
  sheetBackdrop: "rgba(3,16,11,0.55)",
} as const;

export const lift = { ...maroonMastersLift, page: colors.darkBackground, shineTop: "#205440", shineBottom: "#174330" } as const;

/**
 * Slip paper (owner 2026-12-21, the betting slips): the cream paper, its dark ink, and the
 * green / red that read on it. The same on every trip look.
 */
export const paper = { fill: "#f6f1e4", ink: "#2a1d17", up: "#2f8a4c", down: "#b3261e" } as const;

/**
 * Rounded corners used everywhere (DESIGN.md "Shapes"). Corners that follow a size (a circle = size / 2) stay computed.
 * mark = score-mark boxes; chip = rank chips / small tiles; toast; predict = Predict cards; matchGlass = match boxes;
 * sheet = slide-up top corners; glassSheet = glass slide-ups.
 */
export const radius = { mark: 2, chip: 8, close: 10, control: 12, toast: 14, card: 16, predict: 18, matchGlass: 22, sheet: 24, glassSheet: 34, pill: 999 } as const;

/**
 * Font sizes in use (DESIGN.md "Typography"). Many screens keep owner-tuned in-between sizes on purpose; use these for new
 * work and swap a raw number only when it's exactly equal.
 */
export const textSize = { micro: 11, caption: 12, small: 13, label: 14, row: 15, body: 16, title: 17, lead: 20, headline: 22, display: 28, hero: 34 } as const;

/** Motion (DESIGN.md "Icons and motion"): the standard settle spring and three durations (ms). */
export const motion = { spring: { damping: 22, stiffness: 240 }, quick: 180, base: 220, slow: 250 } as const;

/** Smallest tap target (Apple's 44pt rule). */
export const minTap = 44;

/** One font, Spectral, everywhere (owner 2026-12-22: Barlow retired, small caps labels are Spectral too). */
export const fonts = {
  regular: "Spectral_400Regular",
  semibold: "Spectral_600SemiBold",
  bold: "Spectral_700Bold",
  /** Loaded where it's used (useFonts with Spectral_500Medium_Italic): "not set" lines on the trip page. */
  italic: "Spectral_500Medium_Italic",
} as const;

/** Everything sits 16px from the phone's edges (same rule as the website's --page-gutter). */
export const gutter = 16;

/**
 * Nudge for a one-line Spectral Bold title in a row with `alignItems: "center"` so its capital letters sit exactly on the
 * row's middle (e.g. level with the ☰ menu). Spectral's line box is 1.059em above the baseline and 0.463em below, with
 * capitals 0.66em tall, so the capitals' middle sits 0.032em above the box's middle. Use with no lineHeight set.
 */
export const spectralCapCenter = (fontSize: number) => ({ transform: [{ translateY: Math.round(fontSize * 0.032 * 10) / 10 }] });
