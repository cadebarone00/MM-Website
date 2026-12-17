"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";
import l from "./locations.module.css";
import { locationApi } from "./locationApi";

type Row = { slug: string; name: string; region: string | null; active: boolean; photos: number; livePhotos: number; hasCover: boolean; courses: number };
type Board = { setUp: boolean; locations: Row[] };

export function CoursesTabs({ current }: { current: "courses" | "locations" }) {
  return <nav className={l.tabsNav} aria-label="Courses sections">
    <Link href="/admin/hq/courses" aria-current={current === "courses" ? "page" : undefined}>Courses</Link>
    <Link href="/admin/hq/courses/locations" aria-current={current === "locations" ? "page" : undefined}>Locations</Link>
  </nav>;
}

/** HQ → Courses → Locations: every golf trip place, with what it has and what it still needs (spec "Balata Locations library"). */
export function LocationsBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => { locationApi<Board>("").then(setBoard).catch((e: Error) => setError(e.message)); }, []);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (board?.locations ?? []).filter((r) => !q || r.name.toLowerCase().includes(q) || (r.region ?? "").toLowerCase().includes(q));
  }, [board, query]);

  const header = <PageHeader eyebrow="Course library" title="Locations" description="Every golf trip place we cover: its photos, courses and (soon) recommendations, articles, reviews and sponsors." />;
  if (error && !board) return <>{header}<CoursesTabs current="locations" /><p className={l.error} role="alert">{error}</p></>;
  if (!board) return <HqLoading />;
  const needCover = board.locations.filter((r) => r.active && !r.hasCover).length;
  return <>
    {header}
    <CoursesTabs current="locations" />
    {!board.setUp && <p className={l.note} role="status">Photos aren&apos;t set up yet: run supabase/golf_destinations.sql, then supabase/locations.sql, in the Supabase SQL Editor.</p>}
    <Panel title={`${board.locations.length} locations`} subtitle={needCover ? `${needCover} need a cover photo before players see them.` : "Every location that's On has a cover photo."}>
      <div className={l.toolbar}><input className={l.search} type="text" placeholder="Search places" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search places" /></div>
      {!shown.length ? <EmptyState title={board.locations.length ? "No matches" : "No locations yet"} description={board.locations.length ? "Try another search." : "Run supabase/golf_destinations.sql to add the first 50."} />
        : <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th scope="col">Place</th><th scope="col">Status</th><th scope="col" className={s.numeric}>Photos (live)</th><th scope="col">Cover</th><th scope="col" className={s.numeric}>Courses</th></tr></thead>
          <tbody>{shown.map((r) => <tr key={r.slug}>
            <td><Link className={l.place} href={`/admin/hq/courses/locations/${r.slug}`}>{r.name}</Link>{r.region && <small>{r.region}</small>}</td>
            <td><Badge tone={r.active ? "green" : "neutral"}>{r.active ? "On" : "Off"}</Badge></td>
            <td className={s.numeric}>{r.photos} ({r.livePhotos})</td>
            <td>{r.hasCover ? <span className={l.ok}>✓</span> : <span className={l.missing}>Needs a cover</span>}</td>
            <td className={s.numeric}>{r.courses}</td>
          </tr>)}</tbody>
        </table></div>}
    </Panel>
  </>;
}
