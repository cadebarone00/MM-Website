"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CalendarDays, CheckCheck, Clock3, FileCheck2, Flag, Info, RefreshCw, Target, X } from "lucide-react";
import type { HqOverview } from "@/app/admin/hq/data";
import { DEMO_RECORDS } from "@/lib/hq/demo";
import { Badge, EmptyState, Metric, PageHeader, Panel } from "./HqUi";
import { DemoChart } from "./HqChart";
import { HqWebsiteVisits } from "./HqWebsiteVisits";
import type { WebsiteVisits } from "@/lib/hq/websiteVisits";
import s from "./hq.module.css";

const definitions: Record<string, string> = {
  accounts: "Current profile rows excluding deleted accounts. Includes pending and test accounts; this is not an active-user count.",
  trips: "Current golf-trip records, including planning and completed trips. Deleted trips are absent; test trips are not excluded.",
  "saved-rounds": "Current saved player-round records. Each golfer has their own record. Includes imported history; this is not a count of unique golf outings.",
};
export function HqOverviewDashboard({ overview, visits }: { overview: HqOverview; visits: WebsiteVisits }) {
  const [demo, setDemo] = useState(false);
  const [range, setRange] = useState("28");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const sources = useRef<HTMLDialogElement>(null);
  const available = overview.metrics.filter(metric => metric.state === "available").length;
  const checkedAt = new Date(overview.generatedAt).toISOString().replace("T", " ").slice(0, 16) + " UTC";
  return <>
    <PageHeader title="Business overview" description="The operating picture. Performance, priorities, and what comes next." actions={<><button className={s.button} onClick={() => sources.current?.showModal()}><Info size={14} />Data definitions</button><button className={s.button} disabled={pending} onClick={() => startTransition(() => router.refresh())}><RefreshCw size={13} />{pending ? "Refreshing…" : "Refresh"}</button></>} />
    <div className={s.toolbar}>
      <div className={s.segmented} aria-label="Data source"><button aria-pressed={!demo} onClick={() => setDemo(false)}>Actual data</button><button aria-pressed={demo} onClick={() => setDemo(true)}>Demonstration</button></div>
      <div className={s.toolbarRight}><span className={s.fine}><Clock3 size={12} style={{ display: "inline", marginRight: 5 }} />{demo ? "Fictional design scenario" : "Checked " + checkedAt}</span><label className={s.fine}><CalendarDays size={13} style={{ display: "inline", marginRight: 6 }} /><span className={s.srOnly}>Chart period</span><select className={s.select} value={demo ? range : "all"} disabled={!demo} onChange={event => setRange(event.target.value)}>{!demo && <option value="all">All-time records</option>}<option value="28">28 days · Demo chart</option><option value="7">7 days · Demo chart</option></select></label></div>
    </div>
    {demo && <div className={s.notice} role="status"><Info size={15} /><span><strong>Demonstration data.</strong> Fictional figures and priorities illustrate the future workspace. No live business information.</span></div>}
    {!demo && available < overview.metrics.length && <div className={s.notice} role="status"><Info size={15} /><span><strong>{available} of {overview.metrics.length} sources responded.</strong> Unavailable counts are not shown as zero. Use Refresh to retry.</span></div>}
    <section className={s.metrics} aria-label="Business performance">
      {overview.metrics.map((metric, index) => <Metric key={metric.key} label={metric.label} value={demo ? ["12,840", "248", "3,842"][index] : metric.state === "available" && metric.value !== null ? metric.value.toLocaleString("en-US") : null} basis={demo ? "Demonstration" : metric.state === "available" ? "Actual" : "Unavailable"} comparison={demo ? ["18.6% vs prior snapshot", "12.2% vs prior snapshot", "24.8% vs prior snapshot"][index] : undefined} note={demo ? "Illustrative cumulative total" : "All-time current records"} />)}
      <Metric label="Net revenue" value={demo ? "$18,420" : null} basis={demo ? "Demonstration" : "Unavailable"} comparison={demo ? "16.4% vs prior snapshot" : undefined} note={demo ? "Illustrative USD total" : "Finance source not connected"} />
    </section>
    {!demo && <HqWebsiteVisits visits={visits} />}
    <div className={s.gridMain}>
      <Panel title="Growth & momentum" subtitle={demo ? "Illustrative daily activity · comparison period shown dashed" : "Account growth over time"} action={<Badge tone={demo ? "gold" : "neutral"}>{demo ? "Demonstration" : "Unavailable"}</Badge>} footer={<><span>{demo ? "Sample daily counts · no tracking connected" : "Historical snapshots and growth comparisons are not available."}</span><Link className={s.textLink} href="/admin/hq/growth">Growth <ArrowUpRight size={12} /></Link></>}>
        {demo ? <div className={s.panelBody}><DemoChart range={range} /></div> : <EmptyState title="A trend needs more than a total" description="Existing records provide current counts. A verified historical reporting source is needed to show growth or retention." />}
      </Panel>
      <Panel title="Requires attention" subtitle={demo ? "Example operating priorities" : "Reporting readiness"}>
        <div className={s.attention}>
          {(demo ? [
            ["Commercial", "Review the next partner proposal", "Example Resort Group has a proposal ready for review.", "/admin/hq/partnerships"],
            ["Objectives", "Partner pipeline needs a check-in", "The illustrative commercial objective is at 42% progress.", "/admin/hq/objectives"],
            ["Operations", "Prepare the weekly business review", "Review sample priorities with your operating team.", "/admin/hq/tasks"],
          ] : [
            ["Definitions", "Confirm the operating measures", "Current record totals do not establish user activity or growth.", "/admin/hq/growth"],
            ["Finance", "Choose the financial source of truth", "Revenue and profitability remain unavailable.", "/admin/hq/finance"],
            ["Objectives", "Set the first business targets", "No objectives or milestones are stored in HQ yet.", "/admin/hq/objectives"],
          ]).map(([category, title, text, href]) => <div className={s.attentionItem} key={title}><Badge tone="gold">{category}</Badge><h3><Link href={href}>{title} ↗</Link></h3><p>{text}</p></div>)}
        </div>
      </Panel>
    </div>
    <div className={s.gridEqual}>
      <Panel title="Objectives" subtitle={demo ? "Example quarterly priorities" : "Progress toward business goals"} action={<Link className={s.textLink} href="/admin/hq/objectives">View objectives <ArrowUpRight size={12} /></Link>}>
        {demo ? DEMO_RECORDS.objectives.map(goal => <div key={goal.id} className={s.goal}><div className={s.goalHeader}><strong>{goal.name}</strong><Badge tone={goal.status === "At risk" ? "gold" : "green"}>{goal.status}</Badge></div><p>{goal.category} · Demonstration · {goal.value} complete</p><div className={s.progress} role="progressbar" aria-label={goal.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.progress}><span style={{ width: goal.value }} /></div></div>) : <EmptyState title="Targets have not been configured" description="The Objectives module will bring together owners, KPI targets and milestones. Progress cannot be assessed yet." />}
      </Panel>
      <Panel title="Commercial performance" subtitle="Revenue streams and advertising readiness" action={<Badge tone={demo ? "gold" : "neutral"}>{demo ? "Demonstration" : "Not connected"}</Badge>}>
        <div className={s.rows}>{[
          { icon: Flag, label: "Sponsorship revenue", text: "Partnership commitments and recognized revenue", value: "$12,600" },
          { icon: ArrowUpRight, label: "Affiliate commissions", text: "Confirmed commissions from partner reporting", value: "$5,820" },
          { icon: Target, label: "Advertising delivery", text: "No campaigns are being delivered by HQ", value: "Disabled" },
          { icon: CheckCheck, label: "Reconciliation", text: demo ? "Illustrative reconciliation status" : "Finance workflow not connected", value: "Planned" },
        ].map(({ icon: Icon, label, text, value }) => <div className={s.row} key={label}><span className={s.rowIcon}><Icon size={15} /></span><div className={s.rowText}><strong>{label}</strong><p>{text}</p></div><span className={s.rowValue}>{demo || value === "Disabled" ? value : "—"}</span></div>)}</div>
      </Panel>
    </div>
    <Panel title="Operating data" subtitle="Source definitions and availability" action={<FileCheck2 size={16} />} footer={<span>Actual = existing records. Manual = operator-entered. Projection = modeled. Demonstration = fictional. Unavailable = no verified result. HQ currently stores no manual values or projections.</span>}>
      <div className={s.tableWrap}><table className={s.table}><thead><tr><th scope="col">Measure</th><th scope="col">Source</th><th scope="col">Coverage</th><th scope="col">Availability</th></tr></thead><tbody>{overview.metrics.map(metric => <tr key={metric.key}><td>{metric.label}</td><td>{metric.source}</td><td>All-time current records</td><td><Badge tone={metric.state === "available" ? "green" : "neutral"}>{metric.state === "available" ? "Actual" : "Unavailable"}</Badge></td></tr>)}</tbody></table></div>
    </Panel>
    <dialog ref={sources} className={s.modal} aria-label="Operating data definitions"><div className={s.modalHeader}><h2>Operating data definitions</h2><button className={s.iconButton} aria-label="Close definitions" onClick={() => sources.current?.close()}><X size={15} /></button></div><div className={s.attention}>{overview.metrics.map(metric => <div className={s.attentionItem} key={metric.key}><Badge>{metric.source}</Badge><h3>{metric.label}</h3><p>{definitions[metric.key]}</p></div>)}<p className={s.formNote}>Counts are independent reads, not a transactional snapshot. “Checked” means the request was attempted at that time, not that the underlying data is complete. No user-level data is returned.</p></div></dialog>
  </>;
}
