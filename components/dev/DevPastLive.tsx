"use client";

import { useMemo, useState } from "react";
import { LiveTvBoard } from "@/components/tap-in/LiveTvBoard";
import { clockLabel, FIRST_MINUTE, LAST_MINUTE, PAST_TIMES, pastDayCount, pastLiveTrip, pastYears } from "@/lib/dev/pastLiveTrip";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import styles from "./DevPastLive.module.css";

/** DEV ONLY: the Balata Live TV board on a real past trip at any day and time (project_specs.md "Balata Live simulator with real past trips"). */
export function DevPastLive(start: { year: number; day: number; minute: number }) {
  const [year, setYear] = useState(pastYears.includes(start.year) ? start.year : pastYears[0]);
  const [day, setDay] = useState(Math.min(Math.max(0, start.day), pastDayCount(year)));
  const [minute, setMinute] = useState(Math.min(Math.max(FIRST_MINUTE, start.minute), LAST_MINUTE));
  const { data, note } = useMemo(() => {
    const today = new Date().toLocaleDateString("en-CA");
    const { view, note: said } = pastLiveTrip({ year, day, minute }, today);
    return { data: tvFromWatch(view, today), note: said };
  }, [year, day, minute]);
  return <main className={styles.page} suppressHydrationWarning>
    <div className={styles.controls}>
      <label>Trip <select value={year} onChange={(e) => { const next = Number(e.target.value); setYear(next); setDay((d) => Math.min(d, pastDayCount(next))); }}>{pastYears.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
      <label>Day <select value={day} onChange={(e) => setDay(Number(e.target.value))}><option value={0}>Before the trip</option>{Array.from({ length: pastDayCount(year) }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}</select></label>
      {PAST_TIMES.map(([label, at]) => <button key={at} type="button" aria-pressed={minute === at} onClick={() => setMinute(at)}>{label}</button>)}
      <label className={styles.time}><strong>{clockLabel(minute)}</strong><input type="range" aria-label="Time of day" min={FIRST_MINUTE} max={LAST_MINUTE} step={15} value={minute} onChange={(e) => setMinute(Number(e.target.value))} /></label>
      <span className={styles.note}>{note ?? "Real players and scores. The times are estimated."}</span>
    </div>
    <div className={styles.board}><LiveTvBoard data={data} show="both" surface="desktop" framed /></div>
  </main>;
}
