"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Panel } from "@/components/admin/hq/HqUi";
import { teeColor } from "@/components/admin/hq/courses/ScorecardTab";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { roundSavePatch } from "@/lib/platform/tripRoundSave";
import { removeRoundSlot } from "@/lib/platform/tripRoundSlots";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { teeAfterCourseChange, showTeeTime, type ScheduleRow } from "@/lib/website/tripSchedule";
import { courseOrTeeChanged, dayChoices, draftDirty, openingDraft, roundSaveInput, type RoundDraft } from "@/lib/website/tripRoundDraft";
import type { Saver } from "@/lib/website/tripSetupSaver";
import { CoursePicker, hitPlace } from "./CoursePicker";
import { RoundTeeTable, fetchCourseTees, type CourseTees } from "./RoundTeeTable";
import { RoundTeeTimes } from "./RoundTeeTimes";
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

/** No round open (or `?round=new` when no day has room). */
export const NoRound = () => <Panel title="Round details"><p className={s.pick}>Pick a round to see its details.</p></Panel>;

/** The open round on the Golf Schedule tab, beside the table, read-only (players; organizers get TripRoundEditor). */
export function TripRoundPanel({ row }: { row: ScheduleRow | null }) {
  if (!row) return <NoRound />;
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

type Values = Record<string, unknown>;
type Outcome = Awaited<ReturnType<Saver["save"]>>;
/** What the editor tells the Golf Schedule tab after a save: where the round is now and what the table can show for it. */
export type RoundSaved = { from: string | null; key: string; tee: string | null; yards: number | null; flash: string | null };
export type RoundEditorProps = {
  /** The open round's key; null = a new round (`?round=new`). */
  roundKey: string | null; row: ScheduleRow | null;
  values: Values; basis: SetupBasis; tripId: string; players: number;
  /** Sample trip: saves stay in memory, so the pars aren't confirmed on the server. */
  local: boolean;
  save: Saver["save"]; busy: boolean; stopped: boolean;
  /** A message carried over from the save that opened this round (the pars notice). */
  flash: string | null;
  onSaved: (saved: RoundSaved) => void; onRemoved: (key: string) => void; onChanged: () => void;
  /** "dirty" = unsaved changes; "busy" = saving; null = nothing to lose. */
  onGuard: (guard: "dirty" | "busy" | null) => void;
};

/** A save that didn't go through, in the server's words. A conflict has its own notice (with Reload). */
const problemOf = (outcome: Outcome) => outcome.kind === "locked" || outcome.kind === "refused" || outcome.kind === "signed-out" || outcome.kind === "failed" ? outcome.message : null;
const sentence = (text: string) => text.trim().replace(/\.+$/, "");

/** Confirms the round's pars on the server, as the app does after a save: from the course; on 409 once more as typed. */
async function confirmPars(tripId: string, round: number, pars: number[]): Promise<string | null> {
  const post = async (source: "course" | "manual") => {
    const response = await fetch(`/api/golf-trips/${encodeURIComponent(tripId)}/round-pars`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm", round, source, pars }),
    });
    const body = await response.json().catch(() => null) as { error?: string } | null;
    return { status: response.status, error: body?.error ?? null };
  };
  try {
    let reply = await post("course");
    if (reply.status === 409) reply = await post("manual");
    return reply.status === 200 ? null : `The round saved, but its pars didn't: ${sentence(reply.error ?? "Try again")}.`;
  } catch {
    return "The round saved, but its pars didn't: Couldn't reach the server.";
  }
}

/**
 * The open round for organizers and co-organizers: course, tee box, day, tee times and starting hole, saved as one unit with
 * the app's own save (roundSavePatch), plus Remove round and Unlock to edit. Mount it keyed by the open round.
 */
export function TripRoundEditor(props: RoundEditorProps) {
  const { roundKey: key, row, values, basis, save, busy, stopped, onGuard } = props;
  const [opening, setOpening] = useState(() => openingDraft(values, basis, key));
  const [draft, setDraft] = useState(opening);
  const [picking, setPicking] = useState(() => !opening?.course);
  const [course, setCourse] = useState<{ ref: string; tees: CourseTees } | null>(() => opening?.course?.ref ? { ref: opening.course.ref, tees: { status: "loading" } } : null);
  const [working, setWorking] = useState<"saving" | "removing" | "locking" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  // Saved under a new key (a new round, or moved to another day): the address is moving there, which remounts this panel.
  const [moved, setMoved] = useState(false);
  const wanted = useRef(course?.ref ?? null); // the course whose tees should show, so a slow lookup for an old pick is dropped

  const load = (ref: string, fresh: boolean) => {
    wanted.current = ref;
    void fetchCourseTees(ref).then((tees) => {
      if (wanted.current !== ref) return;
      setCourse({ ref, tees });
      if (fresh && tees.status === "ready") setDraft((d) => d && { ...d, tee: teeAfterCourseChange(d.tee, tees.tees.map((t) => t.name)) });
    });
  };
  // The round's own course: its tee boxes.
  useEffect(() => {
    if (opening?.course?.ref) load(opening.course.ref, false);
    // Once, for how the round opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = !moved && !!opening && !!draft && draftDirty(opening, draft, key);
  const guard = working || busy ? "busy" : dirty ? "dirty" : null;
  useEffect(() => { onGuard(guard); }, [guard, onGuard]);
  useEffect(() => () => onGuard(null), [onGuard]);

  if (!opening || !draft) return <NoRound />;
  const locks = row?.locks ?? null;
  const roundLocked = !!locks?.round;
  const frozen = stopped || busy || working !== null || moved;
  const tees = draft.course?.ref && course?.ref === draft.course.ref ? course.tees : null;
  const picked = tees?.status === "ready" ? tees.tees.find((t) => t.name === draft.tee) ?? null : null;
  const canSave = dirty && !!draft.course && !roundLocked && !frozen && tees?.status !== "loading";
  const days = dayChoices(values, basis, key ? opening.day : null);
  const change = (patch: Partial<RoundDraft>) => setDraft({ ...draft, ...patch });

  const pick = (hit: CourseHit) => {
    change({ course: { ref: hit.ref, name: hit.name, place: hitPlace(hit), par: hit.par } });
    setPicking(false); setProblem(null);
    setCourse({ ref: hit.ref, tees: { status: "loading" } });
    load(hit.ref, true);
  };

  const throwAway = () => {
    setDraft(opening); setPicking(!opening.course); setProblem(null);
    const ref = opening.course?.ref ?? null;
    if (ref && course?.ref !== ref) { setCourse({ ref, tees: { status: "loading" } }); load(ref, false); }
  };

  const saveRound = async () => {
    if (!canSave || !draft.course) return;
    setProblem(null); setWorking("saving");
    const done: { key?: string; after?: Values; full?: boolean } = {};
    const outcome = await save((latest) => {
      const input = roundSaveInput(latest, draft, key, props.players, picked ? { rating: picked.rating, slope: picked.slope } : undefined);
      const out = input ? roundSavePatch(latest, basis, input) : null;
      if (!out) { done.full = !!input; return null; }
      done.key = out.key; done.after = { ...latest, ...out.patch };
      return out.patch;
    });
    if (outcome.kind !== "saved" || !done.key || !done.after) {
      setWorking(null);
      setProblem(outcome.kind === "nothing" && done.full ? "That day already has 2 rounds. Pick another day." : problemOf(outcome));
      return;
    }
    let flash: string | null = null;
    const pars = tees?.status === "ready" ? tees.pars : null;
    const number = tripSchedule(done.after, basis).slots.find((slot) => slot.key === done.key)?.number;
    if (!props.local && pars && number && courseOrTeeChanged(opening, draft, key)) flash = await confirmPars(props.tripId, number, pars);
    if (done.key !== key) setMoved(true);
    else { const next = openingDraft(done.after, basis, done.key) ?? draft; setOpening(next); setDraft(next); }
    setWorking(null);
    props.onSaved({ from: key, key: done.key, tee: draft.tee, yards: picked?.yards ?? null, flash });
  };

  const remove = async () => {
    if (!key) return;
    setConfirmRemove(false); setProblem(null); setWorking("removing");
    const outcome = await save((latest) => { const patch = removeRoundSlot(latest, basis, key); return Object.keys(patch).length ? patch : null; });
    setWorking(null);
    if (outcome.kind === "saved") props.onRemoved(key); else setProblem(problemOf(outcome));
  };

  const setUnlocked = async (open: boolean) => {
    if (!key) return;
    setProblem(null); setWorking("locking");
    const outcome = await save((latest) => ({ unlockedRounds: { ...((latest.unlockedRounds as Record<string, boolean> | undefined) ?? {}), [key]: open } }));
    setWorking(null);
    if (outcome.kind === "saved") props.onChanged(); else setProblem(problemOf(outcome));
  };

  const state = working || busy ? "saving" : dirty ? "waiting" : "saved";
  return <Panel title={row ? `Round ${row.number}` : "New round"}>
    <div className={s.editor}>
      <div className={c.savedLine} data-state={state} role="status">{state === "saving" ? "Saving…" : state === "waiting" ? "Unsaved changes" : "All changes saved"}</div>
      {stopped && <div className={hq.notice} role="alert"><span>This trip was changed on another device.</span>
        <button type="button" className={hq.button} onClick={() => location.reload()}>Reload</button></div>}
      {problem && <div className={hq.notice} role="alert">{problem}</div>}
      {props.flash && <div className={hq.notice} role="alert">{props.flash}</div>}
      {locks?.reason && <div className={hq.notice} role="status">{locks.reason}</div>}
      {key && locks?.lockable && <button type="button" className={hq.button} onClick={() => void setUnlocked(!locks.unlocked)} disabled={frozen}>
        {locks.unlocked ? "Lock again" : "Unlock to edit"}</button>}

      <Field label="Course">
        {draft.course && <div className={s.course}>
          <span><strong>{courseDisplayName(draft.course.name)}</strong>{draft.course.place && <small>{draft.course.place}</small>}</span>
          {!picking && !roundLocked && <button type="button" className={hq.button} onClick={() => setPicking(true)} disabled={frozen}>Change course</button>}
        </div>}
        {picking && !roundLocked && <CoursePicker onPick={pick} disabled={frozen} />}
      </Field>
      {draft.course && <Field label="Tee box">
        {!draft.course.ref ? <p className={s.fieldNote}>Set this round&apos;s pars in the app.</p>
          : <RoundTeeTable course={tees ?? { status: "loading" }} value={draft.tee} onChange={(tee) => change({ tee })} disabled={frozen || roundLocked} />}
      </Field>}
      <Field label="Day" htmlFor="round-day">
        <select id="round-day" className={hq.filterInput} value={draft.day} onChange={(event) => change({ day: Number(event.target.value) })} disabled={frozen || roundLocked}>
          {days.map((d) => <option key={d.index} value={d.index}>Day {d.index + 1}, {dayHeading(d.date)}</option>)}
        </select>
      </Field>
      <Field label="Tee times">
        <RoundTeeTimes teeTimes={draft.teeTimes} onChange={(teeTimes) => change({ teeTimes })} fixed={roundLocked} started={(i) => !!locks?.tee(i)} disabled={frozen} />
      </Field>
      <Field label="Starts on hole">
        <div className={`${hq.segmented} ${s.segmented}`} role="group" aria-label="Starts on hole">
          {([1, 10] as const).map((hole) => <button key={hole} type="button" aria-pressed={draft.startHole === hole} onClick={() => change({ startHole: hole })}
            disabled={frozen || roundLocked}>{hole}</button>)}
        </div>
      </Field>

      <div className={s.actions}>
        <button type="button" className={`${hq.button} ${hq.primary}`} onClick={() => void saveRound()} disabled={!canSave}>{working === "saving" ? "Saving…" : "Save round"}</button>
        {dirty && <button type="button" className={hq.button} onClick={throwAway} disabled={frozen}>Throw away changes</button>}
        {key && row && !locks?.round && !locks?.lockable && !confirmRemove && <button type="button" className={`${hq.button} ${s.remove}`} onClick={() => setConfirmRemove(true)} disabled={frozen}>Remove round</button>}
      </div>
      {confirmRemove && row && <div className={c.confirm} role="alertdialog" aria-label={`Remove Round ${row.number}?`}>
        <p>Remove Round {row.number}? Later rounds that day move up.</p>
        <div><button type="button" className={`${hq.button} ${s.remove}`} onClick={() => void remove()} disabled={frozen}>Remove round</button>
          <button type="button" className={hq.button} onClick={() => setConfirmRemove(false)}>Keep editing</button></div>
      </div>}
    </div>
  </Panel>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return <div className={s.field}>{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span className={s.label}>{label}</span>}{children}</div>;
}
