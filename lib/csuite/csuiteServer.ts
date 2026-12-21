import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/sendEmail";
import { scoreQc, type ChecklistItem } from "./qcScore";
import { chicagoNow, dueSteps } from "./schedule";
import { releaseLinesFrom } from "./releaseLines";
import { fetchErrors24h } from "./vercelErrors";
import { buildMorningEmail } from "./morningEmail";
import { buildFactSheet, type AgentReport, type FactSheet } from "./factSheet";
import type { AgentKey } from "./limits";
import type { Writeup } from "./writeup";

// The C-suite morning (docs/superpowers/specs/2026-12-21-ai-csuite-design.md section 4): the 5-minute HQ timer calls
// runCsuiteIfDue; facts at 6:30 and the email at 7:00 Central each happen once per Central date (a csuite_runs row).

export const REPORT_TO = ["cadebarone00@gmail.com", "Camlatto@hotmail.com", "Balatagolfapp@gmail.com"];
export const QUEUE_URL = "https://www.balatagolfapp.com/admin/hq/queue";
const AGENT_LABELS: Record<AgentKey, string> = { qc: "Launch check", cfo: "Money", cmo: "Marketing", support: "Support and community", sales: "Sales and partnerships" };
const BUILT_AGENTS: AgentKey[] = ["qc"]; // grows as Parts 2 and 3 add agents

type Step = "facts" | "email";
const missingTable = (code: string | undefined) => code === "42P01" || code === "42703" || code === "PGRST205";

export async function claimStep(db: SupabaseClient, runDate: string, step: Step): Promise<"claimed" | "already" | "not_installed"> {
  const { error } = await db.from("csuite_runs").insert({ run_date: runDate, step, status: "running" });
  if (!error) return "claimed";
  if (error.code === "23505") return "already";
  if (missingTable(error.code)) return "not_installed";
  throw new Error(`csuite_runs insert failed: ${error.message}`);
}

async function finishStep(db: SupabaseClient, runDate: string, step: Step, status: "done" | "failed", detail: Record<string, unknown>) {
  await db.from("csuite_runs").update({ status, detail, finished_at: new Date().toISOString() }).eq("run_date", runDate).eq("step", step);
}

export async function runFacts(now: Date): Promise<{ status: "ok"; score: number } | { status: "already" } | { status: "not_installed" } | { status: "failed" }> {
  const db = createSupabaseServiceRoleClient();
  const { date } = chicagoNow(now);
  const claim = await claimStep(db, date, "facts");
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
  const claim = await claimStep(db, date, "email");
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
    const runs = await db.from("csuite_runs").select("step").eq("run_date", date);
    if (runs.error) return { steps: [], error: missingTable(runs.error.code) ? "not_installed" : "failed" };
    const done = new Set((runs.data ?? []).map((r) => r.step as Step));
    const steps = dueSteps(now, { facts: done.has("facts"), email: done.has("email") });
    const out: { steps: Step[]; facts?: string; email?: string } = { steps };
    if (steps.includes("facts")) out.facts = (await runFacts(now)).status;
    if (steps.includes("email")) out.email = (await sendMorningEmailIfDue(now)).status;
    return out;
  } catch {
    return { steps: [], error: "failed" };
  }
}
