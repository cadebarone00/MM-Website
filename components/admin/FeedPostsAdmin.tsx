"use client";

import { useEffect, useState } from "react";
import { FeedImageCropper } from "./FeedImageCropper";
import { FEED_LIMITS, postedAgo, type FeedButton, type FeedPost } from "@/lib/feed/feedPosts";

/**
 * Feed posts admin (website, platform admins; supabase/app_feed_posts.sql): write a post for Play home's Feed, publish it
 * now, then edit or remove it. Same layout as AnnouncementsAdmin, with a preview of the post box as the app draws it.
 */
type Form = { id?: string; title: string; body: string; imageUrl: string; hasButton: boolean; button: FeedButton; publishAt: string; isDraft: boolean; sponsored: boolean };
const API = "/api/admin/feed";
const blank = (): Form => ({ title: "", body: "", imageUrl: "", hasButton: false, button: { label: "", action: "screen", target: "" }, publishAt: "", isDraft: true, sponsored: false });
const localTime = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const fromPost = (p: FeedPost): Form => ({ id: p.id, title: p.title, body: p.body, imageUrl: p.imageUrl ?? "", hasButton: !!p.button, button: p.button ?? blank().button, publishAt: p.isDraft && Date.parse(p.publishedAt) <= Date.now() ? "" : localTime(p.publishedAt), isDraft: p.isDraft, sponsored: p.sponsored });

export function FeedPostsAdmin() {
  const [rows, setRows] = useState<FeedPost[] | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(0);
  // The picture as first chosen (kept so each crop starts from the original, not a crop of a crop), and whether the crop box is open.
  const [original, setOriginal] = useState<string | null>(null);
  const [cropping, setCropping] = useState(false);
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

  async function save(isDraft: boolean) {
    setBusy(true); setProblem(null); setNote(null);
    const date = form.publishAt ? new Date(form.publishAt) : new Date();
    if (!Number.isFinite(date.getTime())) { setBusy(false); setProblem("Choose a valid publishing date and time."); return; }
    const body = { id: form.id, title: form.title, body: form.body, imageUrl: form.imageUrl, button: form.hasButton ? form.button : null, sponsored: form.sponsored, isDraft, publishedAt: date.toISOString() };
    const r = await fetch(API, { method: form.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!r?.ok) { setProblem(r?.error ?? "Couldn't save."); return; }
    setNote(isDraft ? "Draft saved." : date.getTime() > Date.now() ? "Scheduled for the selected time." : "Posted to the app feed."); setForm(blank()); setOriginal(null); load();
  }
  async function upload(file: File) {
    setBusy(true); setProblem(null); setNote(null);
    const data = new FormData(); data.append("file", file);
    const result = await fetch(`${API}/image`, { method: "POST", body: data }).then((r) => r.json()).catch(() => null) as { ok?: boolean; url?: string; error?: string } | null;
    setBusy(false);
    if (!result?.ok || !result.url) setProblem(result?.error ?? "Couldn't upload the image.");
    else { set({ imageUrl: result.url }); setNote("Image uploaded. Save the post to keep it."); }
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
      <label className="block text-sm">Upload Canva artwork or a sponsor image (JPG, PNG or WebP, up to 5 MB)<input className={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) { setOriginal(URL.createObjectURL(file)); void upload(file); } e.currentTarget.value = ""; }} /></label>
      <label className="block text-sm">Or use an image URL<input className={field} value={form.imageUrl} placeholder="https://…" onChange={(e) => { setOriginal(null); set({ imageUrl: e.target.value.trim() }); }} /></label>
      <p className="text-xs text-ink-600">Artwork fits inside a square frame without cropping. Uploaded images have public links, including images in drafts.</p>
      <label className="block text-sm">Publish date and time (your computer’s time zone; leave blank to post now)<input className={field} type="datetime-local" value={form.publishAt} onChange={(e) => set({ publishAt: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.sponsored} onChange={(e) => set({ sponsored: e.target.checked })} /> Sponsored post (shows a gold “SPONSORED POST” tag)</label>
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
        <button type="button" disabled={busy} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void save(false)}>{busy ? "Saving…" : form.publishAt && new Date(form.publishAt).getTime() > Date.now() ? "Schedule post" : "Post now"}</button>
        <button type="button" disabled={busy} className="rounded border px-4 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => void save(true)}>Save draft</button>
        {form.id && <button type="button" className="text-sm underline" onClick={() => setForm(blank())}>Cancel editing</button>}
      </div>

      <h2 className="pt-6 font-serif text-xl font-bold">All posts</h2>
      {!rows ? <p className="text-sm">Loading…</p> : !rows.length ? <p className="text-sm text-ink-600">None yet.</p> : <ul className="divide-y rounded border">
        {rows.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
          <span className="w-20 font-semibold">{p.removedAt ? "Removed" : p.isDraft ? "Draft" : Date.parse(p.publishedAt) > now ? "Scheduled" : "Live"}</span>
          <span className="flex-1"><strong>{p.title}</strong><br /><span className="text-ink-600">{p.isDraft || Date.parse(p.publishedAt) > now ? new Date(p.publishedAt).toLocaleString() : `Posted ${postedAgo(p.publishedAt, now).toLowerCase()}`}{p.button ? ` · button "${p.button.label}"` : ""}{p.imageUrl ? " · picture" : ""}</span></span>
          <button type="button" className="underline" onClick={() => { setOriginal(null); setForm(fromPost(p)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
          <button type="button" className="underline" onClick={() => void remove(p, !p.removedAt)}>{p.removedAt ? "Bring back" : "Remove"}</button>
        </li>)}
      </ul>}
    </section>

    <aside className="lg:sticky lg:top-6 lg:self-start">
      <p className="mb-2 text-sm font-semibold">Preview (the post box in the app)</p>
      {form.imageUrl && <p className="mb-2 text-xs text-ink-600">Click the picture to crop, move or zoom it.</p>}
      <div className="mx-auto w-[320px] overflow-hidden rounded-[28px] border-8 border-black py-4" style={{ background: "#3a0b11" }}>
        {/* In the app a post is full width: square corners, no side gap (Feed.tsx: LiftedBox corner 0). */}
        <div className="overflow-hidden" style={{ background: "linear-gradient(#4a131b, #3d0d14)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- an admin-typed preview link, not a page image */}
          {form.imageUrl && <img src={form.imageUrl} alt="Click to crop or move the picture" title="Click to crop or move the picture" onClick={() => setCropping(true)} className="aspect-square w-full cursor-pointer bg-[#25070d] object-contain" />}
          <div className="space-y-2 p-4" style={{ background: "#fbf8f1", fontFamily: "var(--font-serif)" }}>
            <p className="font-serif text-[17px] font-bold leading-snug" style={{ color: "#143527" }}>{form.title || "Your title"}</p>
            {form.body && <p className="whitespace-pre-line font-serif text-[14px] leading-snug" style={{ color: "#2e6b4f" }}>{form.body}</p>}
            {form.hasButton && <p className="rounded-lg border py-2 text-center text-[13px] font-bold" style={{ color: "#143527", borderColor: "#143527" }}>{form.button.label || "Button"}</p>}
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#2e6b4f", opacity: 0.7 }}>Just now</p>
              {form.sponsored && <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#b8945a" }}>Sponsored Post</p>}
            </div>
          </div>
        </div>
      </div>
    </aside>
    {cropping && form.imageUrl && <FeedImageCropper src={original ?? form.imageUrl} onCancel={() => setCropping(false)} onDone={(file) => { setCropping(false); void upload(file); }} />}
  </div>;
}
