"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Panel } from "@/components/admin/hq/HqUi";
import type { CourseHit } from "@/lib/platform/golfGps/courseRefs";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { roundSavePatch } from "@/lib/platform/tripRoundSave";
import { removeRoundSlot } from "@/lib/platform/tripRoundSlots";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { teeAfterCourseChange, showTeeTime, type ScheduleRow } from "@/lib/website/tripSchedule";
import { canSaveDraft, courseOrTeeChanged, dayChoices, draftDirty, openingDraft, rebaseOpening, roundChangedElsewhere, roundOpening, roundSaveInput, type RoundDraft, type RoundOpening } from "@/lib/website/tripRoundDraft";
import type { Saver } from "@/lib/website/tripSetupSaver";
import { CoursePicker, hitPlace } from "./CoursePicker";
import { RoundTeeTable, fetchCourseTees, type CourseTees } from "./RoundTeeTable";
import { RoundTeeTimes } from "./RoundTeeTimes";
import { Dash, Parts, TeeDot, dayHeading, formatParts, showYards } from "./tripParts";
import hq from "@/components/admin/hq/hq.module.css";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import s from "./tripSchedule.module.css";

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
export type RoundGuard = "dirty" | "busy" | "hold" | null;
/** What a mounted editor tells the Golf Schedule tab, for the round's row (its Save button) and the page's guards. */
export type RoundStatus = { guard: RoundGuard; /** The draft's course, as shown. */ course: string | null };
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
  /** The open round no longer exists (removed on another device) and nothing unsaved is lost: close the panel. */
  onGone: () => void;
  /** Reload the page on purpose (after a conflict), without the browser's "leave site?" question. */
  onReload: () => void;
  /** Own saves on this page so far (any round). */
  ownSaves: number;
  /** This editor's save was just accepted (before its pars are confirmed), so other unsaved rounds can follow it at once. */
  onOwnSave: () => void;
  /** Bring this round on screen: its save was pressed from its row while another round was open, and it has something to say. */
  onShow: () => void;
  /** Another round has unsaved changes: this one can't be removed or moved to another day until they are saved (both shift
   * other rounds' places). */
  othersUnsaved: boolean;
  /** The editor's state, and null when it goes away. guard: "dirty" = unsaved changes; "busy" = saving; "hold" = nothing to
   * lose, but a Remove or Unlock question or the course search is open (re-reads wait); null = nothing open. */
  onStatus: (status: RoundStatus | null) => void;
  /** The last cell of this round's row in the table: the editor draws its Save button there. Null until the row is drawn. */
  saveSlot: HTMLElement | null;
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
 * the app's own save (roundSavePatch), plus Remove round and Unlock to edit. Mount it keyed by its round. Its Save button
 * is in the round's row in the table (owner 2026-12-19): the editor draws it into the row's last cell (`saveSlot`), and
 * reports its state to the tab.
 *
 * Changed on another device: while nothing is unsaved, the panel follows the latest values (as the table does). With
 * unsaved changes it keeps the draft, and Save round, Remove round and Unlock / Lock again send nothing if the round no
 * longer reads as the draft started (roundChangedElsewhere); it says so and offers Reload or Throw away changes.
 */
export function TripRoundEditor(props: RoundEditorProps) {
  const { roundKey: key, row, values, basis, save, busy, stopped, onStatus, onGone } = props;
  const [opening, setOpening] = useState(() => roundOpening(values, basis, key));
  const [draft, setDraft] = useState<RoundDraft | null>(opening);
  const [picking, setPicking] = useState(() => !opening?.course);
  const [course, setCourse] = useState<{ ref: string; tees: CourseTees } | null>(() => opening?.course?.ref ? { ref: opening.course.ref, tees: { status: "loading" } } : null);
  const [working, setWorking] = useState<"saving" | "removing" | "locking" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  // A save, remove or unlock found this round changed on another device and sent nothing.
  const [elsewhere, setElsewhere] = useState(false);
  // Saved under a new key (a new round, or moved to another day): the address is moving there, which remounts this panel.
  const [moved, setMoved] = useState(false);
  const wanted = useRef<string | null>(null); // the course whose tees should show, so a slow lookup for an old pick is dropped

  const load = useCallback((ref: string, fresh: boolean) => {
    wanted.current = ref;
    void fetchCourseTees(ref).then((tees) => {
      if (wanted.current !== ref) return;
      setCourse({ ref, tees });
      if (fresh && tees.status === "ready") setDraft((d) => d && { ...d, tee: teeAfterCourseChange(d.tee, tees.tees.map((t) => t.name)) });
    });
  }, []);
  // The tee boxes of the course the panel shows (how it opened, or re-seeded from the latest values) once asked for.
  useEffect(() => {
    if (course && course.tees.status === "loading" && wanted.current !== course.ref) load(course.ref, false);
  }, [course, load]);

  const dirty = !moved && !!opening && !!draft && draftDirty(opening, draft, key);
  const settled = !working && !moved && !busy;
  // How the open round reads in the latest values (re-read from the server, or saved from here).
  const latest = key ? openingDraft(values, basis, key) : null;
  // Removed elsewhere, nothing unsaved: close the panel.
  const gone = !!key && !latest && !dirty && settled;
  useEffect(() => { if (gone) onGone(); }, [gone, onGone]);

  /**
   * Starts the panel over from `next` (null = no round), loading its course's tee boxes if they aren't the ones held. An
   * open Remove or Unlock question closes, so it can never act on a different round than the one it asked about.
   */
  const seed = (next: RoundOpening | null) => {
    setOpening(next); setDraft(next); setPicking(!next?.course);
    setConfirmRemove(false); setConfirmUnlock(false);
    const ref = next?.course?.ref ?? null;
    if (ref && course?.ref !== ref) setCourse({ ref, tees: { status: "loading" } });
  };
  // Changed elsewhere with nothing unsaved here: follow it, so the panel always shows what the table shows.
  if (key && latest && opening && !dirty && settled && roundChangedElsewhere(values, basis, key, opening)) seed(roundOpening(values, basis, key));

  // An open question, or the course search after Change course, holds the re-reads too, so a re-seed can't swap the round
  // under it (a re-seed would close that search). A round with no course keeps its search through a re-seed, so it doesn't hold.
  const holding = confirmRemove || confirmUnlock || (picking && !!opening?.course && !row?.locks.round);
  const guard: RoundGuard = working || busy ? "busy" : dirty ? "dirty" : holding ? "hold" : null;
  const locks = row?.locks ?? null;
  const roundLocked = !!locks?.round;
  const frozen = stopped || busy || working !== null || moved;
  // Nothing more is sent from this draft until it is reloaded or thrown away.
  const blocked = frozen || elsewhere;
  // The tee boxes held, only when they belong to the draft's course.
  const tees = course && draft?.course?.ref === course.ref ? course.tees : null;
  const lookup = course && tees ? { ref: course.ref, status: tees.status } : null;
  const canSave = !!draft && canSaveDraft(draft, lookup, { dirty, locked: roundLocked, frozen: blocked });
  const shownCourse = draft?.course ? courseDisplayName(draft.course.name) : null;
  useEffect(() => { onStatus({ guard, course: shownCourse }); }, [guard, shownCourse, onStatus]);
  useEffect(() => () => onStatus(null), [onStatus]);
  // A round was just saved from this page (a new round on this day adds to the day's count without touching this round):
  // an unsaved draft here keeps going from the new count, as long as this round itself still reads as it opened.
  const [seenSaves, setSeenSaves] = useState(props.ownSaves);
  if (props.ownSaves !== seenSaves) {
    setSeenSaves(props.ownSaves);
    const rebased = dirty && key && opening ? rebaseOpening(values, basis, key, opening) : null;
    if (rebased) setOpening(rebased);
  }
  if (!opening || !draft || gone) return <NoRound />;
  const picked = tees?.status === "ready" ? tees.tees.find((t) => t.name === draft.tee) ?? null : null;
  const days = dayChoices(values, basis, key ? opening.day : null);
  const change = (patch: Partial<RoundDraft>) => setDraft({ ...draft, ...patch });

  const pick = (hit: CourseHit) => {
    change({ course: { ref: hit.ref, name: hit.name, place: hitPlace(hit), par: hit.par } });
    setPicking(false); setProblem(null);
    setCourse({ ref: hit.ref, tees: { status: "loading" } });
    load(hit.ref, true);
  };

  /** Back to how the round reads now (the latest values, which may have changed elsewhere). */
  const throwAway = () => {
    setProblem(null); setElsewhere(false); setConfirmRemove(false); setConfirmUnlock(false);
    seed(roundOpening(values, basis, key));
  };

  /** Saves `build`'s patch unless this round changed on another device since the draft started; then nothing is sent. */
  const saveChecked = async (build: (latest: Values) => Values | null) => {
    let changed = false;
    const outcome = await save((now) => {
      if (roundChangedElsewhere(now, basis, key, opening)) { changed = true; return null; }
      return build(now);
    });
    if (changed) setElsewhere(true);
    return { outcome, changed };
  };

  const saveRound = async () => {
    if (!canSave || !draft.course) return;
    if (key && draft.day !== opening.day && props.othersUnsaved) {
      setProblem("Save or throw away your other unsaved rounds first, then move this round to another day."); props.onShow(); return;
    }
    setProblem(null); setWorking("saving");
    const done: { key?: string; after?: Values; full?: boolean } = {};
    const { outcome, changed } = await saveChecked((now) => {
      const input = roundSaveInput(now, draft, key, props.players, picked ? { rating: picked.rating, slope: picked.slope } : undefined);
      const out = input ? roundSavePatch(now, basis, input) : null;
      if (!out) { done.full = !!input; return null; }
      done.key = out.key; done.after = { ...now, ...out.patch };
      return out.patch;
    });
    if (outcome.kind !== "saved" || !done.key || !done.after) {
      setWorking(null);
      setProblem(changed ? null : outcome.kind === "nothing" && done.full ? "That day already has 2 rounds. Pick another day." : problemOf(outcome));
      // Pressed from its row while another round was open: show why it didn't save. (Busy = another save is running; nothing to say.)
      if (outcome.kind !== "busy") props.onShow();
      return;
    }
    props.onOwnSave();
    let flash: string | null = null;
    const pars = tees?.status === "ready" ? tees.pars : null;
    const number = tripSchedule(done.after, basis).slots.find((slot) => slot.key === done.key)?.number;
    if (!props.local && draft.course.ref && courseOrTeeChanged(opening, draft, key)) {
      if (tees?.status === "failed") flash = "The round saved, but its pars couldn't be checked. Open the round and pick the course again.";
      else if (pars && number) flash = await confirmPars(props.tripId, number, pars);
    }
    if (done.key !== key) setMoved(true);
    else { const next = roundOpening(done.after, basis, done.key) ?? draft; setOpening(next); setDraft(next); }
    setWorking(null);
    props.onSaved({ from: key, key: done.key, tee: draft.tee, yards: picked?.yards ?? null, flash });
  };

  const remove = async () => {
    if (!key) return;
    // Asked again here: another round may have got unsaved changes while this question was open.
    if (props.othersUnsaved) { setConfirmRemove(false); setProblem("Save or throw away your other unsaved rounds first, then remove this one."); return; }
    setConfirmRemove(false); setProblem(null); setWorking("removing");
    const { outcome, changed } = await saveChecked((now) => { const patch = removeRoundSlot(now, basis, key); return Object.keys(patch).length ? patch : null; });
    setWorking(null);
    // Removed: whatever was unsaved on it goes with it, so this editor has nothing left to guard.
    if (outcome.kind === "saved") { setMoved(true); props.onRemoved(key); } else if (!changed) setProblem(problemOf(outcome));
  };

  const setUnlocked = async (open: boolean) => {
    if (!key) return;
    setConfirmUnlock(false); setProblem(null); setWorking("locking");
    const { outcome, changed } = await saveChecked((now) => ({ unlockedRounds: { ...((now.unlockedRounds as Record<string, boolean> | undefined) ?? {}), [key]: open } }));
    setWorking(null);
    if (outcome.kind === "saved") props.onChanged(); else if (!changed) setProblem(problemOf(outcome));
  };

  const state = working || busy ? "saving" : dirty ? "waiting" : "saved";
  // A brand-new round has nothing saved until its first save (which moves the panel to the saved round).
  const savedText = key === null && !moved ? "Not saved yet" : "All changes saved";
  const dayId = `round-day-${key ?? "new"}`;
  const saving = working === "saving";
  return <Panel title={row ? `Round ${row.number}` : key ? "Round" : "New round"}>
    {props.saveSlot && (dirty || saving) && createPortal(
      <button type="button" className={`${hq.button} ${hq.primary} ${s.primary} ${s.rowSave}`} onClick={() => void saveRound()} disabled={!canSave}
        aria-label={row ? `Save Round ${row.number}` : "Save new round"}>{saving ? "Saving…" : "Save"}</button>,
      props.saveSlot)}
    <div className={s.editor}>
      <div className={`${c.savedLine} ${s.savedLine}`} data-state={state} role="status">{state === "saving" ? "Saving…" : state === "waiting" ? "Unsaved changes" : savedText}</div>
      {stopped && <div className={hq.notice} role="alert"><span>This trip was changed on another device.</span>
        <button type="button" className={hq.button} onClick={props.onReload}>Reload</button></div>}
      {elsewhere && !stopped && <div className={hq.notice} role="alert"><span>This round was changed on another device.</span>
        <button type="button" className={hq.button} onClick={props.onReload}>Reload</button>
        <button type="button" className={hq.button} onClick={throwAway} disabled={frozen}>Throw away changes</button></div>}
      {problem && <div className={hq.notice} role="alert">{problem}</div>}
      {props.flash && <div className={hq.notice} role="alert">{props.flash}</div>}
      {locks?.reason && <div className={hq.notice} role="status">{locks.reason}</div>}
      {key && row && locks?.lockable && !confirmUnlock && <button type="button" className={hq.button} disabled={blocked}
        onClick={() => { if (locks.unlocked) void setUnlocked(false); else setConfirmUnlock(true); }}>
        {locks.unlocked ? "Lock again" : "Unlock to edit"}</button>}
      {confirmUnlock && row && <div className={c.confirm} role="alertdialog" aria-label={`Unlock Round ${row.number}?`}>
        <p><strong>Unlock Round {row.number}?</strong> A group has already started (or it&apos;s been played). Changing the course, format or skins now can change scores and results that are already in. The round stays unlocked until you tap Lock again.</p>
        <div><button type="button" className={`${hq.button} ${hq.primary} ${s.primary}`} onClick={() => void setUnlocked(true)} disabled={blocked}>Unlock</button>
          <button type="button" className={hq.button} onClick={() => setConfirmUnlock(false)}>Keep it locked</button></div>
      </div>}

      <Field label="Course">
        {draft.course && <div className={s.course}>
          <span><strong>{courseDisplayName(draft.course.name)}</strong>{draft.course.place && <small>{draft.course.place}</small>}</span>
          {!picking && !roundLocked && <button type="button" className={hq.button} onClick={() => setPicking(true)} disabled={frozen}>Change course</button>}
        </div>}
        {picking && !roundLocked && <CoursePicker onPick={pick} disabled={frozen} />}
      </Field>
      {draft.course && <Field label="Tee box">
        {!draft.course.ref ? <p className={s.fieldNote}>Set this round&apos;s pars in the app.</p>
          : <RoundTeeTable course={tees ?? { status: "loading" }} value={draft.tee} onChange={(tee) => change({ tee })} disabled={frozen || roundLocked} name={`round-tee-${key ?? "new"}`} />}
      </Field>}
      <Field label="Day" htmlFor={dayId}>
        <select id={dayId} className={hq.filterInput} value={draft.day} onChange={(event) => change({ day: Number(event.target.value) })} disabled={frozen || roundLocked}>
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
        {dirty && !elsewhere && <button type="button" className={hq.button} onClick={throwAway} disabled={frozen}>Throw away changes</button>}
        {key && row && !locks?.round && !locks?.lockable && !confirmRemove && <button type="button" className={`${hq.button} ${s.remove}`} onClick={() => { if (props.othersUnsaved) setProblem("Save or throw away your other unsaved rounds first, then remove this one."); else setConfirmRemove(true); }} disabled={blocked}>Remove round</button>}
      </div>
      {confirmRemove && row && <div className={c.confirm} role="alertdialog" aria-label={`Remove Round ${row.number}?`}>
        <p>Remove Round {row.number}? Later rounds that day move up.</p>
        <div><button type="button" className={`${hq.button} ${s.remove}`} onClick={() => void remove()} disabled={blocked}>Remove round</button>
          <button type="button" className={hq.button} onClick={() => setConfirmRemove(false)}>Keep editing</button></div>
      </div>}
    </div>
  </Panel>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return <div className={s.field}>{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span className={s.label}>{label}</span>}{children}</div>;
}
