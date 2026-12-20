"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { DEFAULT_PANEL_COLOR, fitArt, SPONSOR_LIMITS, type SponsorRecord } from "@/lib/courseKit/sponsors";
import { EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";
import p from "./sponsors.module.css";
import { ART_ACCEPT, prepareArtwork, sponsorApi } from "./sponsorUpload";

type Board = { setUp: boolean; sponsors: SponsorRecord[] };
const NOT_SET_UP = "Run supabase/course_sponsors.sql in the Supabase SQL Editor before adding sponsors. Until then the 3D builder offers None, Balata and Maroon Masters only.";
const courses = (n: number) => n === 1 ? "1 course" : `${n} courses`;
const changed = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); };

/**
 * HQ → Sponsors: the sponsors that can go on the 3D course kit's sponsor spots. Add one with a name, its artwork and the
 * panel color it sits on; it can then be picked for any grandstand, tent, leaderboard, TV tower or tee backdrop.
 */
export function SponsorsBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<SponsorRecord | "new" | null>(null);
  const load = useCallback(() => { sponsorApi<Board>("", "GET").then(setBoard).catch((e: Error) => setError(e.message)); }, []);
  useEffect(load, [load]);

  async function remove(sponsor: SponsorRecord) {
    const used = sponsor.courses ? ` It is on ${courses(sponsor.courses)}; those pieces will go plain.` : " No course uses it.";
    if (!window.confirm(`Remove ${sponsor.name}?${used}`)) return;
    try { await sponsorApi(`/${sponsor.id}`, "DELETE"); setNote(`${sponsor.name} was removed.`); load(); } catch (e) { setNote((e as Error).message); }
  }
  const header = <PageHeader eyebrow="Course kit" title="Sponsors" description="The names and artwork for the sponsor spots on grandstands, tents, leaderboards, TV towers and tee backdrops in the 3D builder."
    actions={<button className={`${s.button} ${s.primary}`} disabled={!board?.setUp} onClick={() => { setNote(""); setEditing("new"); }}><Plus size={14} />Add sponsor</button>} />;

  if (error && !board) return <>{header}<p className={s.toast} role="alert">{error}</p></>;
  if (!board) return <HqLoading />;
  return <>
    {header}
    {!board.setUp && <p className={s.notice} role="status">{NOT_SET_UP}</p>}
    {note && <p className={s.toast} role="status">{note}</p>}
    {editing && <div className={p.formPanel}>
      <SponsorForm sponsor={editing === "new" ? null : editing} onClose={() => setEditing(null)}
        onSaved={(saved, added) => { setEditing(null); setNote(added ? `${saved.name} was added. Pick it in a course's 3D tab, Build, Sponsor.` : `${saved.name} was saved. Courses show the change the next time they are opened.`); load(); }} />
    </div>}
    <Panel title="Sponsor list" subtitle="A to Z. Each one can go on any piece of any course.">
      {!board.sponsors.length
        ? <EmptyState title="No sponsors yet" description="Add a sponsor with its artwork. Balata and Maroon Masters are built in and need no adding." />
        : <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th scope="col">Artwork</th><th scope="col">Name</th><th scope="col">Last changed</th><th scope="col" className={s.numeric}>Used on</th><th scope="col"><span className={s.srOnly}>Actions</span></th></tr></thead>
          <tbody>{board.sponsors.map((sponsor) => <tr key={sponsor.id}>
            <td><span className={p.thumb} style={{ background: sponsor.panelColor }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- the artwork lives in Supabase storage, shown as is */}
              <img src={sponsor.artUrl} alt="" />
            </span></td>
            <td>{sponsor.name}</td>
            <td>{changed(sponsor.updatedAt)}</td>
            <td className={s.numeric}>{courses(sponsor.courses)}</td>
            <td><div className={p.rowActions}>
              <button className={s.button} onClick={() => { setNote(""); setEditing(sponsor); }} aria-label={`Edit ${sponsor.name}`}><Pencil size={13} />Edit</button>
              <button className={s.button} onClick={() => void remove(sponsor)} aria-label={`Remove ${sponsor.name}`}><Trash2 size={13} />Remove</button>
            </div></td>
          </tr>)}</tbody>
        </table></div>}
    </Panel>
  </>;
}

type Art = { url: string; width: number; height: number };

/** Add or change one sponsor, with a preview of the artwork on its color in both kinds of spot. */
function SponsorForm({ sponsor, onClose, onSaved }: { sponsor: SponsorRecord | null; onClose: () => void; onSaved: (saved: SponsorRecord, added: boolean) => void }) {
  const [name, setName] = useState(sponsor?.name ?? "");
  const [color, setColor] = useState(sponsor?.panelColor ?? DEFAULT_PANEL_COLOR);
  const [file, setFile] = useState<File | null>(null);
  const [art, setArt] = useState<Art | null>(sponsor ? { url: sponsor.artUrl, width: sponsor.artWidth, height: sponsor.artHeight } : null);
  const [busy, setBusy] = useState<"reading" | "saving" | null>(null);
  const [message, setMessage] = useState("");
  // A picked file is shown from this browser until saved: let its address go when it is replaced or the form closes.
  useEffect(() => () => { if (art?.url.startsWith("blob:")) URL.revokeObjectURL(art.url); }, [art]);

  async function pick(picked: File | undefined) {
    if (!picked) return;
    setBusy("reading"); setMessage("");
    try {
      const ready = await prepareArtwork(picked);
      setFile(ready.file); setArt({ url: URL.createObjectURL(ready.file), width: ready.width, height: ready.height });
    } catch (e) { setMessage((e as Error).message); }
    setBusy(null);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > SPONSOR_LIMITS.name) { setMessage(`Give the sponsor a name of 1 to ${SPONSOR_LIMITS.name} letters.`); return; }
    if (!sponsor && !file) { setMessage("Pick the sponsor's artwork."); return; }
    const form = new FormData();
    form.set("name", trimmed); form.set("panelColor", color);
    if (file) form.set("art", file);
    setBusy("saving"); setMessage("");
    try {
      const { sponsor: saved } = await sponsorApi<{ sponsor: SponsorRecord }>(sponsor ? `/${sponsor.id}` : "", sponsor ? "PUT" : "POST", form);
      onSaved(saved, !sponsor);
    } catch (e) { setMessage((e as Error).message); setBusy(null); }
  }

  return <Panel title={sponsor ? `Change ${sponsor.name}` : "Add a sponsor"} subtitle="PNG, JPG, WebP or SVG, up to 4 MB. A see-through background works best."
    action={<button className={s.iconButton} onClick={onClose} aria-label="Close"><X size={16} /></button>}>
    <form className={s.form} onSubmit={(e) => void save(e)}>
      <label>Name<input value={name} maxLength={SPONSOR_LIMITS.name} onChange={(e) => setName(e.target.value)} placeholder="Sponsor name" autoFocus /></label>
      <label>{sponsor ? "Replace the artwork (leave empty to keep it)" : "Artwork"}<input type="file" accept={ART_ACCEPT} onChange={(e) => void pick(e.target.files?.[0])} /></label>
      <label>Panel color<span className={p.colorRow}><input type="color" value={color} onChange={(e) => setColor(e.target.value.toLowerCase())} aria-label="Panel color" /><code>{color}</code></span></label>
      <div className={p.previews} aria-label="Preview">
        <Preview title="On a grandstand wall" w={480} h={60} repeat art={art} color={color} />
        <Preview title="On a leaderboard or tent panel" w={240} h={120} art={art} color={color} />
      </div>
      <p className={s.formNote}>The preview uses the same fitting as the 3D view: never stretched, a clear margin all round, repeated along a long wall. The name is never shown, only the artwork.</p>
      {message && <p className={s.notice} role="alert">{message}</p>}
      <div className={p.formActions}>
        <button className={`${s.button} ${s.primary}`} type="submit" disabled={busy !== null}>{busy === "saving" ? "Saving" : busy === "reading" ? "Reading the picture" : sponsor ? "Save changes" : "Add sponsor"}</button>
        <button className={s.button} type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  </Panel>;
}

/** One spot drawn the way the 3D view draws it (lib/courseKit/sponsors.ts fitArt), at w by h pixels. */
function Preview({ title, w, h, repeat = false, art, color }: { title: string; w: number; h: number; repeat?: boolean; art: Art | null; color: string }) {
  const fit = art ? fitArt({ artW: art.width, artH: art.height }, { spotW: w, spotH: h }, { repeat }) : null;
  return <figure className={p.preview}>
    <div className={p.spot} style={{ width: w, height: h, background: color }}>
      {art && fit && Array.from({ length: fit.count }, (_, i) =>
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={art.url} alt="" style={{ left: fit.firstX + i * fit.step - fit.drawW / 2, top: (h - fit.drawH) / 2, width: fit.drawW, height: fit.drawH }} />)}
      {!art && <span className={p.empty}>Pick the artwork to see it here</span>}
    </div>
    <figcaption>{title}</figcaption>
  </figure>;
}
