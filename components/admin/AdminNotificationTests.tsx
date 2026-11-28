"use client";

import { useEffect, useState } from "react";
import type { TestGroup, TestItem } from "@/lib/notifications/testMenu";

/** Every notification type (GET /api/app/push-test); Send → a test of it to the admin's own phones (POST { id }). */
export function AdminNotificationTests() {
  const [groups, setGroups] = useState<TestGroup[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/app/push-test", { cache: "no-store" }).then((r) => r.json()).catch(() => null).then((r: { ok?: boolean; groups?: TestGroup[]; message?: string } | null) => {
      if (!live) return;
      if (r?.ok) setGroups(r.groups ?? []); else { setGroups([]); setProblem(r?.message ?? "Couldn't load the notification types."); }
    });
    return () => { live = false; };
  }, []);

  async function send(item: TestItem) {
    setBusy(item.id); setProblem(null); setSent(null);
    const r = await fetch("/api/app/push-test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) })
      .then((x) => x.json()).catch(() => null) as { ok?: boolean; words?: { title: string; body: string }; message?: string } | null;
    setBusy(null);
    if (r?.ok) setSent({ id: item.id, text: r.words ? `${r.words.title} · ${r.words.body}` : "Sent." }); else setProblem(r?.message ?? "Couldn't send.");
  }

  if (!groups) return <p className="text-sm">Loading…</p>;
  return <div className="space-y-6">
    {problem && <p role="alert" className="rounded border border-amber-500 bg-amber-50 p-3 text-sm">{problem}</p>}
    {groups.map((group) => <details key={group.title} className="rounded-xl border border-ink-200 bg-white" open={group === groups[0]}>
      <summary className="cursor-pointer px-4 py-3 font-semibold">{group.title} <span className="text-ink-500">({group.items.length})</span></summary>
      <ul className="divide-y">
        {group.items.map((item) => <li key={item.id} className="flex items-center gap-4 px-4 py-3 text-sm">
          <span className="flex-1"><strong>{item.label}</strong><br /><span className="text-ink-600">{[item.note, `${item.versions} wording${item.versions === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span>
            {sent?.id === item.id && <><br /><span className="text-maroon-700">Sent: {sent.text}</span></>}</span>
          <button type="button" disabled={!!busy} className="rounded bg-maroon-900 px-3 py-1.5 text-white disabled:opacity-50" onClick={() => void send(item)}>{busy === item.id ? "Sending…" : "Send"}</button>
        </li>)}
      </ul>
    </details>)}
  </div>;
}
