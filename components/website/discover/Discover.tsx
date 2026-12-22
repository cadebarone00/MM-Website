"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Bookmark, CalendarDays, Check, ChevronDown, Compass, Flag, MapPin, Search, Trash2, X } from "lucide-react";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import type { CoursePreview } from "@/lib/platform/golfGps/coursePreview";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { DiscoverMap } from "./DiscoverMap";
import styles from "./Discover.module.css";

type Idea = CourseHit & { day: number | null; note: string };
type Plan = { id: string; day: number; title: string };
type Draft = { name: string; destination: string; days: number; ideas: Idea[]; plans: Plan[] };
const blank = (): Draft => ({ name: "My golf getaway", destination: "", days: 3, ideas: [], plans: [] });
const place = (c: Pick<CourseHit, "city" | "state">) => [c.city, c.state].filter(Boolean).join(", ");
const destinations = ["Pinehurst", "Scottsdale", "Myrtle Beach", "Palm Springs", "Pebble Beach", "Bandon"];
function readDraft(raw: string | null): Draft {
  try {
    const data = raw ? JSON.parse(raw) as Partial<Draft> : null;
    if (!data || !Array.isArray(data.ideas)) return blank();
    const ideas = data.ideas.filter((x): x is Idea => !!x && typeof x.ref === "string" && typeof x.name === "string").slice(0, 60).map(x => ({ ref: x.ref, name: x.name, city: typeof x.city === "string" ? x.city : null, state: typeof x.state === "string" ? x.state : null, par: typeof x.par === "number" ? x.par : null, latitude: typeof x.latitude === "number" ? x.latitude : null, longitude: typeof x.longitude === "number" ? x.longitude : null, day: Number.isInteger(x.day) && x.day! >= 1 && x.day! <= 14 ? x.day : null, note: typeof x.note === "string" ? x.note.slice(0, 300) : "" }));
    const plans = Array.isArray(data.plans) ? data.plans.filter((p): p is Plan => !!p && typeof p.id === "string" && typeof p.title === "string" && Number.isInteger(p.day) && p.day >= 1 && p.day <= 14).slice(0, 100).map(p => ({ id: p.id.slice(0, 100), day: p.day, title: p.title.slice(0, 160) })) : [];
    return { name: typeof data.name === "string" ? data.name.slice(0, 80) : blank().name, destination: typeof data.destination === "string" ? data.destination.slice(0, 80) : "", days: Number.isInteger(data.days) ? Math.max(1, Math.min(14, data.days!)) : 3, ideas, plans };
  } catch { return blank(); }
}

export function Discover({ storageKey }: { storageKey: string }) {
  const [draft, setDraft] = useState<Draft>(blank);
  const [ready, setReady] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [mode, setMode] = useState<"course" | "place">("place");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CourseHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [credit, setCredit] = useState("");
  const [selected, setSelected] = useState<CourseHit | null>(null);
  const [detail, setDetail] = useState<CoursePreview | null>(null);
  const [detailStatus, setDetailStatus] = useState<"idle" | "loading" | "error">("idle");
  const [view, setView] = useState<"explore" | "saved">("explore");
  const [planDay, setPlanDay] = useState<number | null>(null);
  const [planText, setPlanText] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const searchSequence = useRef(0);
  const key = `balata.discover.v1.${storageKey}`;
  // Browser storage is intentionally read after hydration so server and client first render match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setDraft(readDraft(window.localStorage.getItem(key))); } catch { setStorageFailed(true); } setReady(true); }, [key]);
  // Persist only after the matching account's local draft has been restored.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (ready) try { window.localStorage.setItem(key, JSON.stringify(draft)); } catch { setStorageFailed(true); } }, [draft, key, ready]);
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    // Reset the async detail view whenever a different course opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetail(null); setDetailStatus("loading");
    fetch(`/api/courses/${encodeURIComponent(selected.ref)}`, { signal: controller.signal, cache: "no-store" }).then(async r => {
      const data = await r.json() as { ok?: boolean; course?: CoursePreview };
      if (!r.ok || !data.ok || !data.course) throw new Error();
      setDetail(data.course); setDetailStatus("idle");
    }).catch(() => { if (!controller.signal.aborted) setDetailStatus("error"); });
    return () => controller.abort();
  }, [selected]);
  useEffect(() => { if (!selected) return; const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); }; window.addEventListener("keydown", onKey); return () => { window.removeEventListener("keydown", onKey); opener.current?.focus(); }; }, [selected]);
  function openCourse(course: CourseHit) { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setSelected(course); }
  async function search(term: string, kind: "course" | "place") {
    const q = term.trim();
    if (q.length < 2 || q.length > 80) { setMessage("Enter between 2 and 80 characters."); return; }
    const sequence = ++searchSequence.current;
    setMode(kind); setQuery(q); setSearching(true); setMessage(""); setResults(null); setCredit(""); setView("explore");
    if (kind === "place") setDraft(old => ({ ...old, destination: q }));
    try {
      const url = kind === "place" ? `/api/courses/discover?q=${encodeURIComponent(q)}` : `/api/courses/search?q=${encodeURIComponent(q)}`;
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json() as { ok?: boolean; courses?: CourseHit[]; attribution?: string };
      if (!response.ok || !data.ok || !Array.isArray(data.courses)) throw new Error();
      if (sequence === searchSequence.current) { setResults(data.courses); setCredit(data.attribution ?? ""); }
    } catch { if (sequence === searchSequence.current) setMessage("Search is unavailable right now. Please try again."); }
    finally { if (sequence === searchSequence.current) setSearching(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void search(query, mode); }
  const saved = (ref: string) => draft.ideas.some(idea => idea.ref === ref);
  function toggle(course: CourseHit) { setDraft(old => ({ ...old, ideas: saved(course.ref) ? old.ideas.filter(i => i.ref !== course.ref) : [...old.ideas, { ...course, day: null, note: "" }].slice(0, 60) })); }
  function update(ref: string, change: Partial<Idea>) { setDraft(old => ({ ...old, ideas: old.ideas.map(i => i.ref === ref ? { ...i, ...change } : i) })); }
  function addPlan(day: number) {
    const title = planText.trim();
    if (!title) return;
    setDraft(old => ({ ...old, plans: [...old.plans, { id: `${Date.now()}-${Math.random()}`, day, title }].slice(0, 100) }));
    setPlanText(""); setPlanDay(null);
  }
  async function copyPlan() {
    const lines = [draft.name.trim() || "My golf getaway", draft.destination.trim(), ...Array.from({ length: draft.days }, (_, i) => {
      const day = i + 1;
      const items = [...draft.ideas.filter(idea => idea.day === day).map(idea => [idea.name, place(idea), idea.note].filter(Boolean).join(" · ")), ...draft.plans.filter(plan => plan.day === day).map(plan => plan.title)];
      return items.length ? `Day ${day}\n${items.map(item => `  • ${item}`).join("\n")}` : "";
    }), draft.ideas.some(idea => !idea.day) ? `Saved for later\n${draft.ideas.filter(idea => !idea.day).map(idea => `  • ${idea.name}`).join("\n")}` : ""].filter(Boolean).join("\n\n");
    try { await navigator.clipboard.writeText(lines); setCopyStatus("Copied your trip ideas."); }
    catch { setCopyStatus("Couldn’t copy. Check your browser’s clipboard permission."); }
  }
  const shown = view === "saved" ? draft.ideas : results;
  return <div className={styles.page}>
    <header className={styles.hero}><div><p className={styles.eyebrow}>FIND YOUR NEXT GREAT ROUND</p><h1>Go somewhere good.</h1><p>Find the courses, imagine the days, and make the trip your own.</p></div><span className={styles.heroMark}><Compass size={44} strokeWidth={1} /></span></header>
    <div className={styles.layout}>
      <section className={styles.explore} aria-label="Explore golf courses">
        <div className={styles.heading}><div><p className={styles.eyebrow}>YOUR GOLF TRAVEL DESK</p><h2>Discover</h2></div><div className={styles.switcher}><button type="button" aria-pressed={view === "explore"} onClick={() => setView("explore")}>Explore</button><button type="button" aria-pressed={view === "saved"} onClick={() => setView("saved")}>Saved <span>{draft.ideas.length}</span></button></div></div>
        <div className={styles.searchBox}><div className={styles.searchModes} aria-label="Search type"><button type="button" aria-pressed={mode === "place"} onClick={() => setMode("place")}><MapPin size={15}/> Destination</button><button type="button" aria-pressed={mode === "course"} onClick={() => setMode("course")}><Flag size={15}/> Course name</button></div>
          <form onSubmit={submit} className={styles.search}><Search size={19} aria-hidden/><input value={query} onChange={e => setQuery(e.target.value)} maxLength={80} aria-label={mode === "place" ? "City or state" : "Course name"} placeholder={mode === "place" ? "Search a city or state" : "Search a golf course"}/><button disabled={searching} type="submit">{searching ? "Searching…" : "Search"}</button></form>
          <p className={styles.helper}>{mode === "place" ? "Discover courses by city or state from our course library." : "Search our library and course data provider by name."}</p>
        </div>
        {view === "explore" && results === null && !message && !searching && <div className={styles.starter}><p className={styles.eyebrow}>A LITTLE INSPIRATION</p><h3>Where have you always wanted to play?</h3><p>Pick a place or search for a course to start exploring. No dates or trip required.</p><div className={styles.destinations}>{destinations.map(name => <button key={name} type="button" onClick={() => void search(name, "place")}><MapPin size={14}/>{name}<ArrowUpRight size={14}/></button>)}</div></div>}
        {searching && <p role="status" className={styles.empty}>Looking for courses…</p>}{message && <p role="status" className={styles.empty}>{message}</p>}
        {shown && <><div className={styles.listHeading}><div><p className={styles.eyebrow}>{view === "saved" ? "YOUR SHORTLIST" : mode === "place" ? "COURSES IN THE LIBRARY" : "COURSE SEARCH"}</p><h3>{view === "saved" ? "Saved for later" : `Results for ${query}`}</h3></div><span>{shown.length} {shown.length === 1 ? "course" : "courses"}</span></div>
          {shown.some(course => typeof course.latitude === "number" && typeof course.longitude === "number") && <><div className={styles.mapHeader}><p>Courses with a known location</p><button type="button" aria-expanded={mapOpen} onClick={() => setMapOpen(open => !open)}>{mapOpen ? "Hide map" : "Show map"}</button></div>{mapOpen && <DiscoverMap courses={shown} onSelect={openCourse}/>}</>}
          {!shown.length ? <p className={styles.empty}>{view === "saved" ? "Save a course and it will be waiting here." : "No courses found. Try another city, state or course name."}</p> : <div className={styles.cards}>{shown.map(course => <article key={course.ref} className={styles.course}><div className={styles.courseIcon}><Flag size={19}/></div><button type="button" className={styles.courseMain} onClick={() => openCourse(course)}><strong>{courseDisplayName(course.name)}</strong><span><MapPin size={13}/>{place(course) || "Location unavailable"}</span><small>{course.par ? `Par ${course.par}` : "Course details"} <ArrowUpRight size={13}/></small></button><button type="button" className={styles.save} aria-label={`${saved(course.ref) ? "Remove" : "Save"} ${course.name}`} aria-pressed={saved(course.ref)} onClick={() => toggle(course)}>{saved(course.ref) ? <Check size={16}/> : <Bookmark size={16}/>}</button></article>)}</div>}{credit && view === "explore" && <p className={styles.credit}>{credit}</p>}</>}
      </section>
      <aside className={styles.plan} aria-label="Trip ideas"><div className={styles.heading}><div><p className={styles.eyebrow}>THE FUN PART</p><h2>Your trip ideas</h2></div><CalendarDays size={22}/></div><p className={styles.intro}>A little space to bring it all together. Dates can come later.</p>
        <label className={styles.label}>GIVE IT A NAME<input value={draft.name} maxLength={80} onChange={e => setDraft(old => ({ ...old, name: e.target.value }))}/></label>
        <label className={styles.label}>DESTINATION<input value={draft.destination} maxLength={80} placeholder="Where to?" onChange={e => setDraft(old => ({ ...old, destination: e.target.value }))}/></label>
        <div className={styles.planMeta}><span>YOUR ITINERARY</span><span>{draft.ideas.filter(i => i.day).length + draft.plans.length} planned</span></div>
        {!draft.ideas.length && !draft.plans.length && <div className={styles.planEmpty}><Flag size={26} strokeWidth={1}/><p>Your next great golf trip starts with an idea.</p><small>Save a course, then add it to a day.</small></div>}
        {Array.from({ length: draft.days }, (_, i) => i + 1).map(day => <div className={styles.day} key={day}><div className={styles.dayHead}><span>DAY {String(day).padStart(2, "0")}</span><small>{draft.ideas.some(i => i.day === day) || draft.plans.some(p => p.day === day) ? "Your plans" : "A day full of possibility"}</small></div>{draft.ideas.filter(i => i.day === day).map(idea => <div className={styles.planCourse} key={idea.ref}><Flag size={15}/><div><strong>{courseDisplayName(idea.name)}</strong><small>{place(idea)}</small><input aria-label={`Note for ${idea.name}`} placeholder="Add a note or tee time" maxLength={300} value={idea.note} onChange={e => update(idea.ref, { note: e.target.value })}/></div><button type="button" aria-label={`Remove ${idea.name} from day`} onClick={() => update(idea.ref, { day: null })}><X size={15}/></button></div>)}{draft.plans.filter(p => p.day === day).map(plan => <div className={styles.planCourse} key={plan.id}><MapPin size={15}/><div><strong>{plan.title}</strong></div><button type="button" aria-label={`Remove ${plan.title}`} onClick={() => setDraft(old => ({ ...old, plans: old.plans.filter(p => p.id !== plan.id) }))}><X size={15}/></button></div>)}{planDay === day ? <form className={styles.addPlanForm} onSubmit={e => { e.preventDefault(); addPlan(day); }}><input autoFocus aria-label={`Plan for day ${day}`} value={planText} maxLength={160} placeholder="Dinner, travel, a place…" onChange={e => setPlanText(e.target.value)}/><button type="submit">Add</button><button type="button" aria-label="Cancel" onClick={() => { setPlanDay(null); setPlanText(""); }}><X size={15}/></button></form> : <button type="button" className={styles.addPlan} onClick={() => { setPlanText(""); setPlanDay(day); }}>+ Add a plan</button>}</div>)}
        {draft.days < 14 && <button className={styles.addDay} type="button" onClick={() => setDraft(old => ({ ...old, days: old.days + 1 }))}>+ Add a day</button>}
        {draft.ideas.length > 0 && <div className={styles.shortlist}><div className={styles.planMeta}><span>SAVED COURSES</span><span>{draft.ideas.length}</span></div>{draft.ideas.map(idea => <div className={styles.savedRow} key={idea.ref}><div><strong>{courseDisplayName(idea.name)}</strong><small>{place(idea) || "Location unavailable"}</small></div><label><span className={styles.srOnly}>Assign {idea.name} to a day</span><select value={idea.day ?? ""} onChange={e => update(idea.ref, { day: e.target.value ? Number(e.target.value) : null })}><option value="">Add to day</option>{Array.from({ length: draft.days }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}</select><ChevronDown size={13}/></label><button type="button" aria-label={`Remove ${idea.name} from saved courses`} onClick={() => toggle(idea)}><Trash2 size={15}/></button></div>)}</div>}
        <p className={styles.privacy}>{storageFailed ? "Could not save to this browser. Your changes may be lost when you leave." : "Saved on this browser · other people using it may see these ideas."}</p>
        <button className={styles.addDay} type="button" onClick={() => void copyPlan()}>Copy trip ideas</button>{copyStatus && <p className={styles.privacy} role="status">{copyStatus}</p>}
        <p className={styles.planFoot}>When you’re ready, use these ideas when you create a trip in the app.</p>
      </aside>
    </div>
    {selected && <div className={styles.overlay} onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="course-details-title" onKeyDown={e => {
      if (e.key !== "Tab") return;
      const focusable = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], summary, input, select, textarea")).filter(el => el.getClientRects().length > 0);
      if (!focusable.length) return;
      if (e.shiftKey && document.activeElement === focusable[0]) { e.preventDefault(); focusable[focusable.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === focusable[focusable.length - 1]) { e.preventDefault(); focusable[0].focus(); }
    }}><div className={styles.dialogTop}><p className={styles.eyebrow}>THE COURSE</p><button type="button" autoFocus aria-label="Close course details" onClick={() => setSelected(null)}><X size={20}/></button></div><h2 id="course-details-title">{courseDisplayName(selected.name)}</h2><p className={styles.detailPlace}><MapPin size={15}/>{place(selected) || "Location unavailable"}</p>{detailStatus === "loading" && <p role="status">Loading course details…</p>}{detailStatus === "error" && <p role="status">Course details are unavailable right now.</p>}{detail && <><div className={styles.detailStats}><div><span>HOLES</span><strong>{detail.holeCount ?? "—"}</strong></div><div><span>PAR</span><strong>{selected.par ?? (detail.scorecard?.length === 18 ? detail.scorecard.reduce((a,h)=>a+h.par,0) : "—")}</strong></div><div><span>TEES</span><strong>{detail.teeSets.length || "—"}</strong></div></div>{detail.teeSets.length > 0 && <><h3>Tee boxes</h3><div className={styles.tees}>{detail.teeSets.map((tee, i) => <div key={`${tee.name}-${i}`}><span>{tee.name}</span><strong>{tee.totalYards ? `${tee.totalYards.toLocaleString()} yds` : "—"}</strong></div>)}</div></>}{detail.scorecard?.length ? <details className={styles.scorecard}><summary>View scorecard</summary><div><table><tbody><tr><th>Hole</th>{detail.scorecard.map(h=><th key={h.number}>{h.number}</th>)}</tr><tr><th>Par</th>{detail.scorecard.map(h=><td key={h.number}>{h.par}</td>)}</tr></tbody></table></div></details> : null}{detail.attribution && <p className={styles.credit}>{detail.attribution}</p>}</>}
        <button className={styles.detailSave} type="button" onClick={() => toggle(selected)}>{saved(selected.ref) ? <><Check size={16}/> Saved to your trip ideas</> : <><Bookmark size={16}/> Save to trip ideas</>}</button><a className={styles.mapLink} target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selected.name} ${place(selected)}`)}`}>Find on Google Maps <ArrowUpRight size={14}/></a>
      </section></div>}
  </div>;
}
