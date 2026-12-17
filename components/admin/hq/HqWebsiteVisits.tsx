"use client";
import { useState } from "react";
import { FileText, Link2 } from "lucide-react";
import type { RankedRow, VisitsRange, WebsiteVisits } from "@/lib/hq/websiteVisits";
import { Badge, EmptyState, Panel } from "./HqUi";
import s from "./hq.module.css";

const fmt = (n: number) => n.toLocaleString("en-US");
const shortDate = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** "Website visits" box on the HQ Overview: totals from Vercel Web Analytics (live website only). */
export function HqWebsiteVisits({ visits }: { visits: WebsiteVisits }) {
  const [range, setRange] = useState<VisitsRange>("7");
  const switcher = <div className={s.segmented} aria-label="Visits period">{(["7", "28"] as const).map(value => <button key={value} aria-pressed={range === value} onClick={() => setRange(value)}>{value} days</button>)}</div>;

  if (visits.state === "unavailable") {
    return <div style={{ marginBottom: 20 }}><Panel title="Website visits" subtitle="balatagolfapp.com, from Vercel Web Analytics" action={<Badge>Not connected</Badge>}>
      <EmptyState title="Visit numbers aren't available" description={visits.reason} />
    </Panel></div>;
  }

  const period = visits.periods[range];
  return <div style={{ marginBottom: 20 }}><Panel title="Website visits" subtitle="balatagolfapp.com, live website only, from Vercel Web Analytics" action={switcher} footer={<><span>Totals only. No individual visitor is shown. Updated about once an hour.</span><Badge tone="green">Actual</Badge></>}>
    <div className={s.panelBody}>
      <div className={s.chartSummary}>
        <div><strong>{fmt(period.visitors)}</strong><span>Visitors</span></div>
        <div><strong>{fmt(period.pageViews)}</strong><span>Page views</span></div>
      </div>
      <VisitsChart daily={period.daily} />
    </div>
    <div className={s.gridEqual} style={{ margin: 0, gap: 0, borderTop: "1px solid var(--hq-line)" }}>
      <RankedList title="Top pages" icon="page" rows={period.topPages} empty="No page views yet" />
      <RankedList title="Where visitors came from" icon="source" rows={period.topSources} empty="No visits yet" />
    </div>
  </Panel></div>;
}

function VisitsChart({ daily }: { daily: { date: string; pageViews: number }[] }) {
  const max = Math.max(1, ...daily.map(day => day.pageViews));
  const top = Math.max(4, Math.ceil(max / 4) * 4);
  const y = (value: number) => 178 - value * 150 / top;
  const x = (i: number) => 42 + (daily.length === 1 ? 289 : i * 578 / (daily.length - 1));
  const points = daily.map((day, i) => `${x(i)},${y(day.pageViews)}`).join(" ");
  const first = daily[0], middle = daily[Math.floor(daily.length / 2)], last = daily[daily.length - 1];
  return <figure aria-label="Page views per day">
    <svg viewBox="0 0 650 215" className={s.chart} role="img" aria-label={`Page views per day, ${shortDate(first.date)} to ${shortDate(last.date)}. Most in one day: ${fmt(max)}.`}>
      {[0, 1, 2, 3, 4].map(step => { const value = step * top / 4; return <g key={step}><line x1="42" x2="620" y1={y(value)} y2={y(value)} stroke="#e5eae1" /><text x="30" y={y(value) + 4} textAnchor="end">{fmt(value)}</text></g>; })}
      <polyline points={points} fill="none" stroke="#386b4e" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" />
      <text x="42" y="206">{shortDate(first.date)}</text><text x="330" y="206" textAnchor="middle">{shortDate(middle.date)}</text><text x="620" y="206" textAnchor="end">{shortDate(last.date)}</text>
    </svg>
    <details className={s.fine}><summary>View daily page views</summary><p>{daily.map(day => `${shortDate(day.date)}: ${fmt(day.pageViews)}`).join(", ")}</p></details>
  </figure>;
}

function RankedList({ title, icon, rows, empty }: { title: string; icon: "page" | "source"; rows: RankedRow[]; empty: string }) {
  const Icon = icon === "page" ? FileText : Link2;
  return <div style={{ minWidth: 0 }}>
    <h3 className={s.panelTitle} style={{ padding: "16px 20px 0", fontSize: 12 }}>{title}</h3>
    <div className={s.rows}>
      {rows.length === 0 ? <p className={s.fine} style={{ padding: "15px 0" }}>{empty}</p> : rows.map(row => <div className={s.row} key={row.label}><span className={s.rowIcon}><Icon size={14} /></span><div className={s.rowText}><strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.label}</strong></div><span className={s.rowValue}>{fmt(row.pageViews)}</span></div>)}
    </div>
  </div>;
}
