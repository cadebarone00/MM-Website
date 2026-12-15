"use client";

import { useEffect, useState } from "react";
import { ASK_EMAIL_COPY, askEmailMilestones, buildAskEmail } from "@/lib/testimonials/askEmail";
import type { MilestoneId } from "@/lib/testimonials/testimonialAsk";
import { LIMITS, MIN_TO_SHOW, shownQuote, type Testimonial, type TestimonialStatus } from "@/lib/testimonials/testimonials";

/**
 * Testimonials admin (website, platform admins): tabs Pending / Approved / Hidden, Approve / Hide / Fix typos on each,
 * and a form for ones collected by text. The original words are kept; a typo fix is saved beside them.
 */
const API = "/api/admin/testimonials";
const TABS: { id: TestimonialStatus; label: string }[] = [{ id: "pending", label: "Pending" }, { id: "approved", label: "Approved" }, { id: "hidden", label: "Hidden" }];
const field = "w-full rounded border border-ink-300 px-3 py-2 text-sm";
const blank = { name: "", role: "", quote: "", rating: "", permission: false };

export function TestimonialsAdmin() {
  const [rows, setRows] = useState<Testimonial[] | null>(null);
  const [tab, setTab] = useState<TestimonialStatus>("pending");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [emailMilestone, setEmailMilestone] = useState<MilestoneId>("fifthRound");
  const [emailNote, setEmailNote] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let live = true;
    fetch(API, { cache: "no-store" }).then((x) => x.json()).catch(() => null).then((r: { ok?: boolean; testimonials?: Testimonial[]; error?: string } | null) => {
      if (!live) return;
      if (r?.ok) setRows(r.testimonials ?? []); else { setRows([]); setProblem(r?.error ?? "Couldn't load testimonials."); }
    });
    return () => { live = false; };
  }, [reload]);

  async function send(method: "POST" | "PATCH", body: Record<string, unknown>) {
    setProblem(null); setNote(null);
    const r = await fetch(API, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; error?: string } | null;
    if (!r?.ok) { setProblem(r?.error ?? "Couldn't save."); return false; }
    setReload((n) => n + 1); return true;
  }
  async function add() {
    setBusy(true);
    const ok = await send("POST", { ...form, rating: form.rating || null });
    setBusy(false);
    if (ok) { setForm(blank); setNote("Added and approved."); setTab("approved"); }
  }
  async function saveEdit() {
    if (!editing) return;
    if (await send("PATCH", { id: editing.id, editedQuote: editing.text })) setEditing(null);
  }
  async function sendTest() {
    setEmailNote("Sending…");
    const r = await fetch(`${API}/email`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ milestone: emailMilestone }) }).then((x) => x.json()).catch(() => null) as { ok?: boolean; to?: string; error?: string } | null;
    setEmailNote(r?.ok ? `Sent to ${r.to}. Check your inbox.` : r?.error ?? "Couldn't send.");
  }
  const preview = buildAskEmail({ milestone: emailMilestone, to: "you@example.com", from: "hello@balatagolfapp.com" });
  const shown = (rows ?? []).filter((t) => t.status === tab);
  const approved = (rows ?? []).filter((t) => t.status === "approved" && t.permission).length;

  return <div className="space-y-8">
    <p className="rounded border p-3 text-sm">Website: {approved >= MIN_TO_SHOW ? <strong>showing ({approved} approved)</strong> : <strong>hidden</strong>} until {MIN_TO_SHOW} are approved ({approved} so far).</p>
    {problem && <p role="alert" className="rounded border border-amber-500 bg-amber-50 p-3 text-sm">{problem}</p>}
    {note && <p className="text-sm text-green-800">{note}</p>}

    <section className="space-y-3">
      <div role="tablist" className="flex gap-2">
        {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)} className={`rounded px-3 py-1.5 text-sm font-semibold ${tab === t.id ? "bg-maroon-900 text-white" : "border"}`}>
          {t.label} ({(rows ?? []).filter((r) => r.status === t.id).length})</button>)}
      </div>
      {!rows ? <p className="text-sm">Loading…</p> : !shown.length ? <p className="text-sm text-ink-600">Nothing here.</p> : <ul className="divide-y rounded border">
        {shown.map((t) => <li key={t.id} className="space-y-2 p-4 text-sm">
          {editing?.id === t.id ? <div className="space-y-2">
            <textarea className={field} rows={3} maxLength={LIMITS.quoteMax} value={editing.text} onChange={(e) => setEditing({ id: t.id, text: e.target.value })} />
            <p className="text-ink-600">Original: “{t.quote}”. Empty = go back to the original.</p>
            <div className="flex gap-3"><button type="button" className="underline" onClick={() => void saveEdit()}>Save</button><button type="button" className="underline" onClick={() => setEditing(null)}>Cancel</button></div>
          </div> : <p className="text-base">“{shownQuote(t)}”{t.editedQuote ? <span className="text-ink-600"> (edited)</span> : null}</p>}
          <p className="text-ink-600">
            {t.anonymous ? `Anonymous (account name: ${t.displayName})` : t.displayName}{t.role ? ` · ${t.role}` : ""}{t.rating ? ` · ${"★".repeat(t.rating)}` : ""} · {t.source === "manual" ? "added by hand" : "from the app"}{t.milestone ? ` · ${t.milestone}` : ""} · {new Date(t.createdAt).toLocaleDateString()}
            {!t.permission ? " · NO PERMISSION" : ""}
          </p>
          <div className="flex flex-wrap gap-4">
            {t.status !== "approved" && <button type="button" disabled={!t.permission} className="font-semibold underline disabled:opacity-40" onClick={() => void send("PATCH", { id: t.id, status: "approved" })}>Approve</button>}
            {t.status !== "hidden" && <button type="button" className="underline" onClick={() => void send("PATCH", { id: t.id, status: "hidden" })}>Hide</button>}
            {t.status === "hidden" && <button type="button" className="underline" onClick={() => void send("PATCH", { id: t.id, status: "pending" })}>Back to pending</button>}
            <button type="button" className="underline" onClick={() => setEditing({ id: t.id, text: t.editedQuote ?? t.quote })}>Fix typos</button>
          </div>
        </li>)}
      </ul>}
    </section>

    <section className="space-y-3">
      <h2 className="font-serif text-xl font-bold">Add one I collected by text</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">Name<input className={field} maxLength={LIMITS.name} value={form.name} placeholder="Ryan T." onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="block text-sm">Role (optional)<input className={field} maxLength={LIMITS.role} value={form.role} placeholder="Trip organizer" onChange={(e) => setForm({ ...form, role: e.target.value })} /></label>
      </div>
      <label className="block text-sm">What they said<textarea className={field} rows={3} maxLength={LIMITS.quoteMax} value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} /></label>
      <label className="block text-sm sm:w-40">Stars (optional)<select className={field} value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}><option value="">None</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.permission} onChange={(e) => setForm({ ...form, permission: e.target.checked })} /> They said it's OK to show this on the website and in marketing</label>
      <button type="button" disabled={busy} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void add()}>{busy ? "Saving…" : "Add and approve"}</button>
    </section>
    <section className="space-y-3">
      <h2 className="font-serif text-xl font-bold">Ask email</h2>
      <p className="text-sm text-ink-600">The email that asks a golfer for a review, one wording per milestone. Replies go to the Balata inbox; add good ones above with &ldquo;Add one I collected by text&rdquo;. This only previews it and sends a test to cadebarone00@gmail.com. It never emails anyone else.</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">Milestone <select className="rounded border border-ink-300 px-3 py-2 text-sm" value={emailMilestone} onChange={(e) => { setEmailMilestone(e.target.value as MilestoneId); setEmailNote(null); }}>{askEmailMilestones.map((m) => <option key={m} value={m}>{ASK_EMAIL_COPY[m].label}</option>)}</select></label>
        <button type="button" className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white" onClick={() => void sendTest()}>Send me a test</button>
        {emailNote && <span className="text-sm">{emailNote}</span>}
      </div>
      <p className="text-sm"><strong>Subject:</strong> {preview.subject}</p>
      <iframe title="Ask email preview" sandbox="" srcDoc={preview.html} className="h-[900px] w-full max-w-[640px] rounded border" />
    </section>
  </div>;
}

