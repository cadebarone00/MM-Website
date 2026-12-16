import { DEMO_SERIES } from "@/lib/hq/demo";
import s from "./hq.module.css";

/** Always synthetic: the existing operational totals do not provide a time series. */
export function DemoChart({ range = "28", title = "Illustrative activity" }: { range?: string; title?: string }) {
  const values = range === "7" ? DEMO_SERIES.slice(-7) : DEMO_SERIES;
  const points = (data: number[]) => data.map((value, i) => `${42 + i * 578 / (data.length - 1)},${178 - value * .75}`).join(" ");
  return <figure aria-label={`${title}: demonstration data only`}>
    <div className={s.chartLegend}><span><i />Selected period</span><span><i />Previous period</span></div>
    <svg viewBox="0 0 650 215" className={s.chart} role="img" aria-label="Demonstration activity increasing across the selected period. Values are fictional.">
      {[0, 50, 100, 150, 200].map(value => <g key={value}><line x1="42" x2="620" y1={178 - value * .75} y2={178 - value * .75} stroke="#e5eae1" /><text x="30" y={182 - value * .75} textAnchor="end">{value}</text></g>)}
      <polyline points={points(values.map(value => value * .65 + 6))} fill="none" stroke="#a1aa99" strokeWidth="1.5" strokeDasharray="4 5" />
      <polyline points={points(values)} fill="none" stroke="#386b4e" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" />
      <text x="42" y="206">{range === "7" ? "Dec 9" : "Nov 18"}</text><text x="330" y="206" textAnchor="middle">{range === "7" ? "Dec 12" : "Dec 1"}</text><text x="620" y="206" textAnchor="end">Dec 15, 2026</text>
    </svg>
    <details className={s.fine}><summary>View demonstration chart values</summary><p>{values.map((value, index) => `Day ${index + 1}: ${value}`).join(" · ")}</p></details>
  </figure>;
}
