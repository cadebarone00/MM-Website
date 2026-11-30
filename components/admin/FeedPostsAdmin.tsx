"use client";

import { useEffect, useState } from "react";
import { FEED_LIMITS, postedAgo, type FeedButton, type FeedPost } from "@/lib/feed/feedPosts";

/**
 * Feed posts admin (website, platform admins; supabase/app_feed_posts.sql): write a post for Play home's Feed, publish it
 * now, then edit or remove it. Same layout as AnnouncementsAdmin, with a preview of the post box as the app draws it.
 */
type Form = { id?: string; title: string; body: string; imageUrl: string; hasButton: boolean; button: FeedButton };
const API = "/api/admin/feed";
const blank = (): Form => ({ title: "", body: "", imageUrl: "", hasButton: false, button: { label: "", action: "screen", target: "" } });
const fromPost = (p: FeedPost): Form => ({ id: p.id, title: p.title, body: p.body, imageUrl: p.imageUrl ?? "", hasButton: !!p.button, button: p.button ?? blank().button });

export function FeedPostsAdmin() {
  const [rows, setRows] = useState<FeedPost[] | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(0);
  const set = (part: Partial<Form>) => setForm((f) => ({ ...f, ...part }));
  const setButton = (part: Partial<FeedButton>) => setForm((f) => ({ ...f, button: { ...f.button, ...part } }));
  const load = () => setReload((n) => n + 1);
  useEffect(() => {
    let live = true;
    fetch(API, { cache: "no-store" }).then((x) => x.json()).catch(() => null).then((r: { ok?: boolean; posts?: FeedPost[]; error?: string } | null) => {
      if (!live) return;
      setNow(Date.now());
      if (r?.ok) setRows(r.posts ?? []); else { setRows([]); setProblem(r?.error ?? "Couldn't load the posts."); }
    });
    return () => { live = false; };
  }, [reload]);

  async function save() {
    setBusy(true); setProblem(null); setNote(null);
    const body = { id: form.id, title: form.title, body: form.body, imageUrl: form.imageUrl, button: form.hasButton ? form.button : null };
    const r = await fetch(API, { method: form.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!r?.ok) { setProblem(r?.error ?? "Couldn't save."); return; }
    setNote(form.id ? "Saved." : "Posted. It's in the app's Feed now."); setForm(blank()); load();
  }
  async function remove(row: FeedPost, removed: boolean) {
    const r = await fetch(API, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, removed }) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    if (!r?.ok) setProblem(r?.error ?? "Couldn't save."); else load();
  }
  const field = "w-full rounded border border-ink-300 px-3 py-2 text-sm";

  return <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-bold">{form.id ? "Edit post" : "New post"}</h2>
      <label className="block text-sm">Title<input className={field} maxLength={FEED_LIMITS.title} value={form.title} placeholder="Golf Trips are here" onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block text-sm">Text<textarea className={field} rows={4} maxLength={FEED_LIMITS.body} value={form.body} placeholder="Plan your next trip with the group: schedule, teams, scoring and more." onChange={(e) => set({ body: e.target.value })} /></label>
      <label className="block text-sm">Picture (optional, https link)<input className={field} value={form.imageUrl} placeholder="https://…" onChange={(e) => set({ imageUrl: e.target.value.trim() })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.hasButton} onChange={(e) => set({ hasButton: e.target.checked })} /> Add a button</label>
      {form.hasButton && <div className="grid gap-2 text-sm sm:grid-cols-[1fr_170px_1fr]">
        <input className={field} maxLength={FEED_LIMITS.button} value={form.button.label} placeholder="Button words" onChange={(e) => setButton({ label: e.target.value })} />
        <select className={field} value={form.button.action} onChange={(e) => setButton({ action: e.target.value as FeedButton["action"] })}>
          <option value="screen">Open an app page</option><option value="link">Open a link</option>
        </select>
        <input className={field} value={form.button.target} placeholder={form.button.action === "link" ? "https://…" : "/golf-trips"} onChange={(e) => setButton({ target: e.target.value })} />
      </div>}
      {problem && <p role="alert" className="rounded border border-amber-500 bg-amber-50 p-3 text-sm">{problem}</p>}
      {note && <p className="text-sm text-green-800">{note}</p>}
      <div className="flex gap-3">
        <button type="button" disabled={busy} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void save()}>{busy ? "Saving…" : form.id ? "Save changes" : "Post now"}</button>
        {form.id && <button type="button" className="text-sm underline" onClick={() => setForm(blank())}>Cancel editing</button>}
      </div>

      <h2 className="pt-6 font-serif text-xl font-bold">All posts</h2>
      {!rows ? <p className="text-sm">Loading…</p> : !rows.length ? <p className="text-sm text-ink-600">None yet.</p> : <ul className="divide-y rounded border">
        {rows.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
          <span className="w-20 font-semibold">{p.removedAt ? "Removed" : "Live"}</span>
          <span className="flex-1"><strong>{p.title}</strong><br /><span className="text-ink-600">Posted {postedAgo(p.publishedAt, now).toLowerCase()}{p.button ? ` · button "${p.button.label}"` : ""}{p.imageUrl ? " · picture" : ""}</span></span>
          <button type="button" className="underline" onClick={() => { setForm(fromPost(p)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
          <button type="button" className="underline" onClick={() => void remove(p, !p.removedAt)}>{p.removedAt ? "Bring back" : "Remove"}</button>
        </li>)}
      </ul>}
    </section>

    <aside className="lg:sticky lg:top-6 lg:self-start">
      <p className="mb-2 text-sm font-semibold">Preview (the post box in the app)</p>
      <div className="mx-auto w-[320px] rounded-[28px] border-8 border-black p-4" style={{ background: "#3a0b11" }}>
        <div className="overflow-hidden rounded-2xl shadow-lg" style={{ background: "linear-gradient(#4a131b, #3d0d14)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- an admin-typed preview link, not a page image */}
          {form.imageUrl && <img src={form.imageUrl} alt="" className="h-40 w-full object-cover" />}
          <div className="space-y-2 p-4">
            <p className="font-serif text-[17px] font-bold leading-snug" style={{ color: "#fbf8f1" }}>{form.title || "Your title"}</p>
            {form.body && <p className="whitespace-pre-line font-serif text-[14px] leading-snug" style={{ color: "rgba(251,248,241,0.8)" }}>{form.body}</p>}
            {form.hasButton && <p className="rounded-lg border py-2 text-center text-[13px] font-bold" style={{ color: "#dcc495", borderColor: "#dcc495" }}>{form.button.label || "Button"}</p>}
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "rgba(251,248,241,0.5)" }}>Just now</p>
          </div>
        </div>
      </div>
    </aside>
  </div>;
}
