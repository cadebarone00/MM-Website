"use client";

import { useEffect, useState } from "react";
import type { DmReport } from "@/lib/platform/directMessagesServer";
import type { ActiveBan, CommentReport } from "@/lib/moderation/moderationServer";
import { BAN_LENGTHS } from "@/lib/moderation/bans";

type Loaded = { reports: DmReport[]; commentReports: CommentReport[]; bans: ActiveBan[] };
const HOURS_TO_ACT = 24;

/** Hours left of Apple's 24 hours to deal with a report (negative = late). */
const hoursLeft = (createdAt: string) => Math.round(HOURS_TO_ACT - (Date.now() - Date.parse(createdAt)) / 3_600_000);

/**
 * /admin → Reports (owner 2026-12-21; Apple Guideline 1.2): reported messages and round comments, waiting ones first
 * with the hours left of the 24 to act, Mark resolved / Remove comment, Ban the person, and the bans that are on.
 */
export function MessageReportsAdmin() {
  const [data, setData] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/message-reports").then((r) => r.json()).then((body: { ok?: boolean; error?: string } & Partial<Loaded>) => {
      if (!live) return;
      if (body.ok) { setData({ reports: body.reports ?? [], commentReports: body.commentReports ?? [], bans: body.bans ?? [] }); setProblem(null); }
      else setProblem(body.error ?? "Couldn't load the reports.");
    }).catch(() => { if (live) setProblem("Couldn't reach the server."); });
    return () => { live = false; };
  }, [reload]);

  async function post(key: string, payload: Record<string, unknown>) {
    setBusy(key);
    const body = await fetch("/api/admin/message-reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach the server." })) as { ok?: boolean; error?: string };
    setBusy(null);
    if (body.ok) { setProblem(null); setReload((n) => n + 1); } else setProblem(body.error ?? "Couldn't save. Try again.");
  }
  function ban(username: string | null) {
    if (!username) { setProblem("That person has no username to ban."); return; }
    const choice = window.prompt(`Ban @${username} for how long? Type 1, 7, 30, or forever.`, "7");
    if (choice === null) return;
    const days = choice.trim().toLowerCase().startsWith("f") ? null : Number(choice);
    if (days !== null && !BAN_LENGTHS.some((b) => b.days === days)) { setProblem("Pick 1, 7, 30 or forever."); return; }
    const reason = window.prompt("Why? (saved for your records, optional)") ?? "";
    void post(`ban:${username}`, { action: "ban", username, days, reason });
  }

  if (!data) return problem ? <p role="alert" className="text-sm text-red-700">{problem}</p> : <p className="text-sm text-ink-600">Loading…</p>;
  const waiting = data.reports.filter((r) => !r.resolvedAt).length + data.commentReports.filter((r) => !r.resolvedAt).length;
  const clock = (r: { createdAt: string; resolvedAt: string | null }) => {
    if (r.resolvedAt) return <span className="text-sm text-ink-600">Resolved {new Date(r.resolvedAt).toLocaleDateString()}</span>;
    const left = hoursLeft(r.createdAt);
    return <span className={`text-sm font-semibold ${left <= 4 ? "text-red-700" : "text-ink-700"}`}>{left > 0 ? `${left} h left to act` : `${-left} h late`}</span>;
  };
  const card = (resolved: boolean) => `rounded-xl border p-4 ${resolved ? "border-ink-200 opacity-60" : "border-maroon-900"}`;
  const button = "rounded px-4 py-2 text-sm font-semibold disabled:opacity-50";

  return <div className="space-y-8">
    {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
    <p className="text-sm text-ink-700"><strong>{waiting}</strong> waiting. Apple expects every report dealt with within {HOURS_TO_ACT} hours.</p>

    <section className="space-y-3">
      <h2 className="font-serif text-xl font-bold text-ink-900">Messages</h2>
      {!data.reports.length && <p className="text-sm text-ink-600">No reported messages.</p>}
      <ul className="space-y-3">{data.reports.map((r) => <li key={r.id} className={card(Boolean(r.resolvedAt))}>
        <p className="whitespace-pre-wrap text-ink-900">“{r.text}”</p>
        <p className="mt-2 text-sm text-ink-600">From <strong>{r.senderName}</strong>{r.senderUsername ? ` (@${r.senderUsername})` : ""}, reported by {r.reporterName}, {new Date(r.createdAt).toLocaleString()}</p>
        {r.reason && <p className="mt-1 text-sm text-ink-700">Reason: {r.reason}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {clock(r)}
          {!r.resolvedAt && <button type="button" disabled={busy === r.id} onClick={() => void post(r.id, { id: r.id })} className={`${button} bg-maroon-900 text-white`}>Mark resolved</button>}
          <button type="button" disabled={busy === `ban:${r.senderUsername}`} onClick={() => ban(r.senderUsername)} className={`${button} border border-red-700 text-red-700`}>Ban sender</button>
        </div>
      </li>)}</ul>
    </section>

    <section className="space-y-3">
      <h2 className="font-serif text-xl font-bold text-ink-900">Round comments</h2>
      {!data.commentReports.length && <p className="text-sm text-ink-600">No reported comments.</p>}
      <ul className="space-y-3">{data.commentReports.map((r) => <li key={r.id} className={card(Boolean(r.resolvedAt))}>
        <p className="whitespace-pre-wrap text-ink-900">“{r.text}”{r.deleted ? <span className="ml-2 text-sm text-ink-600">(removed)</span> : null}</p>
        <p className="mt-2 text-sm text-ink-600">By <strong>{r.authorName}</strong>{r.authorUsername ? ` (@${r.authorUsername})` : ""}, reported by {r.reporterName}{r.reports > 1 ? ` and ${r.reports - 1} more` : ""}, {new Date(r.createdAt).toLocaleString()}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {clock(r)}
          {!r.resolvedAt && <>
            <button type="button" disabled={busy === r.id} onClick={() => void post(r.id, { action: "comment", id: r.id, remove: true })} className={`${button} bg-maroon-900 text-white`}>Remove comment</button>
            <button type="button" disabled={busy === r.id} onClick={() => void post(r.id, { action: "comment", id: r.id, remove: false })} className={`${button} border border-ink-300 text-ink-900`}>It&apos;s fine, resolve</button>
          </>}
          <button type="button" disabled={busy === `ban:${r.authorUsername}`} onClick={() => ban(r.authorUsername)} className={`${button} border border-red-700 text-red-700`}>Ban author</button>
        </div>
      </li>)}</ul>
    </section>

    <section className="space-y-3">
      <h2 className="font-serif text-xl font-bold text-ink-900">Bans</h2>
      <button type="button" onClick={() => { const u = window.prompt("Username to ban?"); if (u) ban(u.trim().replace(/^@/, "")); }} className={`${button} border border-red-700 text-red-700`}>Ban someone by username</button>
      {!data.bans.length && <p className="text-sm text-ink-600">No one is banned.</p>}
      <ul className="space-y-2">{data.bans.map((b) => <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-200 p-3 text-sm">
        <span><strong>{b.name}</strong>{b.username ? ` (@${b.username})` : ""}</span>
        <span className="text-ink-600">{b.until ? `until ${new Date(b.until).toLocaleDateString()}` : "for good"}</span>
        {b.reason && <span className="text-ink-600">({b.reason})</span>}
        <button type="button" disabled={busy === b.id} onClick={() => void post(b.id, { action: "lift", id: b.id })} className={`${button} border border-ink-300 text-ink-900`}>Lift ban</button>
      </li>)}</ul>
    </section>
  </div>;
}
