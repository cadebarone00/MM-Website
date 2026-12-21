"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Board } from "@/lib/csuite/csuiteServer";
import { Panel } from "../HqUi";
import s from "../hq.module.css";

/**
 * Top of HQ Overview, Cade and Cam only: how each AI agent did this morning and how many drafts are waiting.
 * Anyone else gets a 404 from /api/admin/csuite, and this box simply isn't shown.
 */
export function AgentStatusBox() {
  const [board, setBoard] = useState<Board | null>(null);
  useEffect(() => {
    fetch("/api/admin/csuite").then((r) => (r.ok ? r.json() : null)).then((json) => { if (json?.ok) setBoard(json.board as Board); }).catch(() => {});
  }, []);
  if (!board) return null;
  const waiting = board.waiting.length;
  return <div style={{ marginBottom: 20 }}>
    <Panel title="AI team this morning" subtitle={board.setUp ? `${waiting} ${waiting === 1 ? "draft is" : "drafts are"} waiting for a yes.` : "Not set up yet. Run supabase/csuite_core.sql."}
      action={<Link className={s.textLink} href="/admin/hq/queue">Open Approvals</Link>}>
      <div className={s.rows}>{board.today.reports.map((r) => <div className={s.row} key={r.agent}>
        <div className={s.rowText}><strong>{r.label}</strong><p>{r.ran ? "Ran this morning." : "Didn't run this morning."}</p></div>
        <span className={s.rowValue}>{r.score === null ? "No score" : `${r.score} / ${r.max}`}</span>
      </div>)}</div>
    </Panel>
  </div>;
}
