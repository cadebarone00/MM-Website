"use client";

import { useState } from "react";
import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import s from "../hq.module.css";
import c from "./coursePage.module.css";
import { courseApi } from "./courseApi";

/**
 * A hole's scorecard: par, stroke index and each tee's yardage. Every number can be fixed in place; a fix is saved
 * beside the imported number, never over it.
 */
export function ScorecardTab({ view, hole, reload }: { view: CourseView; hole: HoleView; reload: () => Promise<void> }) {
  const [error, setError] = useState("");
  const save = async (body: Record<string, unknown>) => {
    try {
      await courseApi(`/${view.id}/scorecard`, { method: "PUT", body: { holeNumber: hole.number, ...body } });
      setError("");
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  // Par and stroke index are saved together (one fix per hole), so each change sends the other's current value too.
  const holeFix = (change: { par?: number; strokeIndex?: number }) => save({ teeSetKey: "", par: hole.par, strokeIndex: hole.strokeIndex, ...change });

  return <div className={c.scorecard}>
    {error && <p className={s.toast} role="alert">{error}</p>}
    <div className={c.scoreFacts}>
      <label>Par<NumberBox value={hole.par} min={3} max={6} disabled={!view.setUp} onSave={(par) => holeFix({ par })} label={`Hole ${hole.number} par`} /></label>
      <label>Stroke index<NumberBox value={hole.strokeIndex} min={1} max={18} disabled={!view.setUp} onSave={(strokeIndex) => holeFix({ strokeIndex })} label={`Hole ${hole.number} stroke index`} /></label>
    </div>
    {!hole.tees.length ? <p className={s.formNote}>This hole&apos;s scorecard has no tees.</p> : <div className={s.tableWrap}><table className={s.table}>
      <thead><tr><th scope="col">Tee</th><th scope="col" className={s.numeric}>Yards</th></tr></thead>
      <tbody>{hole.tees.map((tee) => <tr key={tee.teeSetKey}>
        <td><span className={c.teeDot} style={{ background: teeColor(tee.color ?? tee.name) }} />{tee.name}</td>
        <td className={s.numeric}><NumberBox value={tee.yardage} min={1} max={800} disabled={!view.setUp} onSave={(yardage) => save({ teeSetKey: tee.teeSetKey, yardage })} label={`${tee.name} yards`} /></td>
      </tr>)}</tbody>
    </table></div>}
    <p className={s.formNote}>Scorecard source: {SOURCE_NAMES[view.scorecardSource]}. Your fixes are saved separately.{!view.setUp && " Fixes can't be saved yet."}</p>
  </div>;
}

const SOURCE_NAMES = { balata: "Balata's own course files", golf_course_api: "GolfCourseAPI", unknown: "not recorded" } as const;

/** Tee names are usually colors ("Blue", "Black"). Anything else gets a neutral dot. */
export function teeColor(name: string): string {
  const known: Record<string, string> = { black: "#1b1b1b", blue: "#2a5db0", white: "#f4f4f0", red: "#c0392b", gold: "#c9a227", yellow: "#e3c21c", green: "#2f7a4a", silver: "#b4b8bd", orange: "#d9772a", purple: "#6b4fa0" };
  const key = name.trim().toLowerCase();
  return key.startsWith("#") ? key : known[Object.keys(known).find((color) => key.includes(color)) ?? ""] ?? "#9aa39c";
}

/** A number you can fix: saves when you press Enter or click away, and only when it changed and is in range. */
type NumberBoxProps = { value: number | undefined; min: number; max: number; disabled: boolean; onSave: (n: number) => void; label: string };
/** Starts over whenever the saved number changes (a different hole, or a fix just saved). */
const NumberBox = (props: NumberBoxProps) => <NumberInput key={`${props.label}:${props.value ?? ""}`} {...props} />;
function NumberInput({ value, min, max, disabled, onSave, label }: NumberBoxProps) {
  const [text, setText] = useState(value?.toString() ?? "");
  const commit = () => {
    const n = Number(text);
    if (text.trim() !== "" && Number.isInteger(n) && n >= min && n <= max) { if (n !== value) onSave(n); } else setText(value?.toString() ?? "");
  };
  return <input className={c.numberBox} type="number" inputMode="numeric" min={min} max={max} value={text} disabled={disabled} aria-label={label}
    onChange={(event) => setText(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />;
}
