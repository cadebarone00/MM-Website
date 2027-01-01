import "server-only";
import type { CourseView } from "./golfGps/courseMap/courseView";
import { buildCourseView } from "./golfGps/courseMap/courseView";
import { getCourseMapStore } from "./golfGps/courseMap/courseMapServer";
import { getCourseLibrary } from "./golfGps/repository/courseLibrary";
import type { TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import { COURSES_3D } from "./tripGpsServer";
import { loadWatchShots } from "./watchShotsServer";

/** What the TV needs to stand a course up in 3D: its drawn holes and the saved tournament layout (the grandstands). */
export interface WatchCourse { folder: string; view: CourseView; layout: TournamentSetup | null }

const SHARED_MS = 5 * 60_000;
const shared = new Map<string, { at: number; load: Promise<WatchCourse | null> }>();

/** The course a watch code's shots are being played on; null = nothing to show in 3D. */
export async function loadWatchCourse(code: string): Promise<WatchCourse | null> {
  const shots = await loadWatchShots(code);
  if (!shots || shots === "missing") return null;
  const id = Object.entries(COURSES_3D as Record<string, string>).find(([, folder]) => folder === shots.course)?.[0];
  if (!id) return null;
  const kept = shared.get(id);
  if (kept && Date.now() - kept.at < SHARED_MS) return kept.load;
  const load = readCourse(id, shots.course).catch((e) => { console.error("watch course failed:", e instanceof Error ? e.message : e); shared.delete(id); return null; });
  shared.set(id, { at: Date.now(), load });
  return load;
}

async function readCourse(id: string, folder: string): Promise<WatchCourse | null> {
  const course = (await getCourseLibrary().getCourseById(id))?.course, store = getCourseMapStore();
  if (!course) return null;
  const [state, layout] = await Promise.all([store.load(id), store.loadTournament(id).catch(() => null)]);
  return { folder, view: buildCourseView(course, state), layout };
}
