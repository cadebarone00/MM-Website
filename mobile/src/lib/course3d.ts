/** Which courses have 3D holes (Scout In 3D). The list is a file on our website, so a new course needs no app update. */
export const COURSE_3D_LIST = "/course-3d/courses.json";

/** The 3D folder for a course ("pete-dye"), or null when it has none. `ref` is the search's course ref ("maroon:<id>"). */
export function course3dFolder(list: unknown, ref: string): string | null {
  if (!list || typeof list !== "object" || Array.isArray(list)) return null;
  const id = ref.replace(/^maroon:/, "");
  const folder = Object.hasOwn(list, id) ? (list as Record<string, unknown>)[id] : null;
  return typeof folder === "string" && /^[a-z0-9-]+$/.test(folder) ? folder : null;
}

/** The viewer page for one course (opened in a web window). */
export const course3dPath = (folder: string, hole = 1) => `/course-3d/viewer.html?course=${folder}&hole=${hole}`;

export type Viewer3dMessage = { state: "loading" | "ready" | "failed"; hole: number };
/** What the viewer page says to the app; anything else is ignored. */
export function viewer3dMessage(text: string): Viewer3dMessage | null {
  try {
    const value = JSON.parse(text) as Partial<Viewer3dMessage> | null;
    return value && (value.state === "loading" || value.state === "ready" || value.state === "failed") && typeof value.hole === "number" ? { state: value.state, hole: value.hole } : null;
  } catch { return null; }
}
