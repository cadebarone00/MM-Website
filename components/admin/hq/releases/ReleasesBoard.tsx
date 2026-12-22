"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { appStoreText, groupChanges, HIGHLIGHT_MAX, playerLine, TITLE_CHARS, type Change } from "@/lib/releases/releases";
import type { ReleaseRow } from "@/lib/releases/releasesServer";
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";

type Board = { setUp: boolean; releases: ReleaseRow[] };
const NOT_SET_UP = "Run supabase/app_releases.sql in the Supabase SQL Editor, then connect Expo (eas webhook:create). Every build after that shows up here by itself.";
const when = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); };
const phone = (p: "ios" | "android") => (p === "ios" ? "iPhone" : "Android");
const statusTone = (status: string): "green" | "red" | "neutral" => (status === "finished" ? "green" : status === "errored" ? "red" : "neutral");
const statusWord = (status: string) => (status === "finished" ? "Built" : status === "errored" ? "Failed" : status === "canceled" ? "Canceled" : status);

async function api<T>(method: "GET" | "PATCH", body?: unknown): Promise<T> {
  const reply = await fetch("/api/admin/releases", { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const json = await reply.json().catch(() => ({ ok: false, error: "Couldn't reach the server." })) as { ok?: boolean; error?: string } & T;
  if (!json.ok) throw new Error(json.error ?? "Something went wrong.");
  return json;
}

/**
 * HQ → Releases (owner 2026-12-21): every app build Expo finishes lands here by itself with the changes since the build
 * before it. Open a build to read its notes (players-only or everything), and pick up to 5 lines players see once after
 * they update to it.
 */
export function ReleasesBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => { api<Board>("GET").then(setBoard).catch((e: Error) => setError(e.message)); }, []);
  useEffect(load, [load]);

  const header = <PageHeader eyebrow="Operations" title="Releases" description="Every app build, saved automatically with what changed since the one before. Pick what players see in What's new." />;
  if (error && !board) return <>{header}<p className={s.toast} role="alert">{error}</p></>;
  if (!board) return <HqLoading />;
  return <>
    {header}
    {!board.setUp && <p className={s.notice} role="status">{NOT_SET_UP}</p>}
    <Panel title="Builds" subtitle="Newest first. Tap one to read its release notes.">
      {!board.releases.length
        ? <EmptyState title="No builds yet" description="The next time Expo builds the app, it shows up here with its release notes." />
        : <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th scope="col">Build</th><th scope="col">Phone</th><th scope="col">When</th><th scope="col">Status</th><th scope="col" className={s.numeric}>Player changes</th><th scope="col">What&apos;s new</th></tr></thead>
          <tbody>{board.releases.map((r) => <tr key={r.id}>
            <td><button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>{r.version ?? "?"} ({r.buildNumber ?? "?"})</button><small>{r.profile ?? ""}</small></td>
            <td>{phone(r.platform)}</td>
            <td>{when(r.finishedAt ?? r.createdAt)}</td>
            <td><Badge tone={statusTone(r.status)}>{statusWord(r.status)}</Badge></td>
            <td className={s.numeric}>{r.changes.filter((c) => c.player).length}</td>
            <td>{r.highlights.length ? <Badge tone="gold">{r.highlights.length} picked</Badge> : <small>None</small>}</td>
          </tr>)}</tbody>
        </table></div>}
    </Panel>
    {board.releases.filter((r) => r.id === open).map((r) => <ReleaseDetail key={r.id} release={r} onSaved={load} />)}
  </>;
}

function ReleaseDetail({ release, onSaved }: { release: ReleaseRow; onSaved: () => void }) {
  const [everything, setEverything] = useState(false);
  const [title, setTitle] = useState(release.highlightTitle ?? "");
  const [lines, setLines] = useState<string[]>(release.highlights);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const groups = groupChanges(release.changes, !everything);
  const add = (c: Change) => { if (lines.length < HIGHLIGHT_MAX) setLines([...lines, playerLine(c)]); };
  // Apple needs "What's New in This Version" for every update: copy it, paste it in App Store Connect when submitting.
  const storeText = appStoreText(title, lines);
  async function copyStoreText() {
    try { await navigator.clipboard.writeText(storeText); setNote("Copied. In App Store Connect, open the new version and paste it into \"What's New in This Version\"."); }
    catch { setNote("Couldn't copy. Select the text below and copy it by hand."); }
  }

  async function save() {
    setBusy(true); setNote("");
    try { await api("PATCH", { id: release.id, title, lines }); setNote(lines.length ? "Saved. Players on this build see it once, next time they open the app." : "Saved. Players see nothing for this build."); onSaved(); }
    catch (e) { setNote((e as Error).message); }
    setBusy(false);
  }

  return <>
    <Panel title={`What players see: ${release.version ?? "?"} (${release.buildNumber ?? "?"}) on ${phone(release.platform)}`} subtitle={`Up to ${HIGHLIGHT_MAX} short lines, shown once full screen after someone updates. Leave it empty to show nothing.`}>
      <div className={s.form}>
        <label>Title<input value={title} maxLength={TITLE_CHARS} placeholder="Ready for Palm Springs" onChange={(e) => setTitle(e.target.value)} /></label>
        {lines.map((line, i) => <label key={i}>Line {i + 1}
          <span style={{ display: "flex", gap: 8 }}>
            <input value={line} onChange={(e) => setLines(lines.map((l, j) => (j === i ? e.target.value : l)))} />
            <button type="button" className={s.button} aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}><X size={13} /></button>
          </span>
        </label>)}
        {lines.length < HIGHLIGHT_MAX && <button type="button" className={s.button} onClick={() => setLines([...lines, ""])}><Plus size={13} />Write a line</button>}
        {note && <p className={s.formNote} role="status">{note}</p>}
        <button type="button" className={`${s.button} ${s.primary}`} disabled={busy} onClick={() => void save()}>Save what players see</button>
        {storeText && <label>App Store &ldquo;What&apos;s New&rdquo; text
          <textarea readOnly value={storeText} rows={Math.min(8, storeText.split("\n").length + 1)} />
          <button type="button" className={s.button} onClick={() => void copyStoreText()}>Copy App Store text</button>
        </label>}
      </div>
    </Panel>
    <Panel title="Release notes" subtitle={release.changesNote ?? (release.previousCommit ? `Changes since ${release.previousCommit.slice(0, 7)}, newest first.` : "Changes, newest first.")}
      action={<label className={s.formNote}><input type="checkbox" checked={everything} onChange={(e) => setEverything(e.target.checked)} /> Show behind-the-scenes work too</label>}>
      {!groups.length
        ? <EmptyState title="No changes listed" description={release.status === "finished" ? "Nothing players would notice, or the changes couldn't be read." : "Only finished builds get release notes."} />
        : <div style={{ display: "grid", gap: 18, padding: "16px 20px" }}>{groups.map((g) => <section key={g.area}>
          <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{g.area} <small style={{ fontWeight: 400 }}>({g.changes.length})</small></h3>
          <ul style={{ display: "grid", gap: 6 }}>{g.changes.map((c) => <li key={c.sha} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 12, opacity: c.player ? 1 : 0.6 }}>
            <span style={{ flex: 1 }}>{c.subject}</span>
            {c.player && <button type="button" className={s.button} disabled={lines.length >= HIGHLIGHT_MAX} onClick={() => add(c)}>Add for players</button>}
          </li>)}</ul>
        </section>)}</div>}
    </Panel>
  </>;
}
