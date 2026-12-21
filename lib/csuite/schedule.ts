/**
 * The C-suite morning clock (docs/superpowers/specs/2026-12-21-ai-csuite-design.md section 4), on Central time:
 * facts at 6:30, the email at 7:00, each at most once per Central date. The 5-minute HQ timer asks what's due.
 */
export const FACTS_AT = 390; // 06:30
export const EMAIL_AT = 420; // 07:00

const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function chicagoNow(now: Date): { date: string; minutes: number } {
  const p = Object.fromEntries(parts.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function dueSteps(now: Date, done: { facts: boolean; email: boolean }): ("facts" | "email")[] {
  const { minutes } = chicagoNow(now);
  const steps: ("facts" | "email")[] = [];
  if (minutes >= FACTS_AT && !done.facts) steps.push("facts");
  if (minutes >= EMAIL_AT && !done.email) steps.push("email");
  return steps;
}
