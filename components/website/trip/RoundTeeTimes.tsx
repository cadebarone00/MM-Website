"use client";

import { nextTeeTime } from "@/lib/website/tripRoundDraft";
import hq from "@/components/admin/hq/hq.module.css";
import s from "./tripSchedule.module.css";

const MAX_TEE_TIMES = 16;

/**
 * A round's tee times, one per group, stored as 24-hour "HH:MM" (what the app saves and what a time field gives), kept in
 * the order added. `fixed`: the round is locked, so none can be added, removed or changed. `started(i)`: that group has
 * started, so its time is shown but not editable, and no group up to it can be removed.
 */
export function RoundTeeTimes({ teeTimes, onChange, fixed, started, disabled }: {
  teeTimes: string[]; onChange: (teeTimes: string[]) => void; fixed: boolean; started: (index: number) => boolean; disabled: boolean;
}) {
  const set = (i: number, value: string) => { if (value) onChange(teeTimes.map((t, j) => (j === i ? value : t))); };
  // Groups match their started state by position, so removing one at or before the last started group would shift it.
  const lastStarted = teeTimes.reduce((last, _, i) => (started(i) ? i : last), -1);
  return <div className={s.teeTimes}>
    {teeTimes.length > 0 && <ol>{teeTimes.map((time, i) => <li key={i}>
      <span className={s.group}>Group {i + 1}</span>
      <input type="time" className={hq.filterInput} value={time} onChange={(event) => set(i, event.target.value)}
        disabled={disabled || fixed || started(i)} aria-label={`Tee time ${i + 1}`} />
      {!fixed && i > lastStarted && <button type="button" className={hq.button} onClick={() => onChange(teeTimes.filter((_, j) => j !== i))}
        disabled={disabled} aria-label={`Remove tee time ${i + 1}`}>Remove</button>}
    </li>)}</ol>}
    {!fixed && teeTimes.length < MAX_TEE_TIMES && <button type="button" className={hq.button} onClick={() => onChange([...teeTimes, nextTeeTime(teeTimes)])}
      disabled={disabled}>+ Add tee time</button>}
  </div>;
}
