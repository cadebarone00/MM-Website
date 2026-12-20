import AsyncStorage from "@react-native-async-storage/async-storage";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import type { HoleMarker } from "@/lib/platform/golfGps/shots/markers";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { parseHoleShots } from "@/lib/platform/golfGps/shots/parse";
import { serializedWrites } from "./serializedWrites.ts";

/**
 * What this phone keeps for GPS scoring in a Play round (GPS scoring plan 3): each course's drawn shapes (downloaded
 * once, kept by ref) and the player's shots per round, with the hole saves still waiting to reach the server.
 */
export type PendingSave = { hole: number; shots: HoleShots };

const courseKey = (ref: string) => `balata-gps-course:${ref}`;
const shotsKey = (roundKey: string) => `balata-gps-shots:${roundKey}`;
const draftsKey = (roundKey: string) => `balata-gps-drafts:${roundKey}`;
/** Holes being played but not submitted yet, by hole number: only ever on the phone, never sent. */
export type HoleDrafts = Record<number, HoleShots>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const byHole = (a: HoleShots, b: HoleShots) => a.hole - b.hole;

/** Saved drafts as drafts. A broken draft, or one filed under another hole's number, is dropped. */
export function draftsFromSaved(text: string | null): HoleDrafts {
  let raw: unknown = null;
  try { raw = text === null ? null : JSON.parse(text); } catch { raw = null; }
  if (!isRecord(raw)) return {};
  const drafts: HoleDrafts = {};
  for (const [key, value] of Object.entries(raw)) {
    const shots = parseHoleShots(value);
    if (shots && String(shots.hole) === key) drafts[shots.hole] = shots;
  }
  return drafts;
}

/** The drafts with this hole's set (or replaced). */
export const withDraft = (drafts: HoleDrafts, hole: HoleShots): HoleDrafts => ({ ...drafts, [hole.hole]: hole });

/** The drafts without hole `hole`'s. */
export function withoutDraft(drafts: HoleDrafts, hole: number): HoleDrafts {
  const next = { ...drafts };
  delete next[hole];
  return next;
}

/** One entry per hole, newest wins, kept in the order each hole was first queued. */
export function queueSave(pending: PendingSave[], next: PendingSave): PendingSave[] {
  return pending.some((p) => p.hole === next.hole) ? pending.map((p) => (p.hole === next.hole ? next : p)) : [...pending, next];
}

/** Per hole: a save still waiting to send beats the server; else the server's; else what only this phone has. In hole order. */
export function mergeHoles(server: HoleShots[], phone: HoleShots[], pending: PendingSave[]): HoleShots[] {
  const merged = new Map<number, HoleShots>();
  for (const hole of phone) merged.set(hole.hole, hole);
  for (const hole of server) merged.set(hole.hole, hole);
  for (const save of pending) merged.set(save.hole, save.shots);
  return [...merged.values()].sort(byHole);
}

/**
 * Which requests a round's GPS scoring makes when it opens (scaling rule: never ask needlessly).
 * - The course answered "not GPS-ready" earlier this app session: nothing (off).
 * - Otherwise ask for the course. The round's markers and shots only once the course is known ready: now when it is
 *   saved on the phone, else after the course answer comes back ready.
 */
export function gpsRequestPlan({ hasSavedCourse, knownNotReady }: { hasSavedCourse: boolean; knownNotReady: boolean }): { fetchCourse: boolean; fetchRoundNow: boolean } {
  if (knownNotReady) return { fetchCourse: false, fetchRoundNow: false };
  return { fetchCourse: true, fetchRoundNow: hasSavedCourse };
}

/** The fresh download should replace what is saved: nothing saved, or the shapes changed. */
export function courseIsStale(saved: { version: string } | null, fresh: { version: string }): boolean {
  return saved === null || saved.version !== fresh.version;
}

/**
 * What to draw after the course download answers. `reply.course` is the parsed course from a 2xx reply (null otherwise).
 * - a course: use it; `save` when it differs from the saved one.
 * - 409 (not GPS-ready) or 401 (signed out): off.
 * - 404 (a library outage reads the same), 5xx, no connection (0): keep the saved course; off only when none is saved.
 */
export function courseAfterFetch(saved: GpsScoringCourse | null, reply: { status: number; course: GpsScoringCourse | null }): { use: GpsScoringCourse | null; save: boolean; off: boolean } {
  if (reply.course) return { use: reply.course, save: courseIsStale(saved, reply.course), off: false };
  if (reply.status === 409 || reply.status === 401) return { use: null, save: false, off: true };
  return { use: saved, save: false, off: saved === null };
}

/**
 * Should this course answer be remembered as "not GPS-ready" for the rest of the app session (so later rounds on it ask
 * nothing)? 409 (not GPS-ready) always. 404 (the library doesn't know this course) only when nothing is saved on the
 * phone: a phone with saved shapes keeps using them, and a 404 there may be a library outage.
 */
export function rememberNotReady(status: number, hasSavedCourse: boolean): boolean {
  return status === 409 || (status === 404 && !hasSavedCourse);
}

/** A course from the server or from the phone, checked enough to draw from. null = not one. */
export function parseCourse(raw: unknown): GpsScoringCourse | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.ref !== "string" || typeof raw.name !== "string" || typeof raw.version !== "string" || !Array.isArray(raw.holes)) return null;
  return raw as unknown as GpsScoringCourse;
}

/** A saved course's stored text as a course. null = nothing saved or not a course. */
export function courseFromSaved(text: string | null): GpsScoringCourse | null {
  if (text === null) return null;
  try { return parseCourse(JSON.parse(text)); } catch { return null; }
}

/** A round's stored text as holes and pending saves. Anything broken is dropped. */
export function shotsFromSaved(text: string | null): { holes: HoleShots[]; pending: PendingSave[] } {
  let raw: unknown = null;
  try { raw = text === null ? null : JSON.parse(text); } catch { raw = null; }
  if (!isRecord(raw)) return { holes: [], pending: [] };
  const holes = Array.isArray(raw.holes) ? raw.holes.map(parseHoleShots).filter((h): h is HoleShots => h !== null) : [];
  const pending: PendingSave[] = [];
  for (const entry of Array.isArray(raw.pending) ? raw.pending : []) {
    const shots = isRecord(entry) ? parseHoleShots(entry.shots) : null;
    if (shots) pending.push({ hole: shots.hole, shots });
  }
  return { holes, pending };
}

/** A marker from the server, checked enough to use. null = not one. */
export function parseMarker(raw: unknown): HoleMarker | null {
  if (!isRecord(raw) || !isRecord(raw.point)) return null;
  if (typeof raw.id !== "string" || typeof raw.hole !== "number" || (raw.kind !== "tee" && raw.kind !== "pin") || typeof raw.revision !== "number") return null;
  if (typeof raw.point.lat !== "number" || typeof raw.point.lng !== "number" || typeof raw.shared !== "boolean") return null;
  return raw as unknown as HoleMarker;
}

export async function readCourse(ref: string): Promise<GpsScoringCourse | null> {
  try { return courseFromSaved(await AsyncStorage.getItem(courseKey(ref))); } catch { return null; }
}

export async function saveCourse(course: GpsScoringCourse): Promise<void> {
  try { await AsyncStorage.setItem(courseKey(course.ref), JSON.stringify(course)); } catch { /* downloaded again next time */ }
}

/** A round's shots from a device store. null = the read itself failed (not the same as nothing saved: don't write over it). */
export async function readRoundShotsFrom(device: { getItem(key: string): Promise<string | null> }, roundKey: string): Promise<{ holes: HoleShots[]; pending: PendingSave[] } | null> {
  let text: string | null;
  try { text = await device.getItem(shotsKey(roundKey)); } catch { return null; }
  return shotsFromSaved(text);
}

/** null = the phone couldn't be read. */
export const readRoundShots = (roundKey: string) => readRoundShotsFrom(AsyncStorage, roundKey);

// One write at a time, so an older save can never land after a newer one.
const writeShots = serializedWrites<{ roundKey: string; value: { holes: HoleShots[]; pending: PendingSave[] } | null }>(async ({ roundKey, value }) => {
  if (value) await AsyncStorage.setItem(shotsKey(roundKey), JSON.stringify(value));
  else await AsyncStorage.removeItem(shotsKey(roundKey));
});

/** null = forget this round's shots on the phone (its drafts too). */
export async function saveRoundShots(roundKey: string, value: { holes: HoleShots[]; pending: PendingSave[] } | null): Promise<void> {
  try { await writeShots({ roundKey, value }); } catch { /* kept in memory; the next save tries again */ }
  if (value === null) await saveDrafts(roundKey, null);
}

/** A round's drafts from a device store. A failed read is no drafts. */
export async function readDraftsFrom(device: { getItem(key: string): Promise<string | null> }, roundKey: string): Promise<HoleDrafts> {
  try { return draftsFromSaved(await device.getItem(draftsKey(roundKey))); } catch { return {}; }
}

export const readDrafts = (roundKey: string) => readDraftsFrom(AsyncStorage, roundKey);

const writeDrafts = serializedWrites<{ roundKey: string; value: HoleDrafts | null }>(async ({ roundKey, value }) => {
  if (value && Object.keys(value).length > 0) await AsyncStorage.setItem(draftsKey(roundKey), JSON.stringify(value));
  else await AsyncStorage.removeItem(draftsKey(roundKey));
});

/** null (or none left) = forget this round's drafts on the phone. */
export async function saveDrafts(roundKey: string, value: HoleDrafts | null): Promise<void> {
  try { await writeDrafts({ roundKey, value }); } catch { /* kept in memory; the next draft save tries again */ }
}
