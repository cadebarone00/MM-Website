import AsyncStorage from "@react-native-async-storage/async-storage";
import { APEX_MAX_FEET, APEX_MIN_FEET, CLUBS, stockApexFeet, type Club } from "@/lib/platform/golfGps/shots/flight";

/**
 * The shot details sheet's memory on this phone (design .superpowers/sdd/gps-replay/design.md): the last height and
 * shape used with each club, and the last club used, so most shots are one tap. Never sent anywhere.
 */
export type ClubSetting = { apexFeet: number; curve: number };
export type ClubSettings = Partial<Record<Club, ClubSetting>>;

const SETTINGS_KEY = "balata-gps-club-settings";
const LAST_CLUB_KEY = "balata-gps-last-club";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isClub = (v: unknown): v is Club => typeof v === "string" && (CLUBS as readonly string[]).includes(v);

/** The height on the height slider (5 to 150 ft) and the shape on the shape slider (-1 to 1). */
export function clampSettings(setting: ClubSetting): ClubSetting {
  return {
    apexFeet: Math.min(APEX_MAX_FEET, Math.max(APEX_MIN_FEET, setting.apexFeet)),
    curve: Math.min(1, Math.max(-1, setting.curve)),
  };
}

/** Saved settings from storage. Anything broken, unknown or not a number is left out. */
export function clubSettingsFromSaved(text: string | null): ClubSettings {
  let raw: unknown = null;
  try { raw = text ? JSON.parse(text) : null; } catch { raw = null; }
  if (!isRecord(raw)) return {};
  const settings: ClubSettings = {};
  for (const [club, value] of Object.entries(raw)) {
    if (!isClub(club) || !isRecord(value) || !isFiniteNumber(value.apexFeet) || !isFiniteNumber(value.curve)) continue;
    settings[club] = clampSettings({ apexFeet: value.apexFeet, curve: value.curve });
  }
  return settings;
}

/** What the sheet opens on for this club: its remembered settings, else its stock height and a straight shape. */
export function settingsForClub(saved: ClubSettings, club: Club): ClubSetting {
  return saved[club] ?? { apexFeet: stockApexFeet(club), curve: 0 };
}

/** The settings with this club's remembered (a new object; the input is never changed). */
export function withClubSettings(saved: ClubSettings, club: Club, setting: ClubSetting): ClubSettings {
  return { ...saved, [club]: clampSettings(setting) };
}

export function lastClubFromSaved(text: string | null): Club | null {
  return isClub(text) ? text : null;
}

/** Reads both; never throws (nothing saved, or storage failing, is empty). */
export async function loadClubMemory(): Promise<{ settings: ClubSettings; lastClub: Club | null }> {
  try {
    const [settings, lastClub] = await Promise.all([AsyncStorage.getItem(SETTINGS_KEY), AsyncStorage.getItem(LAST_CLUB_KEY)]);
    return { settings: clubSettingsFromSaved(settings), lastClub: lastClubFromSaved(lastClub) };
  } catch {
    return { settings: {}, lastClub: null };
  }
}

/** Keeps both; never throws (a failed write only means the sheet opens on older settings next time). */
export async function saveClubMemory(settings: ClubSettings, lastClub: Club): Promise<void> {
  try {
    await AsyncStorage.multiSet([[SETTINGS_KEY, JSON.stringify(settings)], [LAST_CLUB_KEY, lastClub]]);
  } catch {
    // Kept in memory for this session either way.
  }
}
