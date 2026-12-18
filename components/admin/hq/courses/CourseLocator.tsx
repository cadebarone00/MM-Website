"use client";

import { useState, type FormEvent } from "react";
import { MapPin, Search } from "lucide-react";
import type { MapPlace } from "@/lib/platform/golfGps/courseMap/adminApi";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { courseApi } from "./courseApi";

/**
 * Shown when we don't know where a course is yet (courses from our own scorecard files come without a location):
 * look it up by name and pick the right result, so the map can open on it. The lookup is OpenStreetMap's search.
 */
export function CourseLocator({ view, reload }: { view: CourseView; reload: () => Promise<void> }) {
  const [text, setText] = useState([view.name, view.city, view.state].filter(Boolean).join(", "));
  const [places, setPlaces] = useState<MapPlace[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setMessage(""); setPlaces(null);
    try {
      setPlaces((await courseApi<{ places: MapPlace[] }>(`/${view.id}/places?q=${encodeURIComponent(text.trim())}`)).places);
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  };
  const choose = async (place: MapPlace) => {
    setBusy(true); setMessage("");
    try {
      await courseApi(`/${view.id}/location`, { method: "PUT", body: { lat: place.lat, lng: place.lng } });
      await reload();
    } catch (e) {
      setMessage((e as Error).message);
      setBusy(false);
    }
  };

  return <section className={c.locator} aria-label="Find this course on the map">
    <h2><MapPin size={15} />Where is this course?</h2>
    <p>We have its scorecard but not its spot on the map. Type its name or street address, pick the right one, and the map will open on it.</p>
    <form className={c.locatorForm} onSubmit={search}>
      <input className={c.textBox} value={text} onChange={(event) => setText(event.target.value)} aria-label="Course name and town" />
      <button className={s.button} type="submit" disabled={busy || text.trim().length < 3}><Search size={14} />{busy ? "Looking" : "Look up"}</button>
    </form>
    {message && <p className={s.toast} role="alert">{message}</p>}
    {places && !places.length && <p className={c.hint}>Nothing found. Try just the club&apos;s name and town, for example &quot;Mission Hills Country Club, Rancho Mirage&quot;.</p>}
    {places && places.length > 0 && <ul className={c.places}>{places.map((place) => <li key={`${place.lat},${place.lng}`}>
      <button onClick={() => void choose(place)} disabled={busy}>{place.label}</button>
    </li>)}</ul>}
    <small>Place search © OpenStreetMap contributors.</small>
  </section>;
}
