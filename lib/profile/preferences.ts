/**
 * Settings → Notifications and Golf preferences (project_specs.md "Settings redo", 2026-11-19;
 * supabase/profile_preferences.sql). One set per profile. Shared by the screens, the save route and the server.
 */

import { NOTIFICATION_LEVELS, NOTIFICATION_SWITCHES, type NotificationLevel } from "../notifications/catalog.ts";
import { colorScheme, DEFAULT_COLOR_SCHEME, isColorSchemeId, type ColorSchemeId } from "../theme/colorSchemes.ts";
import { ALL_STATS, STAT_TYPES, type HolesChoice, type TrackedStats } from "../platform/personalRound.ts";
import { GAMES, type GameId } from "../platform/roundGames.ts";

/** The Settings switches, straight from the notification master list (lib/notifications/catalog.ts). */
export const NOTIFICATION_TYPES = NOTIFICATION_SWITCHES;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]["id"];
export type NotificationChannel = "push" | "email";
export type NotificationSettings = Record<NotificationType, Record<NotificationChannel, boolean>>;

export const DISTANCE_UNITS = [{ id: "yards", label: "Yards" }, { id: "meters", label: "Meters" }] as const;
export type DistanceUnit = (typeof DISTANCE_UNITS)[number]["id"];
export const TEE_CHOICES = ["Black", "Blue", "White", "Gold", "Red", "Green"] as const;
export type UsualTees = (typeof TEE_CHOICES)[number] | "";
export const SCORE_ENTRIES = [{ id: "simple", label: "Simple", hint: "Strokes only" }, { id: "full", label: "Full", hint: "Strokes, putts, fairways, greens" }] as const;
export type ScoreEntry = (typeof SCORE_ENTRIES)[number]["id"];

/**
 * Golf Settings (app menu, project_specs.md "Round setup as one settings page + Golf Settings presets"): my usual round
 * choices; every new round opens filled in with them (lib/platform/roundSetupForm.ts roundSetupFormFromPresets).
 */
export interface GolfPresets {
  holes: HolesChoice; startHole: 1 | 10; stats: TrackedStats;
  gameId: GameId | ""; net: boolean; allowance: 100 | 90 | 80;
  greenies: boolean; longest: boolean; closest: boolean; countForHandicap: boolean;
  /** Comments & reactions on my live rounds (owner 2026-12-07): my default, preloaded into Start Round. */
  engagement: boolean;
}
export const DEFAULT_GOLF_PRESETS: GolfPresets = {
  holes: "18", startHole: 1, stats: { ...ALL_STATS }, gameId: "", net: false, allowance: 100, greenies: false, longest: false, closest: false, countForHandicap: true, engagement: true,
};
export const ALLOWANCES = [100, 90, 80] as const;

/** Saved presets read back (or sent to save): anything missing or odd falls back to the default. */
export function golfPresetsFrom(value: unknown): GolfPresets {
  const r = record(value) ?? {};
  const d = DEFAULT_GOLF_PRESETS;
  const bool = (v: unknown, fallback: boolean) => typeof v === "boolean" ? v : fallback;
  const stats = record(r.stats) ?? {};
  return {
    holes: r.holes === "18" || r.holes === "front" || r.holes === "back" ? r.holes : d.holes,
    startHole: r.startHole === 10 ? 10 : 1,
    stats: Object.fromEntries(STAT_TYPES.map(({ id }) => [id, bool(stats[id], d.stats[id])])) as TrackedStats,
    gameId: typeof r.gameId === "string" && GAMES.some((g) => g.id === r.gameId) ? r.gameId as GameId : "",
    net: bool(r.net, d.net), allowance: ALLOWANCES.includes(r.allowance as 100) ? r.allowance as GolfPresets["allowance"] : d.allowance,
    greenies: bool(r.greenies, d.greenies), longest: bool(r.longest, d.longest), closest: bool(r.closest, d.closest),
    countForHandicap: bool(r.countForHandicap, d.countForHandicap),
    engagement: bool(r.engagement, d.engagement),
  };
}

/** `notificationLevel` (owner 2026-12-08): All · Important · Big moments · None; null = not chosen yet (the old switches). */
export interface Preferences { notificationLevel: NotificationLevel | null; notifications: NotificationSettings; distance: DistanceUnit; usualTees: UsualTees; scoreEntry: ScoreEntry; colorScheme: ColorSchemeId; golf: GolfPresets }

/** Defaults: every phone alert on; emails only for the ones that matter outside the app (catalog `email`: friend requests, trip invites). */
export const DEFAULT_PREFERENCES: Preferences = {
  notificationLevel: null,
  notifications: Object.fromEntries(NOTIFICATION_TYPES.map(({ id, email }) => [id, { push: true, email }])) as NotificationSettings,
  distance: "yards", usualTees: "", scoreEntry: "simple", colorScheme: DEFAULT_COLOR_SCHEME, golf: DEFAULT_GOLF_PRESETS,
};

const record = (v: unknown): Record<string, unknown> | null => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : null;
const isNotificationType = (v: string): v is NotificationType => NOTIFICATION_TYPES.some((t) => t.id === v);

/** Saved preferences read back (the database row, or a dev sample): anything missing or odd falls back to the default. */
export function preferencesFromRow(row: unknown): Preferences {
  const r = record(row) ?? {};
  const saved = record(r.notifications) ?? {};
  // The level is kept with the notification settings ("level"), so no new column.
  const notificationLevel = NOTIFICATION_LEVELS.some((l) => l.id === saved.level) ? saved.level as NotificationLevel : null;
  const notifications = Object.fromEntries(NOTIFICATION_TYPES.map(({ id }) => {
    const one = record(saved[id]) ?? {};
    const fallback = DEFAULT_PREFERENCES.notifications[id];
    return [id, { push: typeof one.push === "boolean" ? one.push : fallback.push, email: typeof one.email === "boolean" ? one.email : fallback.email }];
  })) as NotificationSettings;
  const distance = DISTANCE_UNITS.some((d) => d.id === (r.distance ?? r.distance_unit)) ? (r.distance ?? r.distance_unit) as DistanceUnit : DEFAULT_PREFERENCES.distance;
  const tees = r.usualTees ?? r.usual_tees;
  const usualTees = TEE_CHOICES.includes(tees as (typeof TEE_CHOICES)[number]) ? tees as UsualTees : "";
  const scoreEntry = SCORE_ENTRIES.some((s) => s.id === (r.scoreEntry ?? r.score_entry)) ? (r.scoreEntry ?? r.score_entry) as ScoreEntry : DEFAULT_PREFERENCES.scoreEntry;
  return { notificationLevel, notifications, distance, usualTees, scoreEntry, colorScheme: colorScheme(r.colorScheme ?? r.color_scheme), golf: golfPresetsFrom(r.golf ?? r.golf_presets) };
}

/** One change to save (PUT /api/account/preferences). Only these shapes are accepted; anything else is refused. */
export type PreferenceChange =
  | { notification: NotificationType; channel: NotificationChannel; on: boolean }
  | { notificationLevel: NotificationLevel }
  | { distance: DistanceUnit } | { usualTees: UsualTees } | { scoreEntry: ScoreEntry } | { colorScheme: ColorSchemeId } | { golf: GolfPresets };

export function preferenceChangeFromBody(body: unknown): { ok: true; change: PreferenceChange } | { ok: false; error: string } {
  const r = record(body);
  if (!r) return { ok: false, error: "Nothing to save." };
  if (typeof r.notification === "string") {
    if (!isNotificationType(r.notification) || (r.channel !== "push" && r.channel !== "email") || typeof r.on !== "boolean") return { ok: false, error: "That notification setting isn't one we know." };
    return { ok: true, change: { notification: r.notification, channel: r.channel, on: r.on } };
  }
  if ("notificationLevel" in r) return NOTIFICATION_LEVELS.some((l) => l.id === r.notificationLevel) ? { ok: true, change: { notificationLevel: r.notificationLevel as NotificationLevel } } : { ok: false, error: "Choose All, Important, Big moments or None." };
  if ("distance" in r) return DISTANCE_UNITS.some((d) => d.id === r.distance) ? { ok: true, change: { distance: r.distance as DistanceUnit } } : { ok: false, error: "Choose Yards or Meters." };
  if ("usualTees" in r) return r.usualTees === "" || TEE_CHOICES.includes(r.usualTees as (typeof TEE_CHOICES)[number]) ? { ok: true, change: { usualTees: r.usualTees as UsualTees } } : { ok: false, error: "Choose one of the tee colors." };
  if ("scoreEntry" in r) return SCORE_ENTRIES.some((s) => s.id === r.scoreEntry) ? { ok: true, change: { scoreEntry: r.scoreEntry as ScoreEntry } } : { ok: false, error: "Choose Simple or Full." };
  if ("golf" in r) return record(r.golf) ? { ok: true, change: { golf: golfPresetsFrom(r.golf) } } : { ok: false, error: "Those golf settings are not valid." };
  if ("colorScheme" in r) return isColorSchemeId(r.colorScheme) ? { ok: true, change: { colorScheme: r.colorScheme } } : { ok: false, error: "Choose one of the color schemes." };
  return { ok: false, error: "Nothing to save." };
}

/** The preferences after one change. */
export function applyPreferenceChange(prefs: Preferences, change: PreferenceChange): Preferences {
  if ("notification" in change) return { ...prefs, notifications: { ...prefs.notifications, [change.notification]: { ...prefs.notifications[change.notification], [change.channel]: change.on } } };
  return { ...prefs, ...change };
}
