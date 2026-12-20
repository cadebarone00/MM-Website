"use client";

import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import { cityState } from "@/lib/data/usStates";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import hq from "@/components/admin/hq/hq.module.css";
import cs from "@/components/admin/hq/courses/courses.module.css";
import s from "./tripSchedule.module.css";

/** A search result's place line, "Pebble Beach, CA" (the app's coursePlace). */
export const hitPlace = (hit: Pick<CourseHit, "city" | "state">) => cityState(hit.city, hit.state);

/**
 * Golf Schedule → a round → its course: search GET /api/courses/search (on the button or Enter only, like HQ's Add course,
 * since GolfCourseAPI's plan counts lookups) and pick one result.
 */
export function CoursePicker({ onPick, disabled }: { onPick: (hit: CourseHit) => void; disabled?: boolean }) {
  const [text, setText] = useState("");
  const [hits, setHits] = useState<CourseHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const q = text.trim();
    if (q.length < 2) { setMessage("Type at least 2 letters."); return; }
    setSearching(true); setMessage(""); setHits(null);
    try {
      const response = await fetch(`/api/courses/search?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const data = await response.json().catch(() => null) as { ok?: boolean; courses?: CourseHit[] } | null;
      if (!data?.ok || !Array.isArray(data.courses)) setMessage("Couldn't search. Try again.");
      else setHits(data.courses);
    } catch {
      setMessage("Couldn't search. Try again.");
    }
    setSearching(false);
  };

  return <div className={s.picker}>
    <form className={`${hq.filters} ${s.search}`} onSubmit={search} role="search">
      <input className={hq.filterInput} value={text} onChange={(event) => setText(event.target.value)} placeholder="Course name"
        aria-label="Course name" disabled={disabled} />
      <button className={hq.button} type="submit" disabled={disabled || searching}><Search size={14} aria-hidden />{searching ? "Searching" : "Search"}</button>
    </form>
    {message && <p className={s.pickerNote} role="status">{message}</p>}
    {hits && !hits.length && <p className={s.pickerNote} role="status">No courses found.</p>}
    {hits && hits.length > 0 && <ul className={`${cs.hits} ${s.hits}`} aria-label="Courses found">{hits.map((hit) => <li key={hit.ref}>
      <button type="button" onClick={() => onPick(hit)} disabled={disabled}><strong>{courseDisplayName(hit.name)}</strong><small>{hitPlace(hit) || "Location unknown"}</small></button>
    </li>)}</ul>}
  </div>;
}
