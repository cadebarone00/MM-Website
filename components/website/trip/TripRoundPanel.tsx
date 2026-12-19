import type { ReactNode } from "react";
import { Panel } from "@/components/admin/hq/HqUi";
import { teeColor } from "@/components/admin/hq/courses/ScorecardTab";
import { showTeeTime, type ScheduleRow } from "@/lib/website/tripSchedule";
import hq from "@/components/admin/hq/hq.module.css";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import s from "./tripSchedule.module.css";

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

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

/**
 * The open round on the Golf Schedule tab, beside the table. Read-only for now: `editable` says whether this viewer may
 * change it (the next step adds the editing controls), and each fact is its own line so a control can replace it in place.
 */
export function TripRoundPanel({ row }: { row: ScheduleRow | null; editable: boolean }) {
  if (!row) return <Panel title="Round details"><p className={s.pick}>Pick a round to see its details.</p></Panel>;
  return <Panel title={`Round ${row.number}`}>
    <dl className={s.facts}>
      <Fact label="Course">{row.course ?? <span className={s.dash}>Course not picked yet</span>}{row.place && <small>{row.place}</small>}</Fact>
      <Fact label="Tee box">{row.tee ? <><TeeDot tee={row.tee} />{row.tee}</> : <Dash />}</Fact>
      <Fact label="Yards">{row.yards !== null ? showYards(row.yards) : <Dash />}</Fact>
      <Fact label="Par">{row.par ?? <Dash />}</Fact>
      {row.rating !== null && <Fact label="Rating">{row.rating}</Fact>}
      {row.slope !== null && <Fact label="Slope">{row.slope}</Fact>}
      <Fact label="Day">Day {row.day + 1}<small>{dayHeading(row.date)}</small></Fact>
      <Fact label="Tee times">{row.teeTimes.length ? <Parts items={row.teeTimes.map(showTeeTime)} /> : <Dash />}</Fact>
      <Fact label="Start">Starts on hole {row.startHole}</Fact>
      <Fact label="Format">{row.format ? <Parts items={formatParts(row.format)} /> : <Dash />}</Fact>
    </dl>
    {row.locks.reason && <p className={`${hq.notice} ${s.lock}`} role="status">{row.locks.reason}</p>}
  </Panel>;
}
