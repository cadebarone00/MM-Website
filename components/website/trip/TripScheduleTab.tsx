"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Badge, EmptyState, Panel } from "@/components/admin/hq/HqUi";
import { followRound, scheduleRows, showTeeTime, type RoundTag, type ScheduleRow } from "@/lib/website/tripSchedule";
import { savedTee } from "@/lib/website/tripRoundDraft";
import { useTripSetupSave } from "@/lib/website/useTripSetupSave";
import type { WebsiteTrip } from "@/lib/website/tripDashboard";
import { NoRound, TripRoundEditor, TripRoundPanel, type RoundGuard, type RoundSaved } from "./TripRoundPanel";
import { Dash, Parts, TeeDot, dayHeading, formatParts, localToday, showYards } from "./tripParts";
import hq from "@/components/admin/hq/hq.module.css";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import s from "./tripSchedule.module.css";

const noSubscribe = () => () => {};
/** The server can't know the viewer's date, so the first paint uses its own and the browser's follows right after (no hydration mismatch). */
const serverToday = () => new Date().toISOString().slice(0, 10);

const TAG_TONE: Record<RoundTag, "green" | "red" | "neutral" | "gold"> = { Ready: "green", Live: "red", Played: "neutral", "Needs a course": "gold", "Needs a tee box": "gold" };
const COLUMNS = 8;

/**
 * Website trip page → Golf Schedule: the trip's rounds by day in an HQ table, and the open round (`?round=<day>-<slot>`,
 * or `?round=new` for a new one) in a panel beside it, editable for organizers and co-organizers. Built from the saver's
 * live settings, so a save shows at once. Mount it keyed by trip id.
 */
export function TripScheduleTab({ data, round, sampleQuery }: { data: WebsiteTrip; round: string | null; sampleQuery: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const today = useSyncExternalStore(noSubscribe, localToday, serverToday);
  const [guard, setGuard] = useState<RoundGuard>(null);
  // Read by the minute re-read: never while a draft has unsaved changes, a save runs, or a question or course search is open.
  const guardNow = useRef(guard);
  useEffect(() => { guardNow.current = guard; }, [guard]);
  const rereadPaused = useCallback(() => guardNow.current !== null, []);
  // The whole page from the server: the settings (the saver adopts them when newer) and the scoring behind the locks.
  const reread = useCallback(() => router.refresh(), [router]);
  const { values, basis, busy, stopped, save } = useTripSetupSave(data.trip.id, data.setup, data.sample, { run: reread, paused: rereadPaused });
  // Yards of a just-saved tee, shown until the server's reload brings them (kept while that round still has that tee).
  const [savedYards, setSavedYards] = useState<Record<string, { tee: string | null; yards: number }>>({});
  const yards = useMemo(() => {
    const out = { ...data.teeYards };
    for (const [key, saved] of Object.entries(savedYards)) if (savedTee(values, key) === saved.tee) out[key] = saved.yards;
    return out;
  }, [data.teeYards, savedYards, values]);
  const schedule = useMemo(() => scheduleRows(values, basis, today, data.scoring, yards), [values, basis, today, data.scoring, yards]);
  const sample = sampleQuery ? "&sample=1" : "";
  const roundHref = useCallback((key: string | null) => `${pathname}?tab=schedule${key ? `&round=${key}` : ""}${sample}`, [pathname, sample]);
  const editable = data.canEdit && data.setup.available;
  const openKey = round && round !== "new" ? round : null;
  const open = openKey ? schedule.days.flatMap((d) => d.rows).find((r) => r.key === openKey) ?? null : null;
  // The editor stays for an open round even once it is gone from the table (removed elsewhere): it keeps an unsaved
  // draft and says so on Save, or closes itself when there is nothing to lose.
  const editing = editable && round !== null;
  const add = editable && schedule.canAdd ? <Link className={hq.button} href={roundHref("new")} scroll={false} replace>+ Add round</Link> : undefined;

  // The pars notice from a save, kept for the round it saved (the address moves there right after).
  const [flash, setFlash] = useState<{ key: string; text: string } | null>(null);
  const [flashRound, setFlashRound] = useState(round);
  if (round !== flashRound) { setFlashRound(round); if (flash && flash.key !== round) setFlash(null); }
  const [leaving, setLeaving] = useState<string | null>(null);
  // Reload after a conflict: the draft is being thrown away on purpose, so the browser's "leave site?" question is skipped.
  const reloading = useRef(false);
  const reload = useCallback(() => { reloading.current = true; location.reload(); }, []);
  const stay = useRef<HTMLButtonElement>(null);

  const go = useCallback((href: string) => {
    if (new URL(href, location.href).pathname === pathname) router.replace(href, { scroll: false }); else router.push(href);
  }, [pathname, router]);
  // The round open now (null once this tab is gone). A save's result moves the address only if the viewer is still on the
  // round it saved, so leaving during a save (browser back) isn't undone when the save finishes.
  const here = useRef<string | null>(round);
  useEffect(() => { here.current = round; return () => { here.current = null; }; }, [round]);
  const onSaved = useCallback((saved: RoundSaved) => {
    const { from, key, tee, yards: shown, flash: text } = saved;
    // A round that moved days shifts others' keys, so yards kept for them no longer fit.
    setSavedYards((kept) => ({ ...(from && from !== key ? {} : kept), ...(shown !== null ? { [key]: { tee, yards: shown } } : {}) }));
    setFlash(text ? { key, text } : null);
    if (here.current === (from ?? "new") && key !== from) go(roundHref(key));
    router.refresh();
  }, [go, roundHref, router]);
  const onRemoved = useCallback((key: string) => {
    setSavedYards({}); setFlash(null);
    if (here.current === key) go(roundHref(followRound(here.current, key)));
    router.refresh();
  }, [go, roundHref, router]);
  const onChanged = useCallback(() => router.refresh(), [router]);
  // The open round was removed on another device and the panel had nothing unsaved: close it.
  const onGone = useCallback(() => { if (here.current && here.current !== "new") go(roundHref(null)); }, [go, roundHref]);

  // Don't lose a draft: links (rows, tabs, Add round, the rest of the page) ask first, and do nothing while a save runs;
  // leaving the page asks the browser's way.
  useEffect(() => {
    // "hold" only pauses re-reads: nothing would be lost by leaving.
    if (!guard || guard === "hold") return;
    const onUnload = (event: BeforeUnloadEvent) => { if (reloading.current) return; event.preventDefault(); event.returnValue = ""; };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.href === location.href) return;
      // Before Next's own link handler (on React's root) sees it.
      event.preventDefault(); event.stopPropagation();
      // While a save is running the click is ignored: the save's own move to the saved round would pull the viewer back.
      if (guard === "dirty") setLeaving(url.pathname + url.search + url.hash);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", onUnload); document.removeEventListener("click", onClick, true); };
  }, [guard]);
  useEffect(() => { if (leaving) stay.current?.focus(); }, [leaving]);
  const leave = () => { const href = leaving; setLeaving(null); setGuard(null); if (href) go(href); };

  return <>
    {/* A div, not a p: HQ resets every p's margin, and the notice needs its own space below it. */}
    {!data.setup.available && <div className={hq.notice} role="status">This trip&apos;s settings can&apos;t be saved on this database yet, so the schedule is view-only.</div>}
    <div className={`${c.workspace} ${s.layout}`}>
      <Panel title="Golf Schedule" action={add}>
        {schedule.count === 0
          ? <EmptyState title="No rounds yet." description={editable ? "Add the first round to start the schedule." : "The organizer hasn't added rounds yet."} />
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
        {leaving && <div className={`${c.confirm} ${s.leave}`} role="alertdialog" aria-label="Leave this round without saving?">
          <p>Leave this round without saving?</p>
          <div><button ref={stay} type="button" className={hq.button} onClick={() => setLeaving(null)}>Keep editing</button>
            <button type="button" className={`${hq.button} ${hq.primary} ${s.primary}`} onClick={leave}>Leave</button></div>
        </div>}
        {editing
          ? <TripRoundEditor key={round} roundKey={openKey} row={open} values={values} basis={basis} tripId={data.trip.id} players={data.players}
            local={data.sample} save={save} busy={busy} stopped={stopped} flash={flash && flash.key === round ? flash.text : null}
            onSaved={onSaved} onRemoved={onRemoved} onChanged={onChanged} onGone={onGone} onReload={reload} onGuard={setGuard} />
          : open ? <TripRoundPanel row={open} /> : <NoRound />}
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
