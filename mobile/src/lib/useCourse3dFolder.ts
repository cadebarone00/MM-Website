import { useEffect, useState } from "react";
import { assetUrl } from "./api.ts";
import { COURSE_3D_LIST, course3dFolder } from "./course3d.ts";

/** The website's list of courses with 3D holes: asked once, then kept for the app session (a failed ask tries again next time). */
let list: Promise<unknown> | null = null;
function course3dList(): Promise<unknown> {
  list ??= fetch(assetUrl(COURSE_3D_LIST))
    .then((reply) => (reply.ok ? reply.json() : Promise.reject(new Error(String(reply.status)))))
    .catch(() => { list = null; return null; });
  return list;
}

/** The whole list (null while unknown): which rounds GPS Scoring can cover (lib/platform/tripGpsRounds.ts). */
export function useCourse3dList(): unknown {
  const [value, setValue] = useState<unknown>(null);
  useEffect(() => { let live = true; void course3dList().then((next) => { if (live) setValue(next); }); return () => { live = false; }; }, []);
  return value;
}

/** A course's 3D folder ("pete-dye") for the scorecard's GPS button, or null while unknown or when it has no 3D holes. */
export function useCourse3dFolder(ref: string | null): string | null {
  const [folder, setFolder] = useState<string | null>(null);
  useEffect(() => {
    setFolder(null);
    if (!ref) return;
    let live = true;
    void course3dList().then((value) => { if (live) setFolder(course3dFolder(value, ref)); });
    return () => { live = false; };
  }, [ref]);
  return folder;
}
