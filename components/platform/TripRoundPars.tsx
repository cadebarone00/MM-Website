"use client";

import { useCallback, useEffect, useState } from "react";
import { parsFromForm, type TripRoundPars as Snapshot } from "@/lib/platform/tripRoundPars";
import type { RoundCourseLoad } from "@/lib/platform/tripRoundParsServer";
import styles from "./TripRoundPars.module.css";
import { AppSelect } from "@/components/platform/AppSelect";

/**
 * H5C Part 1 — Trip Settings → a round → Course Yardage, under the tee boxes (saved trips, organizer only).
 * The round's scorecard. Owner rule 2026-12-24: the pars come from the round's course + tee by themselves (the server
 * copies them); they are only typed here, once, when the course has no scorecard on file. Locked at the round's first
 * score. Shotgun: each scoring
 * group's starting hole, until that group has a score. Always the same size (18 boxes, fixed status lines).
 */
interface Load {
  installed: boolean; scored: boolean; courseName: string | null; course: RoundCourseLoad; snapshot: Snapshot | null;
  groups: { id: string; groupNumber: number; startHole: number; locked: boolean; players: string[] }[];
}
const BLANK = Array<string>(18).fill("");
const HOLES = Array.from({ length: 18 }, (_, i) => i + 1);

function courseStatus(course: RoundCourseLoad): string {
  if (course.status === "no-course") return "Pick this round's course (Edit, above) and its scorecard shows here. A course typed by hand has none, so type it below.";
  const where = `${course.name}${course.tee ? ` · ${course.tee}` : ""}`;
  if (course.status === "ok") return `From the course scorecard: ${where}.`;
  if (course.status === "no-scorecard") return `${where} has no 18-hole scorecard on file. Type it from the card below.`;
  if (course.status === "tee-par") return `${where}: a tee's par is outside 3–6. Type the scorecard below.`;
  return `${where}: the scorecard couldn't be loaded right now. It fills in by itself once it can be.`;
}

export function TripRoundPars({ tripId, roundNumber }: { tripId: string; roundNumber: number }) {
  const [load, setLoad] = useState<Load | "loading" | "unavailable">("loading");
  const [form, setForm] = useState<string[]>(BLANK);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Bumped after a save: reloads the round's pars and groups.
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/golf-trips/${tripId}/round-pars?round=${roundNumber}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as Load;
        if (!response.ok) { setLoad("unavailable"); return; }
        setLoad(body);
        setForm(body.snapshot ? body.snapshot.pars.map(String) : BLANK);
      })
      .catch((error: Error) => { if (error.name !== "AbortError") setLoad("unavailable"); });
    return () => controller.abort();
  }, [tripId, roundNumber, version]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const post = async (body: Record<string, unknown>, done: string) => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/golf-trips/${tripId}/round-pars`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ round: roundNumber, ...body }) });
      const answer = await response.json() as { error?: string };
      setMessage(response.ok ? done : answer.error ?? "Couldn't save. Try again.");
      if (response.ok) refresh();
    } catch { setMessage("You're offline. Try again when you're back online."); }
    finally { setBusy(false); }
  };

  const ready = typeof load === "object" ? load : null;
  const locked = Boolean(ready && (ready.scored || ready.snapshot?.lockedAt));
  // Only a course with no scorecard on file is typed: any other course's card is read by the server, never entered.
  const typed = Boolean(ready && (ready.course.status === "no-course" || ready.course.status === "no-scorecard" || ready.course.status === "tee-par"));
  const canEdit = Boolean(ready?.installed) && !locked && !busy && typed;
  const snapshot = ready?.snapshot ?? null;
  const status = load === "loading" ? "Loading the scorecard…"
    : load === "unavailable" ? "The scorecard isn't available right now."
    : !load.installed ? "Scorecards need the latest database update (golf_trip_round_pars.sql)."
    : locked ? "Locked: scoring has started." : snapshot?.source === "manual" && typed ? "Typed by hand." : "";
  const courseLine = ready ? courseStatus(ready.course) : "";

  return <section className={styles.panel} aria-label={`Round ${roundNumber} pars`}>
    <h4>Scorecard</h4>
    <p className={styles.status} role="status">{status}<br />{courseLine}</p>
    <div className={styles.grid}>
      {HOLES.map((hole) => <label key={hole}>{hole}
        <input type="number" inputMode="numeric" min={3} max={6} aria-label={`Par for hole ${hole}`} value={form[hole - 1]} disabled={!canEdit}
          onChange={(event) => { const value = event.target.value; setForm((current) => current.map((v, i) => i === hole - 1 ? value : v)); }} />
      </label>)}
    </div>
    <div className={styles.actions}>
      {/* Always there so the panel keeps its size; it only does something for a course with no scorecard on file. */}
      <button type="button" className={styles.primary} disabled={!canEdit} onClick={() => {
        const checked = parsFromForm(form);
        if (!checked.ok) { setMessage(checked.error); return; }
        void post({ action: "confirm", pars: checked.pars, source: "manual" }, "Scorecard saved.");
      }}>Save typed scorecard</button>
    </div>
    <p className={styles.message} role="alert">{message}</p>
    {ready && ready.groups.length > 0 && <>
      <h4>Starting holes</h4>
      <p className={styles.status}>Shotgun start: choose each group&apos;s first hole. A group&apos;s hole is fixed once it has a score.</p>
      <ul className={styles.groups}>
        {ready.groups.map((group) => <li key={group.id}>
          <span>Group {group.groupNumber}{group.players.length ? ` · ${group.players.join(", ")}` : ""}</span>
          <AppSelect aria-label={`Group ${group.groupNumber} starting hole`} value={group.startHole} disabled={!ready.installed || group.locked || busy}
            onChange={(event) => void post({ action: "start-hole", groupId: group.id, startHole: Number(event.target.value) }, `Group ${group.groupNumber} starts on hole ${event.target.value}.`)}>
            {HOLES.map((hole) => <option key={hole} value={hole}>Hole {hole}</option>)}
          </AppSelect>
        </li>)}
      </ul>
    </>}
  </section>;
}
