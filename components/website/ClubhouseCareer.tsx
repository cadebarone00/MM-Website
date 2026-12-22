"use client";
import { useId, useState } from "react";
import styles from "./Clubhouse.module.css";
type Point = { date: string; value: number };
const names = { handicap: "Handicap", score: "Scores", average: "Scoring average" } as const;
export function ClubhouseCareer({ handicap, score }: { handicap: Point[]; score: Point[] }) {
  const [metric, setMetric] = useState<keyof typeof names>(handicap.length ? "handicap" : "score");
  const [range, setRange] = useState<"10" | "20" | "all">("all");
  const [picked, setPicked] = useState<number | null>(null);
  const id = useId().replace(/:/g, "");
  const source = metric === "handicap" ? handicap : metric === "score" ? score : score.map((p, i) => ({ date: p.date, value: score.slice(Math.max(0, i - 4), i + 1).reduce((sum, item) => sum + item.value, 0) / Math.min(i + 1, 5) }));
  const points = range === "all" ? source : source.slice(-Number(range));
  const selected = points[picked ?? points.length - 1] ?? points[points.length - 1];
  const min = Math.floor(Math.min(...points.map(p => p.value), selected?.value ?? 0) - 1);
  const max = Math.ceil(Math.max(...points.map(p => p.value), selected?.value ?? 0) + 1);
  const x = (i: number) => 42 + i * 548 / Math.max(1, points.length - 1);
  const y = (v: number) => 25 + (max - v) / Math.max(1, max - min) * 150;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return <>
    <div className={styles.chartControls}><div className={styles.tabs} aria-label="Career metric">{Object.entries(names).map(([key, name]) => <button key={key} type="button" aria-pressed={metric === key} onClick={() => { setMetric(key as keyof typeof names); setPicked(null); }}>{name}</button>)}</div><select aria-label="Career range" value={range} onChange={e => { setRange(e.target.value as typeof range); setPicked(null); }}><option value="10">Last 10</option><option value="20">Last 20</option><option value="all">All time</option></select></div>
    <div className={styles.chartNumber}><strong>{selected ? selected.value.toFixed(metric === "score" ? 0 : 1) : "—"}</strong><span>{selected ? date(selected.date) : "Your story starts with a round"}<small>{metric === "average" ? "Rolling 5-round average · 18 holes" : metric === "score" ? "18-hole rounds" : "Recorded handicap history"}</small></span></div>
    {points.length ? <><svg className={styles.chart} viewBox="0 0 620 220" role="img" aria-label={`${names[metric]} across ${points.length} recorded rounds`}>
      <defs><linearGradient id={`${id}line`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#e7d8a9" /><stop offset="1" stopColor="#bce8c4" /></linearGradient><linearGradient id={`${id}fill`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d5e9b9" stopOpacity=".24" /><stop offset="1" stopColor="#d5e9b9" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3].map(i => { const value = max - i * (max - min) / 3; return <g key={i}><line x1="42" x2="590" y1={y(value)} y2={y(value)} stroke="white" strokeOpacity=".12" strokeDasharray="3 8" /><text x="30" y={y(value) + 4} textAnchor="end">{value.toFixed(0)}</text></g>; })}
      <path d={`${path} L${x(points.length - 1)},180 L42,180 Z`} fill={`url(#${id}fill)`} /><path d={path} fill="none" stroke={`url(#${id}line)`} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(picked ?? points.length - 1)} cy={y(selected.value)} r="4" fill="#e6edcf" />
      {[...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])].map(i => <text key={i} x={x(i)} y="208" textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>{date(points[i].date)}</text>)}
    </svg><label className={styles.scrubber}>Explore rounds<input type="range" min="0" max={points.length - 1} value={picked ?? points.length - 1} onChange={e => setPicked(Number(e.target.value))} aria-label="Explore career rounds" /></label></> : <p className={styles.empty}>Your {metric === "handicap" ? "handicap trend" : "career graph"} will appear as eligible rounds are recorded.</p>}
  </>;
}
