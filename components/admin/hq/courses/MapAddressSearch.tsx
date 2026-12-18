"use client";

import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import type { MapPlace } from "@/lib/platform/golfGps/courseMap/adminApi";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { courseApi } from "./courseApi";

/**
 * HQ → Courses → map (owner 2026-12-17): type an address or place, pick the match, and the map flies there. It only
 * moves the map; nothing is saved. Same OpenStreetMap lookup as the "Where is this course?" box.
 */
export function MapAddressSearch({ courseId, onGo }: { courseId: string; onGo: (place: MapPlace) => void }) {
  const [text, setText] = useState("");
  const [places, setPlaces] = useState<MapPlace[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setMessage(""); setPlaces(null);
    try {
      const found = (await courseApi<{ places: MapPlace[] }>(`/${courseId}/places?q=${encodeURIComponent(text.trim())}`)).places;
      // One clear match: go straight there.
      if (found.length === 1) { onGo(found[0]); setPlaces(null); } else setPlaces(found);
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  };

  return <div className={c.addressSearch}>
    <form className={c.locatorForm} onSubmit={search} role="search" aria-label="Go to an address on the map">
      <input className={c.textBox} value={text} onChange={(event) => setText(event.target.value)} placeholder="Go to an address" aria-label="Address" />
      <button className={s.button} type="submit" disabled={busy || text.trim().length < 3}><Search size={14} />{busy ? "Looking" : "Go"}</button>
    </form>
    {message && <p className={s.toast} role="alert">{message}</p>}
    {places && !places.length && <p className={c.hint}>Nothing found. Try the street and town, for example &quot;1 Carolina Vista Dr, Pinehurst NC&quot;.</p>}
    {places && places.length > 0 && <ul className={c.places}>{places.map((place) => <li key={`${place.lat},${place.lng}`}>
      <button onClick={() => { onGo(place); setPlaces(null); }}>{place.label}</button>
    </li>)}</ul>}
  </div>;
}
