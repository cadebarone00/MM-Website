import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";
import { authBanDuration, banIsOn, banProblem, banUntil, type BanRow } from "./bans.ts";

/**
 * Moderation on the server (owner 2026-12-21; Apple Guideline 1.2): bans, comment reports for HQ, and the email that
 * tells the team a report came in. Tables: supabase/account_bans.sql (+ the existing dm_reports and
 * live_round_comment_reports). Before that SQL is run, nobody counts as banned and comment reports can't be resolved.
 */
const db = () => createSupabaseServiceRoleClient();

/** Plain-words reason this person can't post right now, or null. A database problem never stops anyone posting. */
export async function postingBanProblem(profileId: string): Promise<string | null> {
  const { data, error } = await db().from("account_bans").select("until, lifted_at").eq("profile_id", profileId).is("lifted_at", null);
  if (error) return null;
  return banProblem((data ?? []) as BanRow[], Date.now());
}

type Done = { ok: true } | { ok: false; error: string };

/** HQ bans someone by username: no posting at once, signed out everywhere, and no logging in until it ends. */
export async function banAccount(adminId: string, username: string, days: number | null, reason: string | null): Promise<Done> {
  const name = username.trim().replace(/^@/, "");
  if (!name) return { ok: false, error: "Which username?" };
  const { data: person, error } = await db().from("profiles").select("id, platform_role").ilike("username", name.replace(/[%_\\]/g, "\\$&")).maybeSingle();
  if (error) return { ok: false, error: "Couldn't look that username up." };
  const target = person as { id: string; platform_role: string | null } | null;
  if (!target) return { ok: false, error: `No one has the username @${name}.` };
  if (target.id === adminId || target.platform_role === "admin") return { ok: false, error: "Admins can't be banned here." };
  const saved = await db().from("account_bans").insert({ profile_id: target.id, until: banUntil(days, Date.now()), reason: reason?.slice(0, 500) || null, banned_by: adminId });
  if (saved.error) return { ok: false, error: "Couldn't save the ban. Has supabase/account_bans.sql been run?" };
  const auth = await db().auth.admin.updateUserById(target.id, { ban_duration: authBanDuration(days) });
  if (auth.error) console.error("Ban: auth ban failed", auth.error.message);
  const out = await db().rpc("account_ban_end_sessions", { p_profile: target.id });
  if (out.error) console.error("Ban: sign-out failed", out.error.message);
  return { ok: true };
}

/** Undo a ban early: they can log in and post again. */
export async function liftBan(adminId: string, banId: string): Promise<Done> {
  const { data, error } = await db().from("account_bans").update({ lifted_at: new Date().toISOString(), lifted_by: adminId }).eq("id", banId).is("lifted_at", null).select("profile_id").maybeSingle();
  if (error || !data) return { ok: false, error: "Couldn't lift that ban." };
  const profileId = (data as { profile_id: string }).profile_id;
  const others = await db().from("account_bans").select("until, lifted_at").eq("profile_id", profileId).is("lifted_at", null);
  if (!banProblem((others.data ?? []) as BanRow[], Date.now())) await db().auth.admin.updateUserById(profileId, { ban_duration: "none" });
  return { ok: true };
}

export type ActiveBan = { id: string; name: string; username: string | null; until: string | null; reason: string | null; createdAt: string };
/** Bans that are on right now, newest first (empty before the SQL is run). */
export async function activeBans(): Promise<ActiveBan[]> {
  const { data, error } = await db().from("account_bans").select("id, profile_id, until, reason, created_at, lifted_at").is("lifted_at", null).order("created_at", { ascending: false }).limit(200);
  if (error) return [];
  const rows = ((data ?? []) as (BanRow & { id: string; profile_id: string; reason: string | null; created_at: string })[]).filter((r) => banIsOn(r, Date.now()));
  const people = await names(rows.map((r) => r.profile_id));
  return rows.map((r) => ({ id: r.id, name: people.get(r.profile_id)?.name ?? "Deleted account", username: people.get(r.profile_id)?.username ?? null, until: r.until, reason: r.reason, createdAt: r.created_at }));
}

async function names(ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, { name: string; username: string | null }>();
  if (!unique.length) return map;
  const { data } = await db().from("profiles").select("id, display_name, username").in("id", unique);
  for (const p of (data ?? []) as { id: string; display_name: string | null; username: string | null }[]) map.set(p.id, { name: p.display_name || "Golfer", username: p.username });
  return map;
}

export type CommentReport = { id: string; text: string; createdAt: string; resolvedAt: string | null; deleted: boolean;
  authorName: string; authorUsername: string | null; reporterName: string; reports: number };
/** Reported round comments, one row per comment (waiting ones first), for HQ. */
export async function commentReports(): Promise<CommentReport[]> {
  type Row = { comment_id: string; reporter: string; created_at: string; resolved_at: string | null };
  const reply = await db().from("live_round_comment_reports").select("comment_id, reporter, created_at, resolved_at").order("created_at", { ascending: false }).limit(300);
  let reports = (reply.data ?? []) as Row[];
  if (reply.error) {
    // supabase/account_bans.sql not run yet: no resolved_at column.
    const fallback = await db().from("live_round_comment_reports").select("comment_id, reporter, created_at").order("created_at", { ascending: false }).limit(300);
    if (fallback.error) return [];
    reports = ((fallback.data ?? []) as Omit<Row, "resolved_at">[]).map((r) => ({ ...r, resolved_at: null }));
  }
  if (!reports.length) return [];
  const ids = [...new Set(reports.map((r) => r.comment_id))];
  const { data: comments } = await db().from("live_round_comments").select("id, author, body, deleted_at").in("id", ids);
  const byId = new Map(((comments ?? []) as { id: string; author: string; body: string; deleted_at: string | null }[]).map((c) => [c.id, c]));
  const people = await names([...reports.map((r) => r.reporter), ...[...byId.values()].map((c) => c.author)]);
  const out: CommentReport[] = [];
  for (const id of ids) {
    const mine = reports.filter((r) => r.comment_id === id);
    const comment = byId.get(id);
    const first = mine[mine.length - 1];
    out.push({ id, text: comment?.body ?? "(comment removed)", createdAt: first.created_at, resolvedAt: mine.every((r) => r.resolved_at) ? mine[0].resolved_at : null,
      deleted: Boolean(comment?.deleted_at), authorName: comment ? people.get(comment.author)?.name ?? "Deleted account" : "Deleted account",
      authorUsername: comment ? people.get(comment.author)?.username ?? null : null, reporterName: people.get(first.reporter)?.name ?? "Deleted account", reports: mine.length });
  }
  return out.sort((a, b) => Number(Boolean(a.resolvedAt)) - Number(Boolean(b.resolvedAt)) || Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Mark every report on a comment dealt with; `remove` also takes the comment down. */
export async function resolveCommentReport(adminId: string, commentId: string, remove: boolean): Promise<Done> {
  if (remove) {
    const gone = await db().from("live_round_comments").update({ deleted_at: new Date().toISOString() }).eq("id", commentId).is("deleted_at", null);
    if (gone.error) return { ok: false, error: "Couldn't remove the comment." };
  }
  const { error } = await db().from("live_round_comment_reports").update({ resolved_at: new Date().toISOString(), resolved_by: adminId }).eq("comment_id", commentId).is("resolved_at", null);
  return error ? { ok: false, error: "Couldn't save. Has supabase/account_bans.sql been run?" } : { ok: true };
}

/** After a Messages report is saved: email the team with the reported words. */
export async function alertReportedMessage(reporter: string, messageId: string): Promise<void> {
  const { data } = await db().from("dm_reports").select("message_text").eq("reporter", reporter).eq("message_id", messageId).maybeSingle();
  await alertNewReport("message", (data as { message_text?: string } | null)?.message_text ?? "");
}

/** Who hears about a new report (Vercel REPORT_ALERT_EMAILS, comma-separated; default the Balata inbox). */
export const reportAlertEmails = () => (process.env.REPORT_ALERT_EMAILS || "balatagolfapp@gmail.com").split(",").map((e) => e.trim()).filter((e) => /^\S+@\S+\.\S+$/.test(e));

/** Email the team that something was reported (Apple: act within 24 hours). Never throws; never blocks the report. */
export async function alertNewReport(kind: "message" | "comment", text: string): Promise<void> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.balatagolfapp.com").replace(/\/$/, "");
  const link = `${site}/admin/message-reports`;
  const quote = text.length > 300 ? `${text.slice(0, 300)}…` : text;
  const subject = `Balata: a ${kind} was reported (deal with it within 24 hours)`;
  const body = `Someone reported a ${kind} on Balata.\n\n"${quote}"\n\nReview it, remove it or ban the person here, within 24 hours:\n${link}`;
  const html = `<p>Someone reported a ${kind} on Balata.</p><blockquote>${escapeHtml(quote)}</blockquote><p>Review it, remove it or ban the person within 24 hours: <a href="${link}">${link}</a></p>`;
  await Promise.all(reportAlertEmails().map((to) => sendEmail({ to, subject, html, text: body }).catch(() => undefined)));
}
