"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import type { CoverageRow } from "@/lib/platform/golfGps/courseMap/courseView";
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";
import c from "./courses.module.css";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";

type Board = { courses: CoverageRow[]; setUp: boolean };
const place = (row: { city: string | null; state: string | null }) => [row.city, row.state].filter(Boolean).join(", ");

/** HQ → Courses: every library course with its three marks (Scorecard, Map, Wrapped), most played first. */
export function CoursesBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => {
    courseApi<Board>("").then(setBoard).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error && !board) return <><Header onAdd={() => setAdding(true)} /><p className={s.toast} role="alert">{error}</p></>;
  if (!board) return <HqLoading />;
  return <>
    <Header onAdd={() => setAdding(true)} />
    {!board.setUp && <p className={c.note} role="status">{NOT_SET_UP_NOTE} Until then, courses you add are saved but aren&apos;t listed here.</p>}
    {adding && <div className={c.addPanel}><AddCourse onClose={() => setAdding(false)} /></div>}
    <Panel title="Coverage board" subtitle="Most played first, so the top course is the next one worth mapping.">
      {!board.courses.length
        ? <EmptyState title="No courses yet" description="Add a course to start its scorecard, map and Wrapped picture." />
        : <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th scope="col">Course</th><th scope="col" className={s.numeric}>Player rounds</th><th scope="col">Scorecard</th><th scope="col">Map</th><th scope="col">Wrapped</th><th scope="col">3D</th></tr></thead>
          <tbody>{board.courses.map((row) => <tr key={row.id}>
            <td><Link className={c.courseLink} href={`/admin/hq/courses/${row.id}`}>{row.name}</Link>{place(row) && <small>{place(row)}</small>}</td>
            <td className={s.numeric}>{row.playerRounds}</td>
            <td><Mark on={row.scorecard} /></td>
            <td><span className={c.count} data-full={row.mappedHoles >= row.holeCount && row.holeCount > 0}>{row.mappedHoles}/{row.holeCount}</span></td>
            <td><Badge tone={row.wrapped ? "green" : "neutral"}>{row.wrapped ? "On" : "Off"}</Badge></td>
            <td><Badge tone="gold">Soon</Badge></td>
          </tr>)}</tbody>
        </table></div>}
    </Panel>
  </>;
}

function Header({ onAdd }: { onAdd: () => void }) {
  return <PageHeader eyebrow="Course library" title="Courses" description="Every course, three ways: its scorecard, its mapped shapes and its Wrapped picture."
    actions={<><Link className={s.button} href="/admin/hq/courses/locations">Locations</Link><button className={s.button} onClick={onAdd}><Plus size={14} />Add course</button></>} />;
}

const Mark = ({ on }: { on: boolean }) => <span className={c.mark} data-on={on} aria-label={on ? "Yes" : "No"}>{on ? "✓" : "✗"}</span>;

/**
 * Search (our library first, then GolfCourseAPI) and add the picked course. Searching only happens on the Search
 * button, never as you type: GolfCourseAPI's free plan allows 35 lookups a day.
 */
function AddCourse({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [hits, setHits] = useState<CourseHit[] | null>(null);
  const [busy, setBusy] = useState<"search" | "add" | null>(null);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 3) { setMessage("Type at least 3 letters."); return; }
    setBusy("search"); setMessage(""); setHits(null);
    try {
      const response = await fetch(`/api/courses/search?q=${encodeURIComponent(text.trim())}`, { cache: "no-store" });
      const data = await response.json().catch(() => null) as { ok?: boolean; courses?: CourseHit[]; code?: string } | null;
      if (!data?.ok) setMessage(data?.code === "busy" ? "GolfCourseAPI's daily limit is used up. Try tomorrow." : "Course search isn't available right now. Try again in a bit.");
      else setHits(data.courses ?? []);
    } catch {
      setMessage("Couldn't reach the server. Check your connection and try again.");
    }
    setBusy(null);
  };
  const add = async (hit: CourseHit) => {
    setBusy("add"); setMessage(`Adding ${hit.name}. This can take up to a minute.`);
    try {
      const { id } = await courseApi<{ id: string }>("", { method: "POST", body: { ref: hit.ref } });
      router.push(`/admin/hq/courses/${id}`);
    } catch (e) {
      setMessage((e as Error).message);
      setBusy(null);
    }
  };

  return <Panel title="Add a course" subtitle="Its scorecard comes from GolfCourseAPI and its shapes from OpenStreetMap, when they have them."
    action={<button className={s.iconButton} onClick={onClose} aria-label="Close"><X size={16} /></button>}>
    <form className={s.filters} onSubmit={search}>
      <input className={s.filterInput} value={text} onChange={(event) => setText(event.target.value)} placeholder="Course name" aria-label="Course name" autoFocus />
      <button className={s.button} type="submit" disabled={busy !== null}><Search size={14} />{busy === "search" ? "Searching" : "Search"}</button>
    </form>
    {message && <p className={c.inlineMessage} role="status">{message}</p>}
    {hits && !hits.length && <p className={c.inlineMessage}>No courses found. Try the name a different way.</p>}
    {hits && hits.length > 0 && <ul className={c.hits}>{hits.map((hit) => <li key={hit.ref}>
      <button onClick={() => add(hit)} disabled={busy !== null}><strong>{hit.name}</strong><small>{place(hit) || "Location unknown"}</small></button>
    </li>)}</ul>}
  </Panel>;
}
