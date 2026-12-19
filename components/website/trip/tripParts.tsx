import { teeColor } from "@/components/admin/hq/courses/ScorecardTab";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import s from "./tripSchedule.module.css";

/** Small pieces shared by the Golf Schedule tab's table, round panel and tee table (one way imports, no cycles). */

/** The viewer's own date, "YYYY-MM-DD" (rounds are planned in the trip's local days). */
export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** "2027-02-04" → "Thu Feb 4". Read at noon local time so the day never slips. */
export function dayHeading(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const part = (options: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", options);
  return `${part({ weekday: "short" })} ${part({ month: "short" })} ${part({ day: "numeric" })}`;
}

/** 6037 → "6,037". */
export const showYards = (yards: number) => yards.toLocaleString("en-US");

/** Shown where a column would otherwise be empty. */
export const Dash = () => <span className={s.dash}>–</span>;

/** Short pieces side by side with space between (the owner's rule: never join them with a dot). */
export function Parts({ items }: { items: string[] }) {
  return <span className={s.parts}>{items.map((item, i) => <span key={i}>{i > 0 && " "}{item}</span>)}</span>;
}

/** The format line comes joined with " · " (roundFormatLine); the page shows its parts separately instead. */
export const formatParts = (format: string) => format.split(" · ").filter(Boolean);

export const TeeDot = ({ tee }: { tee: string }) => <span className={c.teeDot} style={{ background: teeColor(tee) }} aria-hidden />;
