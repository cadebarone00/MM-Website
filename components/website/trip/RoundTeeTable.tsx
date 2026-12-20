"use client";

import hq from "@/components/admin/hq/hq.module.css";
import s from "./tripSchedule.module.css";
import { Dash, TeeDot, showYards } from "./tripParts";

/** One tee box of a course: total yards from GET /api/courses/<ref>, rating and slope from GET /api/rounds/course/<ref>. */
export type TeeRow = { name: string; yards: number | null; rating: number | null; slope: number | null };
/** A course's tee boxes and its 18 pars (sorted by hole), or null pars when the scorecard isn't 18 holes. */
export type CourseTees = { status: "loading" } | { status: "ready"; tees: TeeRow[]; pars: number[] | null } | { status: "failed" };

type Preview = { course?: { teeSets?: { name: string; totalYards?: number }[]; scorecard?: { number: number; par: number }[] } };
type Scoring = { course?: { tees?: { name: string; rating: number | null; slope: number | null }[] } };

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: "no-store" });
    return response.ok ? await response.json() as T : null;
  } catch {
    return null;
  }
}

/** Both lookups at once, as the app's round screen does (TripRoundScreen.loadCourse). Rating and slope may be missing. */
export async function fetchCourseTees(ref: string): Promise<CourseTees> {
  const [preview, scoring] = await Promise.all([
    getJson<Preview>(`/api/courses/${encodeURIComponent(ref)}`),
    getJson<Scoring>(`/api/rounds/course/${encodeURIComponent(ref)}`),
  ]);
  const course = preview?.course;
  if (!course) return { status: "failed" };
  const facts = new Map((scoring?.course?.tees ?? []).map((t) => [t.name, t]));
  const tees = (course.teeSets ?? []).filter((t) => t.name).map((t) => ({
    name: t.name, yards: t.totalYards ?? null, rating: facts.get(t.name)?.rating ?? null, slope: facts.get(t.name)?.slope ?? null,
  }));
  const holes = [...(course.scorecard ?? [])].sort((a, b) => a.number - b.number);
  return { status: "ready", tees, pars: holes.length === 18 ? holes.map((h) => h.par) : null };
}

/** The tee box picker: one row per tee set (dot, name, total yards, rating, slope) with a radio. */
/** `name` = this round's own radio group (several rounds' editors can be mounted at once). */
export function RoundTeeTable({ course, value, onChange, disabled, name }: { course: CourseTees; value: string | null; onChange: (tee: string) => void; disabled: boolean; name: string }) {
  if (course.status === "loading") return <p className={s.fieldNote}>Loading tee boxes…</p>;
  if (course.status === "failed") return <p className={s.fieldNote}>Couldn&apos;t load this course&apos;s tee boxes.</p>;
  if (!course.tees.length) return <p className={s.fieldNote}>This course has no tee boxes listed.</p>;
  return <div className={s.teeWrap}><table className={`${hq.table} ${s.tees}`}>
    <thead><tr>
      <th scope="col"><span className={s.hidden}>Pick</span></th><th scope="col">Tee</th>
      <th scope="col" className={hq.numeric}>Yards</th><th scope="col" className={hq.numeric}>Rating</th><th scope="col" className={hq.numeric}>Slope</th>
    </tr></thead>
    <tbody>{course.tees.map((tee) => <tr key={tee.name} data-picked={tee.name === value} onClick={disabled ? undefined : () => onChange(tee.name)}>
      <td><input type="radio" name={name} checked={tee.name === value} onChange={() => onChange(tee.name)} disabled={disabled} aria-label={`${tee.name} tees`} /></td>
      <td><TeeDot tee={tee.name} />{tee.name}</td>
      <td className={hq.numeric}>{tee.yards !== null ? showYards(tee.yards) : <Dash />}</td>
      <td className={hq.numeric}>{tee.rating !== null ? tee.rating.toFixed(1) : <Dash />}</td>
      <td className={hq.numeric}>{tee.slope ?? <Dash />}</td>
    </tr>)}</tbody>
  </table></div>;
}
