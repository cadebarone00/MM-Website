"use client";

import { useCallback, useEffect, useState } from "react";
import type { Board, BoardItem } from "@/lib/csuite/csuiteServer";
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from "../HqUi";
import s from "../hq.module.css";

const NOT_SET_UP = "Run supabase/csuite_core.sql in the Supabase SQL Editor (after supabase/app_releases.sql). The first morning run shows up here after 6:30 AM Central.";
const AGENT_NAMES: Record<string, string> = { qc: "QC", cfo: "CFO", cmo: "CMO", support: "Support", sales: "Sales" };
const ACTION_WORDS: Record<string, string> = { created: "Drafted", claimed: "Claimed", approved: "Approved", sent_back: "Sent back", edited: "Edited" };
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function call<T>(method: "GET" | "POST", body?: unknown): Promise<T> {
  const reply = await fetch("/api/admin/csuite", { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const json = await reply.json().catch(() => ({ ok: false, error: "Couldn't reach the server." })) as { ok?: boolean; error?: string } & T;
  if (!json.ok) throw new Error(json.error ?? "Something went wrong.");
  return json;
}

/**
 * HQ → Approvals (docs/superpowers/specs/2026-12-21-ai-csuite-design.md sections 7 and 9). Cade and Cam only.
 * Today's agents, everything waiting for a yes, the QC checklist, the latest release lines to confirm, and the history.
 */
export function QueueBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { call<{ board: Board }>("GET").then((r) => setBoard(r.board)).catch((e: Error) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const act = async (body: unknown) => { setError(""); try { await call("POST", body); load(); } catch (e) { setError((e as Error).message); } };

  const header = <PageHeader eyebrow="Operations" title="Approvals" description="What the AI team drafted, waiting for a yes or a send-back. Nothing posts, sends or spends until one of you approves it." />;
  if (!board) return <>{header}{error ? <p className={s.toast} role="alert">{error}</p> : <HqLoading />}</>;
  const t = board.today;
  return <>
    {header}
    {error && <p className={s.toast} role="alert">{error}</p>}
    {!board.setUp && <p className={s.notice} role="status">{NOT_SET_UP}</p>}

    <Panel title="This morning" subtitle={`Facts ${t.factsDone ? "ran" : "haven't run yet"}. Claude's write-up ${t.writeupReceived ? "came in" : "hasn't come in"}. The email ${t.emailSent ? "went out" : "hasn't gone out yet"}.`}>
      <div className={s.rows}>{t.reports.map((r) => <div className={s.row} key={r.agent}>
        <div className={s.rowText}><strong>{r.label}</strong><p>{r.ran ? "Ran this morning." : "Didn't run this morning."}</p></div>
        <span className={s.rowValue}>{r.score === null ? "No score" : `${r.score} / ${r.max}`}</span>
      </div>)}</div>
    </Panel>

    <div style={{ height: 20 }} />
    <Panel title={`Waiting for you (${board.waiting.length})`} subtitle="Claim it so the other person knows you've got it.">
      {!board.waiting.length
        ? <EmptyState title="Nothing waiting" description="New drafts show up here after the morning write-up." />
        : <div style={{ display: "grid", gap: 14, padding: 16 }}>{board.waiting.map((item) => <QueueCard key={item.id} item={item} act={act} />)}</div>}
    </Panel>

    <div style={{ height: 20 }} />
    <Panel title="QC checklist" subtitle="Ticks feed the launch check score every morning.">
      <div className={s.rows}>{board.checklist.map((c) => <label className={s.row} key={c.slug} style={{ cursor: "pointer" }}>
        <input type="checkbox" checked={c.doneAt !== null} onChange={(e) => void act({ op: "check", slug: c.slug, done: e.target.checked })} />
        <span className={s.rowText}><strong>{c.label}</strong><p>{c.grp === "apple" ? "Apple must-have" : "Launch checklist"}{c.dueDate ? `, due ${c.dueDate}` : ""}{c.doneAt ? `, done ${when(c.doneAt)}` : ""}</p></span>
      </label>)}</div>
    </Panel>

    <div style={{ height: 20 }} />
    <Panel title="Release notes check" subtitle={board.release ? `Build ${board.release.version ?? "?"} (${board.release.buildNumber ?? "?"}). Tick each line once you've seen it really shipped.` : "No finished app build yet."}>
      {!board.release?.lines.length
        ? <EmptyState title="Nothing to confirm" description="Player-facing lines from the newest finished build show up here." />
        : <div className={s.rows}>{board.release.lines.map((line) => <label className={s.row} key={line.sha} style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={line.confirmed} onChange={(e) => void act({ op: "confirm_release", releaseId: board.release!.id, sha: line.sha, confirmed: e.target.checked })} />
          <span className={s.rowText}><strong>{line.subject}</strong></span>
        </label>)}</div>}
    </Panel>

    <div style={{ height: 20 }} />
    <Panel title="History" subtitle="Every decision, who made it and when. Kept for good.">
      {!board.history.length
        ? <EmptyState title="No history yet" description="Approvals and send-backs are recorded here." />
        : <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th scope="col">When</th><th scope="col">Item</th><th scope="col">What happened</th><th scope="col">Note</th></tr></thead>
          <tbody>{board.history.map((e, i) => <tr key={`${e.itemId}-${i}`}><td>{when(e.at)}</td><td>{e.title}</td><td>{ACTION_WORDS[e.action] ?? e.action}</td><td>{e.note ?? ""}</td></tr>)}</tbody>
        </table></div>}
    </Panel>
  </>;
}

function QueueCard({ item, act }: { item: BoardItem; act: (body: unknown) => Promise<void> }) {
  const [mode, setMode] = useState<"view" | "edit" | "back">("view");
  const [text, setText] = useState(item.body);
  const [note, setNote] = useState("");
  const send = (action: Record<string, unknown>) => act({ op: "queue", id: item.id, seenUpdatedAt: item.updatedAt, action });
  return <article style={{ border: "1px solid var(--hq-line)", borderRadius: 6, padding: 14, background: "white", minWidth: 0 }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
      <Badge tone="gold">{AGENT_NAMES[item.agent] ?? item.agent}</Badge><small className={s.fine}>{item.kind}</small>
      {item.claimedBy && <Badge tone="green">Claimed</Badge>}
    </div>
    <strong style={{ display: "block", fontSize: 13, marginBottom: 6 }}>{item.title}</strong>
    {mode === "edit"
      ? <div className={s.form} style={{ padding: 0 }}><textarea value={text} onChange={(e) => setText(e.target.value)} /></div>
      : <p style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.body}</p>}
    {mode === "back" && <div className={s.form} style={{ padding: "10px 0 0" }}><label>What should change?<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Make it shorter and mention Palm Springs." /></label></div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
      {mode === "view" && <>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={() => void send({ type: "approve" })}>Approve</button>
        <button type="button" className={s.button} onClick={() => setMode("edit")}>Edit</button>
        <button type="button" className={s.button} onClick={() => setMode("back")}>Send back</button>
        <button type="button" className={s.button} onClick={() => void send({ type: "claim" })}>I&apos;ve got it</button>
      </>}
      {mode === "edit" && <>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={() => void send({ type: "edit", body: text }).then(() => setMode("view"))}>Save edit</button>
        <button type="button" className={s.button} onClick={() => { setText(item.body); setMode("view"); }}>Cancel</button>
      </>}
      {mode === "back" && <>
        <button type="button" className={`${s.button} ${s.primary}`} disabled={!note.trim()} onClick={() => void send({ type: "send_back", note })}>Send back</button>
        <button type="button" className={s.button} onClick={() => setMode("view")}>Cancel</button>
      </>}
    </div>
  </article>;
}
