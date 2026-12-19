"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { Badge, EmptyState, Panel } from "@/components/admin/hq/HqUi";
import { scheduleRows, showTeeTime, type RoundTag, type ScheduleRow } from "@/lib/website/tripSchedule";
import { useTripSetupSave } from "@/lib/website/useTripSetupSave";
import type { WebsiteTrip } from "@/lib/website/tripDashboard";
import { Dash, Parts, TeeDot, TripRoundPanel, dayHeading, formatParts, showYards } from "./TripRoundPanel";
import hq from "@/components/admin/hq/hq.module.css";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import s from "./tripSchedule.module.css";

/** The viewer's own date, "YYYY-MM-DD" (rounds are planned in the trip's local days). */
export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const noSubscribe = () => () => {};
/** The server can't know the viewer's date, so the first paint uses its own and the browser's follows right after (no hydration mismatch). */
const serverToday = () => new Date().toISOString().slice(0, 10);

const TAG_TONE: Record<RoundTag, "green" | "red" | "neutral" | "gold"> = { Ready: "green", Live: "red", Played: "neutral", "Needs a course": "gold", "Needs a tee box": "gold" };
const COLUMNS = 8;

/**
 * Website trip page → Golf Schedule: the trip's rounds by day in an HQ table, and the open round (`?round=<day>-<slot>`)
 * in a panel beside it. Built from the saver's live settings, so a save shows at once. Mount it keyed by trip id.
 */
export function TripScheduleTab({ data, round, sampleQuery }: { data: WebsiteTrip; round: string | null; sampleQuery: string }) {
  const pathname = usePathname();
  const today = useSyncExternalStore(noSubscribe, localToday, serverToday);
  const { values, basis } = useTripSetupSave(data.trip.id, data.setup, !!sampleQuery);
  const schedule = useMemo(() => scheduleRows(values, basis, today, data.scoring, data.teeYards), [values, basis, today, data.scoring, data.teeYards]);
  const sample = sampleQuery ? "&sample=1" : "";
  const roundHref = (key: string) => `${pathname}?tab=schedule&round=${key}${sample}`;
  // "new" (a round being added) opens nothing here yet.
  const open = round && round !== "new" ? schedule.days.flatMap((d) => d.rows).find((r) => r.key === round) ?? null : null;
  const editable = data.canEdit && data.setup.available;
  const add = editable && schedule.canAdd ? <Link className={hq.button} href={roundHref("new")} scroll={false} replace>+ Add round</Link> : undefined;

  return <>
    {/* A div, not a p: HQ resets every p's margin, and the notice needs its own space below it. */}
    {!data.setup.available && <div className={hq.notice} role="status">This trip&apos;s settings can&apos;t be saved on this database yet, so the schedule is view-only.</div>}
    <div className={`${c.workspace} ${s.layout}`}>
      <Panel title="Golf Schedule" action={add}>
        {schedule.count === 0
          ? <EmptyState title="No rounds yet." description={data.canEdit ? "Add the first round to start the schedule." : "The organizer hasn't added rounds yet."} />
          : <div className={hq.tableWrap}><table className={hq.table}>
            <thead><tr>
              <th scope="col">#</th><th scope="col">Course</th><th scope="col">Tee</th><th scope="col" className={hq.numeric}>Yards</th>
              <th scope="col" className={hq.numeric}>Par</th><th scope="col">Tee times</th><th scope="col">Format</th><th scope="col">Status</th>
            </tr></thead>
            {schedule.days.filter((d) => d.rows.length > 0).map((d) => <tbody key={d.index}>
              <tr className={s.dayRow}><th scope="colgroup" colSpan={COLUMNS}>{dayHeading(d.date)}</th></tr>
              {d.rows.map((row) => <RoundRow key={row.key} row={row} href={roundHref(row.key)} open={row.key === open?.key} />)}
            </tbody>)}
          </table></div>}
      </Panel>
      <aside className={`${c.sidePanel} ${s.side}`} aria-label="Round details">
        <TripRoundPanel row={open} editable={editable} />
      </aside>
    </div>
  </>;
}

function RoundRow({ row, href, open }: { row: ScheduleRow; href: string; open: boolean }) {
  return <tr className={s.row} aria-current={open ? "true" : undefined}>
    <td className={s.number}>{row.number}</td>
    <td>
      <Link href={href} scroll={false} replace className={row.course ? undefined : s.unset}>{row.course ?? "Course not picked yet"}</Link>
      {row.place && <small>{row.place}</small>}
    </td>
    <td>{row.tee ? <><TeeDot tee={row.tee} />{row.tee}</> : <Dash />}</td>
    <td className={hq.numeric}>{row.yards !== null ? showYards(row.yards) : <Dash />}</td>
    <td className={hq.numeric}>{row.par ?? <Dash />}</td>
    <td>{row.teeTimes.length ? <Parts items={row.teeTimes.map(showTeeTime)} /> : <Dash />}</td>
    <td>{row.format ? <Parts items={formatParts(row.format)} /> : <Dash />}</td>
    <td><span className={s.badges}>
      <Badge tone={TAG_TONE[row.tag]}>{row.tag}</Badge>
      {row.locks.round && <span title={row.locks.reason ?? undefined}><Badge tone="neutral">Locked</Badge></span>}
    </span></td>
  </tr>;
}
