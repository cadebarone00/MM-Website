"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Hash, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { tapInPath } from "@/lib/platform/tapIn";
import { WebsiteBrand } from "@/components/marketing/WebsiteBrand";
import { LIVE_TRIP_MOCKS, type LiveTripCount } from "@/lib/website/liveTripMocks";
import { LIVE_SECTIONS, liveEventDetail, liveSection, type LiveEvent, type LiveSection } from "@/lib/platform/liveDirectory";
import styles from "./MaroonLiveDirectory.module.css";

/**
 * The Maroon Live directory (project_specs.md, "Feature: The Maroon Live", Step 2): every Public trip, tournament and league,
 * in Live / Upcoming / Past, searchable; each opens its live page. Same screen on the website (/tap-in) and in the app
 * (Golf Trips → The Maroon Live). `sampleCount`: the dev website preview's fictional entries (nothing loaded).
 * `sample` (the dev simulator): these events instead of loading, or "unavailable" for the not-set-up message.
 * `surface="site"` (owner 2026-12-12): Balata Live on the website, inside the website's top bar (WebsiteShell), in Balata green;
 * The Maroon's own events show as maroon cards.
 */
export function MaroonLiveDirectory({ sampleCount, sample, surface = "website" }: { sampleCount?: LiveTripCount; sample?: LiveEvent[] | "unavailable"; surface?: "app" | "website" | "site" }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const [idText, setIdText] = useState("");
  const [idProblem, setIdProblem] = useState(false);
  const [events, setEvents] = useState<LiveEvent[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** The Live / Upcoming / Past pill; null = the first one with something in it. */
  const [picked, setPicked] = useState<LiveSection | null>(null);
  useEffect(() => {
    if (sampleCount !== undefined) return;
    if (sample !== undefined) {
      const words = query.trim().toLowerCase();
      const timer = window.setTimeout(() => {
        if (sample === "unavailable") { setProblem("The Maroon Live isn't available right now."); return; }
        setEvents(sample.filter((e) => !words || `${e.name} ${e.course ?? ""}`.toLowerCase().includes(words))); setProblem(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let current = true;
    const timer = window.setTimeout(() => {
      fetch(`/api/live?q=${encodeURIComponent(query.trim())}`).then((r) => r.json() as Promise<{ ok: boolean; events?: LiveEvent[] }>)
        .then((reply) => { if (!current) return; if (reply.ok) { setEvents(reply.events ?? []); setProblem(null); } else setProblem("The Maroon Live isn't available right now."); })
        .catch(() => { if (current) setProblem("No connection. Try again when you're back online."); });
    }, query ? 250 : 0);
    return () => { current = false; window.clearTimeout(timer); };
  }, [query, sampleCount, sample]);

  const today = new Date().toLocaleDateString("en-CA");
  const sections = events && LIVE_SECTIONS.map((name) => ({ name, events: events.filter((event) => liveSection(event, today) === name) }));
  const shown = sections && (sections.find((s) => s.name === picked) ?? sections.find((s) => s.events.length) ?? sections[0]);
  const samples = sampleCount !== undefined ? LIVE_TRIP_MOCKS.slice(0, sampleCount) : null;

  const site = surface === "site";
  return <main className={`${styles.page} ${surface === "app" ? styles.appPage : ""} ${site ? styles.sitePage : ""}`}>
    {site ? null : surface === "app" ? <header className={styles.appHeader}>
      <Link href="/golf-trips" className={styles.appBack} aria-label="Back to Golf Trips"><ChevronLeft size={24} aria-hidden="true" /></Link>
      <h1 id="maroon-live-title">The Maroon Live</h1>
    </header> : <header className={styles.header}><WebsiteBrand href="/website" /><Link href="/website" className={styles.back}>Back to website</Link></header>}
    <section className={styles.directory} aria-labelledby="maroon-live-title">
      {surface !== "app" && <h1 id="maroon-live-title" className={styles.title}>{site ? "Balata Live" : "The Maroon Live"}</h1>}
      {samples ? <>
        <div className={styles.listHeading}><h2>Trips going on</h2><span>{samples.length} {samples.length === 1 ? "trip" : "trips"}</span></div>
        {samples.length ? <ul className={styles.list} aria-label="Trips going on">
          {samples.map(trip => <li className={styles.trip} key={trip.id}><h3>{trip.name}</h3><p>{trip.location}</p></li>)}
        </ul> : <Empty />}
      </> : <>
        <div className={styles.searchRow}>
          <label className={styles.search}><Search size={16} aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" aria-label="Search trips, tournaments and leagues by name" maxLength={80} />
          </label>
          {/* Second way to search: the event's Balata ID (its Live code) goes straight to its Live page. */}
          <form className={`${styles.search} ${styles.idSearch}`} onSubmit={(e) => { e.preventDefault(); const path = tapInPath(idText); if (path) router.push(path); else setIdProblem(true); }}>
            <Hash size={16} aria-hidden="true" />
            <input value={idText} onChange={(e) => { setIdText(e.target.value); setIdProblem(false); }} placeholder="Balata ID" aria-label="Search by Balata ID" maxLength={12} autoCapitalize="characters" autoComplete="off" />
            <button type="submit">Go</button>
          </form>
        </div>
        {idProblem && <p className={styles.notice} role="alert">That Balata ID wasn’t found. Check it and try again.</p>}
        {problem ? <p className={styles.notice} role="alert">{problem}</p>
          : !sections ? <p className={styles.notice}>Loading…</p>
          : !events?.length ? (query.trim() ? <div className={styles.empty}><h3>Nothing matches “{query.trim()}”</h3><p>Try another name or course.</p></div> : <Empty />)
          : shown && <>
            {/* Live · Upcoming · Past in the app's pill (the Team / Indi switch): the picked one gets a short glowing gold line. */}
            <div className={styles.pills} role="tablist" aria-label="When">
              {sections!.map((section) => <button key={section.name} type="button" role="tab" aria-selected={shown.name === section.name}
                className={styles.pill} onClick={() => setPicked(section.name)}>{section.name}<span className={styles.pillCount}>{section.events.length}</span></button>)}
            </div>
            {shown.events.length ? <ul className={styles.list} aria-label={shown.name}>
              {shown.events.map((event) => <li key={`${event.kind}-${event.name}-${event.href}`} className={styles.trip}>
                <Link href={event.href} prefetch={false} className={styles.eventLink}>
                  <h3>{event.name}{shown.name === "Live" && <span className={styles.livePill}>Live</span>}</h3><p>{liveEventDetail(event)}</p>{dateRange(event.firstDate, event.lastDate) && <small className={styles.dates}>{dateRange(event.firstDate, event.lastDate)}</small>}
                </Link>
              </li>)}
            </ul> : <div className={styles.empty}><h3>{shown.name === "Live" ? "Nothing live right now" : shown.name === "Upcoming" ? "Nothing coming up yet" : "Nothing finished yet"}</h3></div>}
          </>}
      </>}
    </section>
  </main>;
}

function Empty() {
  return <div className={styles.empty}><h3>Nothing live right now</h3><p>Public trips, tournaments and leagues show here. Check back soon.</p></div>;
}

/** "Nov 20 – 23, 2026" / "Nov 28 – Dec 1, 2026" / "Nov 20, 2026"; empty when the dates are unknown. */
function dateRange(first: string | null | undefined, last: string | null | undefined): string {
  const parse = (d: string | null | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? ""); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null; };
  const a = parse(first), b = parse(last) ?? a;
  if (!a || !b) return "";
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  if (a.getTime() === b.getTime()) return `${month(a)} ${a.getDate()}, ${a.getFullYear()}`;
  if (a.getFullYear() !== b.getFullYear()) return `${month(a)} ${a.getDate()}, ${a.getFullYear()} – ${month(b)} ${b.getDate()}, ${b.getFullYear()}`;
  return a.getMonth() === b.getMonth() ? `${month(a)} ${a.getDate()} – ${b.getDate()}, ${a.getFullYear()}` : `${month(a)} ${a.getDate()} – ${month(b)} ${b.getDate()}, ${a.getFullYear()}`;
}
