import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/sendEmail";
import { scoreQc, type ChecklistItem } from "./qcScore";
import { chicagoNow, dueSteps } from "./schedule";
import { releaseLinesFrom } from "./releaseLines";
import { canRetake } from "./runRetry";
import { storeWriteupWith, type StoreResult } from "./writeupStore";
import { fetchErrors24h } from "./vercelErrors";
import { buildMorningEmail } from "./morningEmail";
import { buildFactSheet, type AgentReport, type FactSheet } from "./factSheet";
import type { AgentKey } from "./limits";
import type { Writeup } from "./writeup";
import { applyQueueAction, staleReason, type QueueAction } from "./queueRules";

// The C-suite morning (docs/superpowers/specs/2026-12-21-ai-csuite-design.md section 4): the 5-minute HQ timer calls
// runCsuiteIfDue; facts at 6:30 and the email at 7:00 Central each happen once per Central date (a csuite_runs row).

export const REPORT_TO = ["cadebarone00@gmail.com", "Camlatto@hotmail.com", "Balatagolfapp@gmail.com"];
export const QUEUE_URL = "https://www.balatagolfapp.com/admin/hq/queue";
const AGENT_LABELS: Record<AgentKey, string> = { qc: "Launch check", cfo: "Money", cmo: "Marketing", support: "Support and community", sales: "Sales and partnerships" };
const BUILT_AGENTS: AgentKey[] = ["qc"]; // grows as Parts 2 and 3 add agents

type Step = "facts" | "email";
const missingTable = (code: string | undefined) => code === "42P01" || code === "42703" || code === "PGRST205";

export async function claimStep(db: SupabaseClient, runDate: string, step: Step, now = new Date()): Promise<"claimed" | "already" | "not_installed"> {
  const { error } = await db.from("csuite_runs").insert({ run_date: runDate, step, status: "running" });
  if (!error) return "claimed";
  if (error.code === "23505") {
    // A failed step, or one stuck "running" (function killed mid-run), is taken over by exactly one caller (final review #2).
    const row = await db.from("csuite_runs").select("status, started_at").eq("run_date", runDate).eq("step", step).maybeSingle();
    if (!row.data || !canRetake(step, { status: row.data.status, startedAt: row.data.started_at }, now)) return "already";
    const taken = await db.from("csuite_runs").update({ status: "running", started_at: now.toISOString(), finished_at: null })
      .eq("run_date", runDate).eq("step", step).eq("status", row.data.status).eq("started_at", row.data.started_at).select("step");
    return !taken.error && taken.data?.length ? "claimed" : "already";
  }
  if (missingTable(error.code)) return "not_installed";
  throw new Error(`csuite_runs insert failed: ${error.message}`);
}

async function finishStep(db: SupabaseClient, runDate: string, step: Step, status: "done" | "failed", detail: Record<string, unknown>) {
  await db.from("csuite_runs").update({ status, detail, finished_at: new Date().toISOString() }).eq("run_date", runDate).eq("step", step);
}

export async function runFacts(now: Date): Promise<{ status: "ok"; score: number } | { status: "already" } | { status: "not_installed" } | { status: "failed" }> {
  const db = createSupabaseServiceRoleClient();
  const { date } = chicagoNow(now);
  const claim = await claimStep(db, date, "facts", now);
  if (claim !== "claimed") return { status: claim };
  try {
    const checklistRows = await db.from("csuite_checklist").select("slug, grp, label, due_date, done_at").order("sort");
    if (checklistRows.error) throw new Error(checklistRows.error.message);
    const checklist: ChecklistItem[] = (checklistRows.data ?? []).map((r) => ({ slug: r.slug, grp: r.grp, label: r.label, dueDate: r.due_date, done: r.done_at !== null }));

    const release = await db.from("app_releases").select("id, changes").eq("status", "finished").order("finished_at", { ascending: false }).limit(1).maybeSingle();
    let releaseLines: { total: number; confirmed: number } | null = null;
    if (!release.error && release.data) {
      const confirmations = await db.from("csuite_release_confirmations").select("sha").eq("release_id", release.data.id);
      const changes = Array.isArray(release.data.changes) ? (release.data.changes as { sha: string; player: boolean }[]) : [];
      releaseLines = releaseLinesFrom(changes, (confirmations.data ?? []).map((c) => c.sha as string));
    }

    const qc = scoreQc({ today: date, checklist, errors24h: await fetchErrors24h(), releaseLines });
    const saved = await db.from("csuite_agent_reports").upsert({ run_date: date, agent: "qc", score: qc.score, max_score: qc.max, facts: qc });
    if (saved.error) throw new Error(saved.error.message);
    await finishStep(db, date, "facts", "done", { qc: qc.score });
    return { status: "ok", score: qc.score };
  } catch (error) {
    await finishStep(db, date, "facts", "failed", { error: error instanceof Error ? error.message : "unknown" });
    return { status: "failed" };
  }
}

/** Today's reports, with a "didn't run" entry for any built agent that has none. */
async function loadReports(db: SupabaseClient, date: string): Promise<AgentReport[]> {
  const rows = await db.from("csuite_agent_reports").select("agent, score, max_score, facts").eq("run_date", date);
  const byAgent = new Map((rows.data ?? []).map((r) => [r.agent as AgentKey, r]));
  return BUILT_AGENTS.map((agent) => {
    const row = byAgent.get(agent);
    return row
      ? { agent, label: AGENT_LABELS[agent], score: row.score, max: row.max_score, ran: true, facts: row.facts as Record<string, unknown> }
      : { agent, label: AGENT_LABELS[agent], score: null, max: agent === "qc" ? 100 : 10, ran: false, facts: {} };
  });
}

export async function loadFactSheet(now: Date): Promise<{ status: "ok"; factSheet: FactSheet } | { status: "facts_not_ready" } | { status: "not_installed" }> {
  const db = createSupabaseServiceRoleClient();
  const { date } = chicagoNow(now);
  const run = await db.from("csuite_runs").select("status").eq("run_date", date).eq("step", "facts").maybeSingle();
  if (run.error) return missingTable(run.error.code) ? { status: "not_installed" } : { status: "facts_not_ready" };
  if (!run.data || run.data.status === "running") return { status: "facts_not_ready" };
  const waiting = await db.from("csuite_queue").select("id, agent, title").eq("status", "waiting").order("created_at").limit(50);
  const sentBack = await db.from("csuite_queue_events").select("note, at, csuite_queue!inner(id, agent, title)").eq("action", "sent_back")
    .gte("at", new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()).order("at", { ascending: false }).limit(20);
  type Joined = { note: string | null; csuite_queue: { id: string; agent: AgentKey; title: string } };
  return {
    status: "ok",
    factSheet: buildFactSheet({
      date,
      reports: await loadReports(db, date),
      waiting: (waiting.data ?? []) as { id: string; agent: AgentKey; title: string }[],
      sentBack: ((sentBack.data ?? []) as unknown as Joined[]).map((r) => ({ ...r.csuite_queue, note: r.note })),
    }),
  };
}

export async function sendMorningEmailIfDue(now: Date): Promise<{ status: "sent" | "already" | "not_installed" | "failed" }> {
  const db = createSupabaseServiceRoleClient();
  const { date } = chicagoNow(now);
  const claim = await claimStep(db, date, "email", now);
  if (claim !== "claimed") return { status: claim };
  try {
    const writeupRow = await db.from("csuite_writeups").select("writeup").eq("run_date", date).maybeSingle();
    const waiting = await db.from("csuite_queue").select("id", { count: "exact", head: true }).eq("status", "waiting");
    const email = buildMorningEmail({
      date,
      writeup: (writeupRow.data?.writeup as Writeup | undefined) ?? null,
      reports: await loadReports(db, date),
      waitingCount: waiting.count ?? 0,
      queueUrl: QUEUE_URL,
    });
    const results = await Promise.all(REPORT_TO.map((to) => sendEmail({ to, subject: email.subject, html: email.html, text: email.text, idempotencyKey: `csuite-email-${date}-${to.toLowerCase()}` })));
    const sent = results.filter((r) => r.ok).length;
    if (writeupRow.data) await db.from("csuite_writeups").update({ used_in_email: true }).eq("run_date", date);
    await finishStep(db, date, "email", sent > 0 ? "done" : "failed", { sent, of: REPORT_TO.length, withWriteup: Boolean(writeupRow.data) });
    return { status: sent > 0 ? "sent" : "failed" };
  } catch (error) {
    await finishStep(db, date, "email", "failed", { error: error instanceof Error ? error.message : "unknown" });
    return { status: "failed" };
  }
}

/** Called by the 5-minute HQ timer. Never throws: a C-suite problem must not stop the welcome series. */
export async function runCsuiteIfDue(now = new Date()): Promise<{ steps: Step[]; facts?: string; email?: string; error?: string }> {
  try {
    const db = createSupabaseServiceRoleClient();
    const { date } = chicagoNow(now);
    const runs = await db.from("csuite_runs").select("step, status, started_at").eq("run_date", date);
    if (runs.error) return { steps: [], error: missingTable(runs.error.code) ? "not_installed" : "failed" };
    // A step counts as done unless its row may be retried (failed, or stuck running).
    const done = new Set((runs.data ?? []).filter((r) => !canRetake(r.step as Step, { status: r.status, startedAt: r.started_at }, now)).map((r) => r.step as Step));
    const steps = dueSteps(now, { facts: done.has("facts"), email: done.has("email") });
    const out: { steps: Step[]; facts?: string; email?: string } = { steps };
    if (steps.includes("facts")) out.facts = (await runFacts(now)).status;
    if (steps.includes("email")) out.email = (await sendMorningEmailIfDue(now)).status;
    return out;
  } catch {
    return { steps: [], error: "failed" };
  }
}

/** Saves Claude's checked write-up and its drafts together (writeupStore.ts). One write-up per Central date. */
export async function storeWriteup(writeup: Writeup): Promise<StoreResult> {
  const db = createSupabaseServiceRoleClient();
  return storeWriteupWith({
    insertWriteup: async (w) => {
      const { error } = await db.from("csuite_writeups").insert({ run_date: w.date, writeup: w });
      if (!error) return "ok";
      if (error.code === "23505") return "duplicate";
      return missingTable(error.code) ? "not_installed" : "failed";
    },
    insertDrafts: async (rows) => {
      const { data, error } = await db.from("csuite_queue").insert(rows).select("id");
      return error || !data || data.length !== rows.length ? null : data.map((r) => r.id as string);
    },
    insertEvents: async (rows) => !(await db.from("csuite_queue_events").insert(rows)).error,
    deleteWriteup: async (date) => { await db.from("csuite_writeups").delete().eq("run_date", date); },
    emailAlreadySent: async (date) => Boolean((await db.from("csuite_runs").select("step").eq("run_date", date).eq("step", "email").maybeSingle()).data),
  }, writeup);
}

// ---------- Owner screens (HQ Approvals page) ----------

export type BoardItem = { id: string; agent: AgentKey; kind: string; title: string; body: string; status: string; claimedBy: string | null; createdAt: string; updatedAt: string };
export type BoardEvent = { itemId: string; title: string; action: string; actor: string | null; note: string | null; at: string };
export type BoardChecklist = { slug: string; grp: "apple" | "launch"; label: string; dueDate: string | null; doneAt: string | null; note: string | null };
export type BoardRelease = { id: string; version: string | null; buildNumber: string | null; lines: { sha: string; subject: string; confirmed: boolean }[] } | null;
export type Board = {
  setUp: boolean;
  today: { date: string; reports: AgentReport[]; factsDone: boolean; emailSent: boolean; writeupReceived: boolean };
  waiting: BoardItem[]; history: BoardEvent[]; checklist: BoardChecklist[]; release: BoardRelease;
};

export async function loadBoard(now = new Date()): Promise<Board> {
  const db = createSupabaseServiceRoleClient();
  const { date } = chicagoNow(now);
  const runs = await db.from("csuite_runs").select("step").eq("run_date", date);
  const empty: Board = { setUp: false, today: { date, reports: [], factsDone: false, emailSent: false, writeupReceived: false }, waiting: [], history: [], checklist: [], release: null };
  if (runs.error) return empty;
  const steps = new Set((runs.data ?? []).map((r) => r.step as string));
  const [writeup, waiting, history, checklist, release] = await Promise.all([
    db.from("csuite_writeups").select("run_date").eq("run_date", date).maybeSingle(),
    db.from("csuite_queue").select("id, agent, kind, title, body, status, claimed_by, created_at, updated_at").eq("status", "waiting").order("created_at").limit(100),
    db.from("csuite_queue_events").select("item_id, action, actor, note, at, csuite_queue!inner(title)").order("at", { ascending: false }).limit(200),
    db.from("csuite_checklist").select("slug, grp, label, due_date, done_at, note").order("sort"),
    db.from("app_releases").select("id, version, build_number, changes").eq("status", "finished").order("finished_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  let boardRelease: BoardRelease = null;
  if (!release.error && release.data) {
    const confirmed = await db.from("csuite_release_confirmations").select("sha").eq("release_id", release.data.id);
    const done = new Set((confirmed.data ?? []).map((c) => c.sha as string));
    const changes = Array.isArray(release.data.changes) ? (release.data.changes as { sha: string; subject: string; player: boolean }[]) : [];
    boardRelease = { id: release.data.id, version: release.data.version, buildNumber: release.data.build_number, lines: changes.filter((c) => c.player).map((c) => ({ sha: c.sha, subject: c.subject, confirmed: done.has(c.sha) })) };
  }
  type EventRow = { item_id: string; action: string; actor: string | null; note: string | null; at: string; csuite_queue: { title: string } };
  return {
    setUp: true,
    today: { date, reports: await loadReports(db, date), factsDone: steps.has("facts"), emailSent: steps.has("email"), writeupReceived: Boolean(writeup.data) },
    waiting: (waiting.data ?? []).map((r) => ({ id: r.id, agent: r.agent, kind: r.kind, title: r.title, body: r.body, status: r.status, claimedBy: r.claimed_by, createdAt: r.created_at, updatedAt: r.updated_at })),
    history: ((history.data ?? []) as unknown as EventRow[]).map((e) => ({ itemId: e.item_id, title: e.csuite_queue.title, action: e.action, actor: e.actor, note: e.note, at: e.at })),
    checklist: (checklist.data ?? []).map((c) => ({ slug: c.slug, grp: c.grp, label: c.label, dueDate: c.due_date, doneAt: c.done_at, note: c.note })),
    release: boardRelease,
  };
}

export async function actOnQueueItem(id: string, action: QueueAction, seenUpdatedAt: string | undefined): Promise<{ ok: true } | { ok: false; reason: string }> {
  const db = createSupabaseServiceRoleClient();
  const found = await db.from("csuite_queue").select("status, claimed_by, updated_at").eq("id", id).maybeSingle();
  if (found.error || !found.data) return { ok: false, reason: "That item wasn't found." };
  const stale = staleReason(found.data.updated_at, seenUpdatedAt);
  if (stale) return { ok: false, reason: stale };
  const result = applyQueueAction({ status: found.data.status, claimedBy: found.data.claimed_by }, action);
  if (!result.ok) return result;
  const update: Record<string, unknown> = { status: result.next.status, claimed_by: result.next.claimedBy, updated_at: new Date().toISOString() };
  if (result.next.body !== undefined) update.body = result.next.body;
  // Only change it if nobody else decided it in the meantime.
  const saved = await db.from("csuite_queue").update(update).eq("id", id).eq("status", "waiting").eq("updated_at", found.data.updated_at).select("id");
  if (saved.error || !saved.data?.length) return { ok: false, reason: "Someone else just decided this item. Refresh to see it." };
  await db.from("csuite_queue_events").insert({ item_id: id, action: result.event.action, actor: action.actor, note: result.event.note });
  return { ok: true };
}

export async function setChecklistItem(slug: string, done: boolean, note: string | null, actor: string): Promise<boolean> {
  const db = createSupabaseServiceRoleClient();
  const saved = await db.from("csuite_checklist").update({ done_at: done ? new Date().toISOString() : null, done_by: done ? actor : null, note }).eq("slug", slug).select("slug");
  return !saved.error && Boolean(saved.data?.length);
}

export async function setReleaseConfirmed(releaseId: string, sha: string, confirmed: boolean, actor: string): Promise<boolean> {
  const db = createSupabaseServiceRoleClient();
  const result = confirmed
    ? await db.from("csuite_release_confirmations").upsert({ release_id: releaseId, sha, confirmed_by: actor })
    : await db.from("csuite_release_confirmations").delete().eq("release_id", releaseId).eq("sha", sha);
  return !result.error;
}
