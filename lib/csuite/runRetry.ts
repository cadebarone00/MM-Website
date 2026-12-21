import { chicagoNow } from "./schedule.ts";

/**
 * When a morning step's row may be taken over by the next timer call (final review #2): a failed step, or one stuck
 * "running" for over 10 minutes (the function was killed mid-run). The email stops retrying at 9:00 AM Central.
 */
export const STUCK_MINUTES = 10;
export const EMAIL_RETRY_UNTIL = 540; // 09:00

export function canRetake(step: "facts" | "email", row: { status: string; startedAt: string }, now: Date): boolean {
  if (row.status === "done") return false;
  if (step === "email" && chicagoNow(now).minutes >= EMAIL_RETRY_UNTIL) return false;
  if (row.status === "failed") return true;
  return now.getTime() - new Date(row.startedAt).getTime() > STUCK_MINUTES * 60 * 1000;
}
