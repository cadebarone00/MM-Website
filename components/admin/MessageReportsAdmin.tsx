"use client";

import { useEffect, useState } from "react";
import type { DmReport } from "@/lib/platform/directMessagesServer";

/** /admin → Message reports: what people reported in Messages, waiting ones first, with Mark resolved. */
export function MessageReportsAdmin() {
  const [rows, setRows] = useState<DmReport[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/message-reports").then((r) => r.json()).then((body: { ok?: boolean; reports?: DmReport[]; error?: string }) => {
      if (!live) return;
      if (body.ok) { setRows(body.reports ?? []); setProblem(null); } else setProblem(body.error ?? "Couldn't load the reports.");
    }).catch(() => { if (live) setProblem("Couldn't reach the server."); });
    return () => { live = false; };
  }, [reload]);

  async function resolve(id: string) {
    setBusy(id);
    const body = await fetch("/api/admin/message-reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) })
      .then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach the server." })) as { ok?: boolean; error?: string };
    setBusy(null);
    if (body.ok) setReload((n) => n + 1); else setProblem(body.error ?? "Couldn't save. Try again.");
  }

  if (problem) return <p role="alert" className="text-sm text-red-700">{problem}</p>;
  if (!rows) return <p className="text-sm text-ink-600">Loading…</p>;
  if (!rows.length) return <p className="text-sm text-ink-600">No reports.</p>;
  return <ul className="space-y-3">
    {rows.map((r) => <li key={r.id} className={`rounded-xl border p-4 ${r.resolvedAt ? "border-ink-200 opacity-60" : "border-maroon-900"}`}>
      <p className="whitespace-pre-wrap text-ink-900">“{r.text}”</p>
      <p className="mt-2 text-sm text-ink-600">
        From <strong>{r.senderName}</strong>{r.senderUsername ? ` (@${r.senderUsername})` : ""} · reported by {r.reporterName} · {new Date(r.createdAt).toLocaleString()}
      </p>
      {r.reason && <p className="mt-1 text-sm text-ink-700">Reason: {r.reason}</p>}
      <div className="mt-3">
        {r.resolvedAt ? <span className="text-sm text-ink-600">Resolved {new Date(r.resolvedAt).toLocaleDateString()}</span>
          : <button type="button" disabled={busy === r.id} onClick={() => void resolve(r.id)} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Mark resolved</button>}
      </div>
    </li>)}
  </ul>;
}
