"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { ChecklistItem, CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { kindName, type MapFeatureKind } from "@/lib/platform/golfGps/courseMap/features";
import type { TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import { sponsorArt } from "@/lib/courseKit/sponsors";
import { HqLoading } from "../HqUi";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { ComingSoonTab } from "./ComingSoonTab";
import { courseApi, NOT_SET_UP_NOTE } from "./courseApi";
import { CourseLocator } from "./CourseLocator";
import { KIND_LABELS } from "./courseLabels";
import { CourseMapEditor } from "./CourseMapEditor";
import { CourseRouting } from "./CourseRouting";
import { Kit3dTab, type TournamentState } from "./Kit3dTab";
import { GraphicsTab } from "./GraphicsTab";
import { HoleGpsPreview } from "./HoleGpsPreview";
import { HoleSketch } from "./HoleSketch";
import { ScorecardTab } from "./ScorecardTab";

const TABS = [
  { key: "route", label: "Mark holes", live: true },
  { key: "scorecard", label: "Scorecard", live: true },
  { key: "map", label: "Map", live: true },
  { key: "gps", label: "GPS preview", live: true },
  { key: "wrapped", label: "Wrapped", live: true },
  { key: "style", label: "Balata style", live: false },
  { key: "3d", label: "3D", live: true },
  { key: "graphics", label: "Graphics", live: true },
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
  /** The checklist row last clicked: the Map tab picks up that kind of shape so it can be edited. */
  const [focus, setFocus] = useState<{ kind: MapFeatureKind; n: number } | null>(null);

  /** The course's tournament layout (3D tab). Unsaved edits are kept here so they survive a visit to another tab. */
  const [tournament, setTournament] = useState<TournamentState>({ saved: null, setUp: true, draft: null, sponsors: [] });
  const onTournamentSaved = useCallback((saved: TournamentSetup) => setTournament((now) => ({ ...now, saved, draft: null })), []);
  const onTournamentDraft = useCallback((draft: TournamentSetup | null) => setTournament((now) => now.draft === draft ? now : { ...now, draft }), []);

  const reload = useCallback(() => courseApi<{ course: CourseView; tournament?: TournamentSetup | null; tournamentSetUp?: boolean; sponsors?: unknown[] }>(`/${courseId}`)
    .then(({ course, tournament: saved, tournamentSetUp, sponsors }) => {
      setView(course); setError("");
      // The sponsor list for the 3D builder's Sponsor choice. One that can't be used is simply left out.
      const usable = (Array.isArray(sponsors) ? sponsors : []).flatMap((raw) => { const art = sponsorArt(raw); return art ? [art] : []; });
      setTournament((now) => ({ ...now, saved: saved ?? null, setUp: tournamentSetUp !== false, sponsors: usable }));
    })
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
      {view.setUp && <GpsScoringSwitch view={view} courseId={courseId} reload={reload} />}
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
      {/* Map tab (owner 2026-12-18): the drawing tools sit right of the map, so the checklist moves below it to keep the map full size. */}
      <div className={c.workspace} data-wide={tab === "route" || tab === "map"}>
        <section className={c.stage} aria-label={TABS.find((t) => t.key === tab)!.label}>
          {tab === "route" && <CourseRouting view={view} reload={reload} />}
          {tab === "scorecard" && <ScorecardTab view={view} hole={hole} reload={reload} />}
          {tab === "map" && <CourseMapEditor view={view} hole={hole} reload={reload} focus={focus} onNew3d={() => void reload().then(() => go({ tab: "3d" }))} />}
          {tab === "gps" && <HoleGpsPreview view={view} hole={hole} onHole={(n) => go({ hole: n })} />}
          {tab === "wrapped" && <HoleSketch view={view} hole={hole} />}
          {tab === "3d" && <Kit3dTab view={view} hole={hole} onNew3d={() => void reload()} onEdit={() => go({ tab: "map" })}
            tournament={tournament} onTournamentSaved={onTournamentSaved} onTournamentDraft={onTournamentDraft} />}
          {tab === "graphics" && <GraphicsTab view={view} hole={hole} saved={tournament.saved} sponsors={tournament.sponsors} />}
          {(tab === "style" || tab === "shots") && <ComingSoonTab tab={tab} />}
        </section>
        {tab !== "route" && <aside className={c.checklist} aria-label={`Hole ${hole.number} checklist`}>
          <h2>Hole {hole.number} checklist</h2>
          <ul>{hole.checklist.map((item) => <ChecklistRow key={item.kind} item={item} current={focus?.kind === item.kind && tab === "map"}
            onPick={() => { setFocus((now) => ({ kind: item.kind, n: (now?.n ?? 0) + 1 })); if (tab !== "map") go({ tab: "map" }); }} />)}</ul>
          <p className={c.credit}>Click a row to edit that shape on the Map tab. Click again to step to the next one of that kind.</p>
          {view.showsOsm && <p className={c.credit}>Shapes marked OSM are © OpenStreetMap contributors.</p>}
        </aside>}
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

/**
 * The per-course "GPS scoring ready" switch. It can be turned on only when the course is fully drawn; turning it off
 * always works. A switched-on course that a later edit left incomplete shows a warning and what it now needs.
 */
function GpsScoringSwitch({ view, courseId, reload }: { view: CourseView; courseId: string; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { canTurnOn, problems, boundaryProblem } = view.gpsScoring;
  const on = view.gpsScoringReady;
  const save = (ready: boolean) => {
    setBusy(true);
    courseApi(`/${courseId}/gps-scoring`, { method: "PUT", body: { ready } })
      .then(() => { setError(""); return reload(); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  const lines = [...problems.map((p) => `Hole ${p.hole}: ${p.missing.map(kindName).join(", ")}`), ...(boundaryProblem ? [boundaryProblem] : [])];
  return <div className={c.gpsScoring}>
    <label className={c.gpsScoringToggle} data-on={on}>
      <input type="checkbox" checked={on} disabled={busy || (!on && !canTurnOn)} onChange={(e) => save(e.target.checked)} />
      <span>GPS scoring ready</span>
    </label>
    {on && !canTurnOn && <p className={c.gpsScoringWarning} role="status">An edit left this course not fully drawn, so GPS scoring is off until it is fixed.</p>}
    {!canTurnOn && lines.length > 0 && <ul className={c.gpsScoringProblems}>{lines.map((line) => <li key={line}>{line}</li>)}</ul>}
    {error && <p className={c.gpsScoringWarning} role="alert">{error}</p>}
  </div>;
}

function ChecklistRow({ item, current, onPick }: { item: ChecklistItem; current: boolean; onPick: () => void }) {
  const done = item.count > 0;
  return <li data-required={item.required}>
    <button className={c.checkRow} data-done={done} aria-pressed={current} onClick={onPick}
      title={done ? `Edit the ${KIND_LABELS[item.kind].toLowerCase()} on the map` : `Draw the ${KIND_LABELS[item.kind].toLowerCase()} on the map`}>
      <span className={c.mark} data-on={done} aria-hidden="true">{done ? "✓" : "✗"}</span>
      <span>{KIND_LABELS[item.kind]}{item.required && !done && <em> needed for GPS</em>}</span>
      {done && <small>{item.count > 1 ? `${item.count} ` : ""}({SOURCE_LABELS[item.source!]})</small>}
    </button>
  </li>;
}
