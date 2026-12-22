"use client";

import { useEffect, useState } from "react";
import { announcementStatus, LIMITS, type Announcement, type AnnouncementButton } from "@/lib/announcements/announcements";

/**
 * Announcements admin (website, platform admins; project_specs.md "Feature: Announcements"): the list (scheduled /
 * showing / ended / archived, with how many people saw each), a form, and a live phone preview in the app's house style
 * (FullScreenMoment). Times are typed in this computer's time zone and saved as exact moments.
 */
type Row = Announcement & { views: number };
type Form = {
  id?: string; eyebrow: string; title: string; body: string; icon: string; imageUrl: string; buttons: AnnouncementButton[];
  startsAt: string; endsAt: string; repeatDays: string; push: boolean; pushTitle: string; pushBody: string;
};
const API = "/api/admin/announcements";
const local = (iso: string) => { const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const blank = (): Form => {
  const start = new Date(Date.now() + 3600_000), end = new Date(start.getTime() + 2 * 86_400_000);
  return { eyebrow: "", title: "", body: "", icon: "gift.fill", imageUrl: "", buttons: [{ label: "Got it", action: "close", target: null }],
    startsAt: local(start.toISOString()), endsAt: local(end.toISOString()), repeatDays: "", push: false, pushTitle: "", pushBody: "" };
};
const fromRow = (a: Row): Form => ({ id: a.id, eyebrow: a.eyebrow, title: a.title, body: a.body, icon: a.icon ?? "", imageUrl: a.imageUrl ?? "", buttons: a.buttons,
  startsAt: local(a.startsAt), endsAt: local(a.endsAt), repeatDays: a.repeatDays ? String(a.repeatDays) : "", push: a.push, pushTitle: a.pushTitle ?? "", pushBody: a.pushBody ?? "" });

export function AnnouncementsAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(0);
  const set = (part: Partial<Form>) => setForm((f) => ({ ...f, ...part }));
  const load = () => setReload((n) => n + 1);
  useEffect(() => {
    let live = true;
    fetch(API, { cache: "no-store" }).then((x) => x.json()).catch(() => null).then((r: { ok?: boolean; announcements?: Row[]; error?: string } | null) => {
      if (!live) return;
      setNow(Date.now());
      if (r?.ok) setRows(r.announcements ?? []); else { setRows([]); setProblem(r?.error ?? "Couldn't load announcements."); }
    });
    return () => { live = false; };
  }, [reload]);

  async function save() {
    setBusy(true); setProblem(null); setNote(null);
    const body = { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), repeatDays: form.repeatDays ? Number(form.repeatDays) : null };
    const r = await fetch(API, { method: form.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!r?.ok) { setProblem(r?.error ?? "Couldn't save."); return; }
    setNote(form.id ? "Saved." : "Created. It shows in the app during its window."); setForm(blank()); load();
  }
  async function archive(row: Row, archived: boolean) {
    const r = await fetch(API, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, archived }) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    if (!r?.ok) setProblem(r?.error ?? "Couldn't save."); else load();
  }
  const setButton = (i: number, part: Partial<AnnouncementButton>) => set({ buttons: form.buttons.map((b, j) => (j === i ? { ...b, ...part } : b)) });
  const field = "w-full rounded border border-ink-300 px-3 py-2 text-sm";

  return <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-bold">{form.id ? "Edit announcement" : "New announcement"}</h2>
      <label className="block text-sm">Small label (optional)<input className={field} maxLength={LIMITS.eyebrow} value={form.eyebrow} placeholder="HAPPY HOLIDAYS" onChange={(e) => set({ eyebrow: e.target.value.toUpperCase() })} /></label>
      <label className="block text-sm">Title<input className={field} maxLength={LIMITS.title} value={form.title} placeholder="Merry Christmas! 🎄" onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block text-sm">Message<textarea className={field} rows={3} maxLength={LIMITS.body} value={form.body} placeholder="From all of us at Balata, have a great holiday." onChange={(e) => set({ body: e.target.value })} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">Icon (SF Symbol name)<input className={field} value={form.icon} placeholder="gift.fill" onChange={(e) => set({ icon: e.target.value.trim().toLowerCase() })} /></label>
        <label className="block text-sm">Or an image (https link)<input className={field} value={form.imageUrl} placeholder="https://…" onChange={(e) => set({ imageUrl: e.target.value.trim() })} /></label>
      </div>
      <fieldset className="space-y-2 text-sm"><legend className="font-semibold">Buttons (up to 3; the first is the big one)</legend>
        {form.buttons.map((b, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_150px_1fr_auto]">
          <input className={field} maxLength={LIMITS.button} value={b.label} placeholder="Button words" onChange={(e) => setButton(i, { label: e.target.value })} />
          <select className={field} value={b.action} onChange={(e) => setButton(i, { action: e.target.value as AnnouncementButton["action"], target: e.target.value === "close" || e.target.value === "notifications" ? null : b.target ?? "" })}>
            <option value="close">Close</option><option value="link">Open a link</option><option value="screen">Open an app page</option><option value="notifications">Turn on notifications</option>
          </select>
          <input className={field} disabled={b.action === "close" || b.action === "notifications"} value={b.target ?? ""} placeholder={b.action === "link" ? "https://…" : b.action === "screen" ? "/golf-trips" : ""} onChange={(e) => setButton(i, { target: e.target.value })} />
          <button type="button" className="text-sm underline" onClick={() => set({ buttons: form.buttons.filter((_, j) => j !== i) })}>Remove</button>
        </div>)}
        {form.buttons.length < 3 && <button type="button" className="text-sm underline" onClick={() => set({ buttons: [...form.buttons, { label: "", action: "close", target: null }] })}>Add a button</button>}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">Starts<input type="datetime-local" className={field} value={form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} /></label>
        <label className="block text-sm">Ends<input type="datetime-local" className={field} value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} /></label>
        <label className="block text-sm">Show again after (days)<input inputMode="numeric" className={field} value={form.repeatDays} placeholder="Once" onChange={(e) => set({ repeatDays: e.target.value.replace(/\D/g, "") })} /></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.push} onChange={(e) => set({ push: e.target.checked })} /> Also send a lock-screen push when it starts (to everyone with notifications on)</label>
      {form.push && <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">Push title<input className={field} maxLength={LIMITS.pushTitle} value={form.pushTitle} placeholder={form.title || "Same as the title"} onChange={(e) => set({ pushTitle: e.target.value })} /></label>
        <label className="block text-sm">Push text<input className={field} maxLength={LIMITS.pushBody} value={form.pushBody} placeholder={form.body || "Same as the message"} onChange={(e) => set({ pushBody: e.target.value })} /></label>
      </div>}
      {problem && <p role="alert" className="rounded border border-amber-500 bg-amber-50 p-3 text-sm">{problem}</p>}
      {note && <p className="text-sm text-green-800">{note}</p>}
      <div className="flex gap-3">
        <button type="button" disabled={busy} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void save()}>{busy ? "Saving…" : form.id ? "Save changes" : "Create announcement"}</button>
        {form.id && <button type="button" className="text-sm underline" onClick={() => setForm(blank())}>Cancel editing</button>}
      </div>

      <h2 className="pt-6 font-serif text-xl font-bold">All announcements</h2>
      {!rows ? <p className="text-sm">Loading…</p> : !rows.length ? <p className="text-sm text-ink-600">None yet.</p> : <ul className="divide-y rounded border">
        {rows.map((a) => { const status = announcementStatus(a, now); return <li key={a.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
          <span className="w-20 font-semibold">{status}</span>
          <span className="flex-1"><strong>{a.title}</strong><br /><span className="text-ink-600">{new Date(a.startsAt).toLocaleString()} → {new Date(a.endsAt).toLocaleString()} · seen by {a.views}{a.push ? ` · push ${a.pushedAt ? "sent" : "waiting"}` : ""}</span></span>
          <button type="button" className="underline" onClick={() => { setForm(fromRow(a)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
          <button type="button" className="underline" onClick={() => void archive(a, !a.archivedAt)}>{a.archivedAt ? "Bring back" : "Archive"}</button>
        </li>; })}
      </ul>}
    </section>

    <aside className="lg:sticky lg:top-6 lg:self-start">
      <p className="mb-2 text-sm font-semibold">Preview (how it looks in the app)</p>
      <div className="mx-auto flex h-[640px] w-[320px] flex-col justify-between overflow-hidden rounded-[36px] border-8 border-black p-6 text-center" style={{ background: "linear-gradient(#5b222a, #240001 52%, #160307)" }}>
        <div className="flex flex-1 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- an admin-typed preview link, not a page image */}
          {form.imageUrl ? <img src={form.imageUrl} alt="" className="max-h-44 max-w-full rounded" />
            : <div className="flex h-36 w-36 items-center justify-center rounded-full border" style={{ borderColor: "rgba(201,168,110,0.35)" }}>
              <div className="flex h-28 w-28 items-center justify-center rounded-full border text-[11px]" style={{ borderColor: "#c9a86e", color: "#e3c27f" }}>{form.icon || "icon"}</div></div>}
        </div>
        <div className="py-3">
          {form.eyebrow && <p className="text-[11px] tracking-[0.25em]" style={{ color: "#e3c27f" }}>{form.eyebrow}</p>}
          <p className="mt-2 font-serif text-[28px] leading-tight" style={{ color: "#fbf8f1" }}>{form.title || "Your title"}</p>
          {form.body && <p className="mt-2 font-serif text-[15px]" style={{ color: "#f6eee8" }}>{form.body}</p>}
        </div>
        <div className="space-y-1">
          {form.buttons.map((b, i) => <p key={i} className={i === 0 ? "border py-3 text-[12px] font-bold tracking-[0.15em]" : i === 1 ? "py-3 text-[11px] tracking-[0.15em]" : "py-2 text-[12px] underline"}
            style={{ color: i === 2 ? "#e1cec4" : "#fbf8f1", borderColor: "#fbf8f1" }}>{i < 2 ? (b.label || "Button").toUpperCase() : b.label || "Button"}</p>)}
        </div>
      </div>
    </aside>
  </div>;
}
