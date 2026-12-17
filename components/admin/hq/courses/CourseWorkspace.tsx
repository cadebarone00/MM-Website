"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { ChecklistItem, CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { HqLoading } from "../HqUi";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { ComingSoonTab } from "./ComingSoonTab";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";
import { CourseLocator } from "./CourseLocator";
import { KIND_LABELS } from "./courseLabels";
import { CourseMapEditor } from "./CourseMapEditor";
import { HoleGpsPreview } from "./HoleGpsPreview";
import { HoleSketch } from "./HoleSketch";
import { ScorecardTab } from "./ScorecardTab";

const TABS = [
  { key: "scorecard", label: "Scorecard", live: true },
  { key: "map", label: "Map", live: true },
  { key: "gps", label: "GPS preview", live: true },
  { key: "wrapped", label: "Wrapped", live: true },
  { key: "style", label: "Balata style", live: false },
  { key: "3d", label: "3D", live: false },
  { key: "shots", label: "Shots", live: false },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const SOURCE_LABELS = { osm: "OSM", balata: "Balata", auto: "auto" } as const;

/** One course in HQ: pick a hole, pick a layer tab, see what's mapped on the right. The hole and tab live in the address bar. */
export function CourseWorkspace({ courseId }: { courseId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [view, setView] = useState<CourseView | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(() => courseApi<{ course: CourseView }>(`/${courseId}`)
    .then(({ course }) => { setView(course); setError(""); })
    .catch((e: Error) => setError(e.message)), [courseId]);
  useEffect(() => { void reload(); }, [reload]);

  if (error && !view) return <><Crumbs /><p className={s.toast} role="alert">{error === "Not found." ? "That course isn't in the library." : error}</p></>;
  if (!view) return <HqLoading />;

  const requested = Number(params.get("hole"));
  const hole = view.holes.find((h) => h.number === requested) ?? view.holes[0];
  const tab: TabKey = TABS.find((t) => t.key === params.get("tab"))?.key ?? "map";
  const go = (next: { hole?: number; tab?: TabKey }) =>
    router.replace(`${pathname}?hole=${next.hole ?? hole?.number ?? 1}&tab=${next.tab ?? tab}`, { scroll: false });

  return <>
    <Crumbs course={view.name} hole={hole?.number} />
    <header className={c.courseHeader}>
      <div><h1 className={s.pageTitle}>{view.name}</h1><p className={s.description}>{[view.city, view.state].filter(Boolean).join(", ") || "Location unknown"}</p></div>
    </header>
    {!view.setUp && <p className={c.note} role="status">{NOT_SET_UP_NOTE} Until then you can look, but nothing you draw or fix can be saved.</p>}
    {error && <p className={s.toast} role="alert">{error}</p>}
    {view.setUp && !view.location && <CourseLocator view={view} reload={reload} />}
    {!hole ? <p className={c.note}>This course has no holes yet. Its scorecard didn&apos;t come with any.</p> : <>
      <nav className={c.holeStrip} aria-label="Holes">
        {view.holes.map((h) => <button key={h.number} className={c.holeButton} data-ready={h.gpsReady} aria-current={h.number === hole.number ? "true" : undefined}
          title={h.gpsReady ? `Hole ${h.number}: tee and green mapped` : `Hole ${h.number}: needs a tee and a green`} onClick={() => go({ hole: h.number })}>{h.number}</button>)}
      </nav>
      <div className={c.tabs} role="tablist">
        {TABS.map((t) => <button key={t.key} role="tab" aria-selected={t.key === tab} className={c.tab} data-live={t.live} onClick={() => go({ tab: t.key })}>
          <span>{t.label}</span><small>{t.live ? "Live" : "Coming soon"}</small>
        </button>)}
      </div>
      <div className={c.workspace}>
        <section className={c.stage} aria-label={TABS.find((t) => t.key === tab)!.label}>
          {tab === "scorecard" && <ScorecardTab view={view} hole={hole} reload={reload} />}
          {tab === "map" && <CourseMapEditor view={view} hole={hole} reload={reload} />}
          {tab === "gps" && <HoleGpsPreview view={view} hole={hole} onHole={(n) => go({ hole: n })} />}
          {tab === "wrapped" && <HoleSketch view={view} hole={hole} />}
          {(tab === "style" || tab === "3d" || tab === "shots") && <ComingSoonTab tab={tab} />}
        </section>
        <aside className={c.checklist} aria-label={`Hole ${hole.number} checklist`}>
          <h2>Hole {hole.number} checklist</h2>
          <ul>{hole.checklist.map((item) => <ChecklistRow key={item.kind} item={item} />)}</ul>
          {view.showsOsm && <p className={c.credit}>Shapes marked OSM are © OpenStreetMap contributors.</p>}
        </aside>
      </div>
    </>}
  </>;
}

function Crumbs({ course, hole }: { course?: string; hole?: number }) {
  return <nav className={c.crumbs} aria-label="Breadcrumb">
    <Link href="/admin/hq/courses">Courses</Link>
    {course && <><ChevronRight size={12} /><span>{course}</span></>}
    {hole && <><ChevronRight size={12} /><span>Hole {hole}</span></>}
  </nav>;
}

function ChecklistRow({ item }: { item: ChecklistItem }) {
  const done = item.count > 0;
  return <li className={c.checkRow} data-done={done} data-required={item.required}>
    <span className={c.mark} data-on={done} aria-hidden="true">{done ? "✓" : "✗"}</span>
    <span>{KIND_LABELS[item.kind]}{item.required && !done && <em> needed for GPS</em>}</span>
    {done && <small>{item.count > 1 ? `${item.count} ` : ""}({SOURCE_LABELS[item.source!]})</small>}
  </li>;
}
