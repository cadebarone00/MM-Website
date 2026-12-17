"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { LOCATION_LICENSES, PHOTO_SOURCES, type LocationLicense, type PhotoSource } from "@/lib/platform/locations";
import type { LocationPhotoView } from "@/lib/platform/locationsServer";
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";
import l from "./locations.module.css";
import { CoursesTabs } from "./LocationsBoard";
import { locationApi, shrinkForUpload } from "./locationApi";

type Location = { slug: string; name: string; short: string; region: string | null; radiusMiles: number; intro: string; bestMonths: string; airport: string; tags: string[]; active: boolean };
type Course = { name: string; blurb: string; courseRef: string | null };
type Data = { photosSetUp: boolean; location: Location; photos: LocationPhotoView[]; courses: Course[] };
type Tab = "overview" | "photos" | "courses";
const LATER: [string, string][] = [["Recommendations", "Phase 4"], ["Articles", "Phase 3"], ["Reviews", "Phase 2"], ["Sponsors", "Phase 5"]];

/** HQ → Courses → Locations → one place (spec "Balata Locations library", Phase 1): Overview, Photos, Courses. */
export function LocationPage({ slug }: { slug: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("photos");
  const load = useCallback(() => locationApi<Data>(`/${slug}`).then((d) => { setData(d); setError(""); }).catch((e: Error) => setError(e.message)), [slug]);
  useEffect(() => { void load(); }, [load]);

  const back = <Link href="/admin/hq/courses/locations" className={s.textLink}><ArrowLeft size={13} /> All locations</Link>;
  if (error && !data) return <>{back}<p className={l.error} role="alert">{error}</p></>;
  if (!data) return <HqLoading />;
  const { location } = data;
  return <>
    {back}
    <PageHeader eyebrow="Location" title={location.name} description={location.intro || "Add a short intro on the Overview tab."}
      actions={<Badge tone={location.active ? "green" : "neutral"}>{location.active ? "On" : "Off"}</Badge>} />
    <CoursesTabs current="locations" />
    <div className={l.tabsNav} role="tablist" aria-label="Location sections">
      {(["overview", "photos", "courses"] as Tab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}{t === "photos" ? ` (${data.photos.length})` : ""}</button>)}
      {LATER.map(([name, phase]) => <button key={name} role="tab" disabled title={`Coming in ${phase}`}>{name} · soon</button>)}
    </div>
    {error && <p className={l.error} role="alert">{error}</p>}
    {tab === "overview" && <Overview location={location} onSaved={load} onError={setError} />}
    {tab === "photos" && <Photos slug={slug} setUp={data.photosSetUp} photos={data.photos} onChange={load} onError={setError} />}
    {tab === "courses" && <Courses slug={slug} initial={data.courses} onSaved={load} onError={setError} />}
  </>;
}

function Overview({ location, onSaved, onError }: { location: Location; onSaved: () => void; onError: (m: string) => void }) {
  const [form, setForm] = useState({ ...location, tags: location.tags.join(", ") });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  async function save(e: FormEvent) {
    e.preventDefault(); setSaving(true);
    try { await locationApi(`/${location.slug}`, { method: "PUT", body: { ...form, tags: form.tags } }); onSaved(); }
    catch (err) { onError((err as Error).message); }
    finally { setSaving(false); }
  }
  return <Panel title="Overview" subtitle="What players read about this place, and its circle on the map.">
    <form className={l.form} onSubmit={save}>
      <label className={l.check}><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />On (players can see this place)</label>
      <label>Name<input value={form.name} onChange={set("name")} required maxLength={80} /></label>
      <label>Short name (used in &quot;Top 10 golf courses in …&quot;)<input value={form.short} onChange={set("short")} required maxLength={40} /></label>
      <label>Circle size (miles around the center; trips inside it get this place)<input type="number" min={1} max={100} value={form.radiusMiles} onChange={(e) => setForm({ ...form, radiusMiles: Number(e.target.value) })} /></label>
      <label>Intro<textarea value={form.intro} onChange={set("intro")} maxLength={1200} /></label>
      <label>Best months to go<input value={form.bestMonths} onChange={set("bestMonths")} maxLength={80} placeholder="Oct to May" /></label>
      <label>Nearest airport<input value={form.airport} onChange={set("airport")} maxLength={80} placeholder="PHX (Phoenix Sky Harbor)" /></label>
      <label>Tags (comma separated)<input value={form.tags} onChange={set("tags")} placeholder="buddy trip, winter" /></label>
      <div><button className={s.button} disabled={saving}>{saving ? "Saving…" : "Save overview"}</button></div>
    </form>
  </Panel>;
}

type Filter = { status: "all" | "live" | "scheduled" | "off" | "draft"; source: "all" | PhotoSource };

function Photos({ slug, setUp, photos, onChange, onError }: { slug: string; setUp: boolean; photos: LocationPhotoView[]; onChange: () => void; onError: (m: string) => void }) {
  const [filter, setFilter] = useState<Filter>({ status: "all", source: "all" });
  const [details, setDetails] = useState<{ license: LocationLicense; credit: string; tags: string }>({ license: "balata", credit: "Photo: Balata", tags: "" });
  const [progress, setProgress] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const shown = useMemo(() => photos.filter((p) => (filter.source === "all" || p.source === filter.source)
    && (filter.status === "all" || (filter.status === "live" ? p.labels.status === "Live" : filter.status === "scheduled" ? p.labels.status.startsWith("Scheduled") : p.status === filter.status))), [photos, filter]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const source: PhotoSource = details.license === "balata" ? "balata" : details.license === "course" ? "course" : details.license === "player" ? "player" : "free";
    let done = 0, failed = 0;
    for (const file of list) {
      setProgress(`Uploading ${done + failed + 1} of ${list.length}…`);
      const form = new FormData();
      form.set("file", await shrinkForUpload(file), file.name.replace(/\.\w+$/, ".jpg"));
      form.set("credit", details.credit); form.set("license", details.license); form.set("source", source); form.set("status", "live"); form.set("tags", details.tags);
      try { await locationApi(`/${slug}/photos`, { method: "POST", form }); done++; }
      catch (e) { failed++; onError(`${file.name}: ${(e as Error).message}`); }
    }
    setProgress(`${done} added${failed ? `, ${failed} failed` : ""}.`);
    onChange();
  }
  async function addLink(e: FormEvent) {
    e.preventDefault(); if (!link.trim()) return;
    setBusy("link");
    try { await locationApi(`/${slug}/photos/link`, { method: "POST", body: { url: link, tags: details.tags } }); setLink(""); onChange(); }
    catch (err) { onError((err as Error).message); }
    finally { setBusy(null); }
  }
  async function act(id: string, body: Record<string, unknown> | "delete") {
    setBusy(id);
    try {
      if (body === "delete") await locationApi(`/${slug}/photos/${id}`, { method: "DELETE" });
      else await locationApi(`/${slug}/photos/${id}`, { method: "PUT", body });
      onChange();
    } catch (e) { onError((e as Error).message); }
    finally { setBusy(null); }
  }
  function schedule(p: LocationPhotoView) {
    const when = window.prompt("Go live on (YYYY-MM-DD HH:MM, your time):", "");
    if (when) void act(p.id, { status: "scheduled", scheduledAt: new Date(when.replace(" ", "T")).toISOString() });
  }
  function edit(p: LocationPhotoView) {
    const credit = window.prompt("Credit line (shown under the photo):", p.credit);
    if (credit === null) return;
    const tags = window.prompt("Tags (comma separated):", p.tags.join(", "));
    void act(p.id, { credit, tags: tags ?? p.tags.join(", ") });
  }

  if (!setUp) return <p className={l.note}>Photos aren&apos;t set up yet: run supabase/locations.sql in the Supabase SQL Editor.</p>;
  return <Panel title="Photos" subtitle="★ = the cover players see on the Join page and Destination page. Only Live photos show.">
    <div className={l.toolbar}>
      <select aria-label="License for new photos" value={details.license} onChange={(e) => {
        const license = e.target.value as LocationLicense;
        setDetails({ ...details, license, credit: license === "balata" ? "Photo: Balata" : details.credit === "Photo: Balata" ? "" : details.credit });
      }}>{Object.entries(LOCATION_LICENSES).map(([id, v]) => <option key={id} value={id}>{v.label}</option>)}</select>
      <input type="text" aria-label="Credit for new photos" placeholder={LOCATION_LICENSES[details.license].credit} value={details.credit} onChange={(e) => setDetails({ ...details, credit: e.target.value })} />
      <input type="text" aria-label="Tags for new photos" placeholder="Tags, comma separated" value={details.tags} onChange={(e) => setDetails({ ...details, tags: e.target.value })} />
      <span className={`${s.button} ${l.fileButton}`} aria-disabled={!details.credit.trim()}><Plus size={14} />Add photos
        <input type="file" accept="image/*" multiple disabled={!details.credit.trim()} aria-label="Add photos" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} /></span>
      {progress && <span className={l.progress} role="status">{progress}</span>}
    </div>
    <form className={l.toolbar} onSubmit={addLink}>
      <input type="url" placeholder="Or paste a Wikimedia Commons file link (license and credit filled in for you)" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Commons link" />
      <button className={s.button} disabled={busy === "link"}>{busy === "link" ? "Adding…" : "Add from link"}</button>
    </form>
    <div className={l.toolbar}>
      <select aria-label="Filter by status" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value as Filter["status"] })}>
        <option value="all">Every status</option><option value="live">Live</option><option value="scheduled">Scheduled</option><option value="off">Off</option><option value="draft">Draft</option>
      </select>
      <select aria-label="Filter by source" value={filter.source} onChange={(e) => setFilter({ ...filter, source: e.target.value as Filter["source"] })}>
        <option value="all">Every source</option>{Object.entries(PHOTO_SOURCES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      <span className={l.progress}>{shown.length} of {photos.length}</span>
    </div>
    {!shown.length ? <EmptyState title={photos.length ? "No photos match" : "No photos yet"} description={photos.length ? "Change the filters." : "Add photos from your computer or iPhone Photo Library, or paste a Commons link."} />
      : <div className={l.grid}>{shown.map((p) => <article key={p.id} className={l.card}>
        <div className={l.thumb}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.thumbUrl && <img src={p.thumbUrl} alt={p.courseName ?? "Location photo"} loading="lazy" />}
          <button className={l.star} data-on={p.isCover} disabled={busy === p.id} aria-label={p.isCover ? "Cover photo (tap to remove)" : "Make this the cover"} title={p.isCover ? "Cover photo" : "Make cover"}
            onClick={() => void act(p.id, { cover: !p.isCover })}>★</button>
        </div>
        <div className={l.credit}>{p.sourceUrl ? <a href={p.sourceUrl} target="_blank" rel="noreferrer">{p.credit}</a> : p.credit}</div>
        <div className={l.labels}>
          <span className={l.label} data-kind={`status-${p.labels.status === "Live" ? "live" : p.labels.status.startsWith("Scheduled") ? "scheduled" : "off"}`}>{p.labels.status}</span>
          {p.labels.usedIn.length ? p.labels.usedIn.map((u) => <span key={u} className={l.label} data-kind="used">{u}</span>) : <span className={l.label}>Not used</span>}
          <span className={l.label}>{p.labels.source}</span>
          <span className={l.label}>Not sponsored</span>
          {p.labels.tags.map((t) => <span key={t} className={l.label} data-kind="tag">#{t}</span>)}
        </div>
        <div className={l.actions}>
          {p.labels.status === "Live" ? <button disabled={busy === p.id} onClick={() => void act(p.id, { status: "off" })}>Turn off</button>
            : <button disabled={busy === p.id} onClick={() => void act(p.id, { status: "live" })}>Make live</button>}
          <button disabled={busy === p.id} onClick={() => schedule(p)}>Schedule</button>
          <button disabled={busy === p.id} onClick={() => edit(p)}>Edit</button>
          <button className={l.danger} disabled={busy === p.id} onClick={() => { if (window.confirm("Delete this photo for good?")) void act(p.id, "delete"); }}>Delete</button>
        </div>
      </article>)}</div>}
  </Panel>;
}

function Courses({ slug, initial, onSaved, onError }: { slug: string; initial: Course[]; onSaved: () => void; onError: (m: string) => void }) {
  const [list, setList] = useState(initial);
  const [saving, setSaving] = useState(false);
  const move = (i: number, by: number) => { const next = [...list]; const [c] = next.splice(i, 1); next.splice(i + by, 0, c); setList(next); };
  const edit = (i: number, k: "name" | "blurb", v: string) => setList(list.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  async function save() {
    setSaving(true);
    try { await locationApi(`/${slug}/courses`, { method: "PUT", body: { courses: list } }); onSaved(); }
    catch (e) { onError((e as Error).message); }
    finally { setSaving(false); }
  }
  return <Panel title="Courses" subtitle="Balata's own ranking, 3 to 10 courses. Money never changes it.">
    {list.map((c, i) => <div key={i} className={l.courseRow}>
      <span className={l.rank}>{i + 1}</span>
      <input aria-label={`Course ${i + 1} name`} value={c.name} onChange={(e) => edit(i, "name", e.target.value)} maxLength={120} />
      <input aria-label={`Course ${i + 1} one-liner`} value={c.blurb} onChange={(e) => edit(i, "blurb", e.target.value)} maxLength={200} placeholder="Why it made the list" />
      <span className={l.rowButtons}>
        <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
        <button aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
        <button aria-label="Remove" onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
      </span>
    </div>)}
    <div className={l.footer}>
      <button className={s.button} disabled={list.length >= 10} onClick={() => setList([...list, { name: "", blurb: "", courseRef: null }])}><Plus size={14} />Add course</button>
      <button className={s.button} disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save courses"}</button>
      <span className={l.progress}>{list.filter((c) => c.name.trim()).length} of 3 to 10</span>
    </div>
  </Panel>;
}
