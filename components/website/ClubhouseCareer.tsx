"use client";
import { useId, useMemo, useState, type PointerEvent, type KeyboardEvent } from "react";
import { careerTimeline } from "@/lib/website/careerTimeline";
import styles from "./Clubhouse.module.css";
type Point = { date: string; value: number };
const names = { handicap: "Handicap", score: "Scores", average: "Scoring average", par3: "Par 3", par4: "Par 4", par5: "Par 5" } as const;
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const date = (d: string) => shortDate.format(new Date(`${d}T12:00:00Z`));
const fullDate = (d: string) => longDate.format(new Date(`${d}T12:00:00Z`));
export function ClubhouseCareer({ handicap, score, parTrends, firstRound, today }: { handicap: Point[]; score: Point[]; parTrends: Record<3 | 4 | 5, Point[]>; firstRound: string | null; today: string }) {
  const [metric, setMetric] = useState<keyof typeof names>(handicap.length ? "handicap" : "score");
  const [range, setRange] = useState<"10" | "20" | "all">("all");
  const [picked, setPicked] = useState<number | null>(null);
  const [cursorX, setCursorX] = useState<number | null>(null);
  const id = useId().replace(/:/g, "");
  const source = useMemo(() => metric === "handicap" ? handicap : metric === "score" ? score : metric === "average" ? score.map((p, i) => ({ date: p.date, value: score.slice(Math.max(0, i - 4), i + 1).reduce((sum, item) => sum + item.value, 0) / Math.min(i + 1, 5) })) : parTrends[metric === "par3" ? 3 : metric === "par4" ? 4 : 5], [metric, handicap, score, parTrends]);
  const digits = metric === "score" ? 0 : metric.startsWith("par") ? 2 : 1;
  const timeline = useMemo(() => range === "all" && firstRound ? careerTimeline(source, firstRound, today) : null, [range, firstRound, source, today]);
  const points = useMemo(() => range === "all" ? (timeline?.recorded ?? []) : source.slice(-Number(range)), [range, source, timeline]);
  const selected = points[picked ?? points.length - 1];
  const geometry = useMemo(() => {
    const min = points.length ? Math.floor(Math.min(...points.map(p => p.value)) - 1) : 0;
    const max = points.length ? Math.ceil(Math.max(...points.map(p => p.value)) + 1) : 1;
    const positions = points.map((point, i) => timeline ? timeline.x(point.date) : 42 + i * 548 / Math.max(1, points.length - 1));
    const y = (v: number) => 25 + (max - v) / Math.max(1, max - min) * 150;
    const path = points.map((p, i) => i && timeline ? `H${positions[i]} V${y(p.value)}` : `${i ? "L" : "M"}${positions[i]},${y(p.value)}`).join(" ") + (timeline && points.length ? " H590" : "");
    return { min, max, positions, path };
  }, [points, timeline]);
  const { min, max, positions, path } = geometry;
  const x = (i: number) => positions[i];
  const y = (v: number) => 25 + (max - v) / Math.max(1, max - min) * 150;
  const years = timeline ? Array.from({ length: Math.max(0, Number(today.slice(0, 4)) - Number(timeline.startYear)) }, (_, i) => Number(timeline.startYear) + i + 1).filter(year => (year - Number(timeline.startYear)) % Math.max(1, Math.ceil((Number(today.slice(0, 4)) - Number(timeline.startYear)) / 4)) === 0 && timeline.x(`${year}-01-01`) < 500) : [];
  const hoverDate = timeline && cursorX != null ? new Date(Date.parse(`${timeline.startYear}-01-01T00:00:00Z`) + (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${timeline.startYear}-01-01T00:00:00Z`)) * (cursorX - 42) / 548).toISOString().slice(0, 10) : null;
  function updatePointer(event: PointerEvent<SVGSVGElement>) {
    const transform = event.currentTarget.getScreenCTM();
    if (!transform) return;
    const position = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const at = Math.max(42, Math.min(590, position.x));
    let low = 0, high = positions.length;
    while (low < high) { const middle = (low + high) >>> 1; if (positions[middle] <= at + 0.01) low = middle + 1; else high = middle; }
    const before = low - 1;
    const index = timeline ? before : before < 0 ? 0 : low >= positions.length || at - positions[before] <= positions[low] - at ? before : low;
    setCursorX(at); setPicked(index);
  }
  function moveWithKeyboard(event: KeyboardEvent<SVGSVGElement>) {
    if (!["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = picked == null ? points.length - 1 : Math.max(0, picked);
    const index = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1 : Math.max(0, Math.min(points.length - 1, current + (event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1)));
    setPicked(index); setCursorX(x(index));
  }
  return <>
    <div className={styles.chartControls}><div className={styles.tabs} aria-label="Career metric">{Object.entries(names).map(([key, name]) => <button key={key} type="button" aria-pressed={metric === key} onClick={() => { setMetric(key as keyof typeof names); setPicked(null); setCursorX(null); }}>{name}</button>)}</div><select aria-label="Career range" value={range} onChange={e => { setRange(e.target.value as typeof range); setPicked(null); setCursorX(null); }}><option value="10">Last 10</option><option value="20">Last 20</option><option value="all">All time</option></select></div>
    <div className={styles.chartNumber}><strong>{selected ? selected.value.toFixed(digits) : "—"}</strong><span>{hoverDate ? fullDate(hoverDate) : selected ? fullDate(selected.date) : "Your story starts with a round"}<small>{metric === "average" ? "Rolling 5-round average · 18 holes" : metric === "score" ? "18-hole rounds" : metric === "handicap" ? "Recorded handicap history" : `Career strokes per ${names[metric]} hole`}</small></span></div>
    {points.length ? <><svg className={`${styles.chart} ${styles.interactiveChart}`} viewBox="0 0 620 220" role="slider" tabIndex={0} aria-label={`Explore ${names[metric]} history`} aria-valuemin={0} aria-valuemax={points.length - 1} aria-valuenow={Math.max(0, picked ?? points.length - 1)} aria-valuetext={selected ? `${selected.value.toFixed(digits)}, ${fullDate(selected.date)}` : "No recorded value yet"} onKeyDown={moveWithKeyboard} onPointerMove={updatePointer} onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); updatePointer(event); }} onPointerLeave={event => { if (!event.buttons) { setCursorX(null); setPicked(null); } }} onPointerUp={event => { if (event.pointerType !== "mouse") { setCursorX(null); setPicked(null); } }} onPointerCancel={() => { setCursorX(null); setPicked(null); }}>
      <defs><linearGradient id={`${id}line`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#e7d8a9" /><stop offset="1" stopColor="#bce8c4" /></linearGradient><linearGradient id={`${id}fill`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d5e9b9" stopOpacity=".24" /><stop offset="1" stopColor="#d5e9b9" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3].map(i => { const value = max - i * (max - min) / 3; return <g key={i}><line x1="42" x2="590" y1={y(value)} y2={y(value)} stroke="white" strokeOpacity=".12" strokeDasharray="3 8" /><text x="30" y={y(value) + 4} textAnchor="end">{value.toFixed(0)}</text></g>; })}
      <path d={`${path} L${timeline ? 590 : x(points.length - 1)},180 L${x(0)},180 Z`} fill={`url(#${id}fill)`} /><path d={path} fill="none" stroke={`url(#${id}line)`} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {cursorX != null && <line x1={cursorX} x2={cursorX} y1="25" y2="180" stroke="#eef4dc" strokeOpacity=".75" strokeWidth="1" pointerEvents="none" />}
      {selected && <circle cx={timeline && cursorX != null ? cursorX : x(picked ?? points.length - 1)} cy={y(selected.value)} r="4" fill="#e6edcf" pointerEvents="none" />}
      {timeline ? <><text x="42" y="208" textAnchor="start">{timeline.startYear}</text>{years.map(year => <text key={year} x={timeline.x(`${year}-01-01`)} y="208" textAnchor="middle">{year}</text>)}<text x="590" y="208" textAnchor="end">{fullDate(today)}</text></> : [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])].map(i => <text key={i} x={x(i)} y="208" textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>{date(points[i].date)}</text>)}
    </svg>{timeline && <p className={styles.footnote}>The last recorded value is carried forward between rounds.</p>}</> : <p className={styles.empty}>{metric.startsWith("par") ? `Your ${names[metric]} average will appear when a round has recorded hole scores and pars.` : `Your ${metric === "handicap" ? "handicap trend" : "career graph"} will appear as eligible rounds are recorded.`}</p>}
  </>;
}
