"use client";

import { useRef, useState, type FormEvent } from "react";
import { Columns3, Info, List, Plus, Search, ShieldCheck, X } from "lucide-react";
import { HQ_MODULES } from "@/lib/hq/navigation";
import { DEMO_RECORDS, filterDemoRecords, type DemoRecord, type ModuleSlug } from "@/lib/hq/demo";
import { Badge, EmptyState, Metric, PageHeader, Panel } from "./HqUi";
import { DemoChart } from "./HqChart";
import s from "./hq.module.css";

const config: Record<ModuleSlug, { title: string; item: string; value: string; subtitle: string }> = {
  growth: { title: "Acquisition & activation", item: "measure", value: "Example count", subtitle: "From first account to first round. Build a clearer picture of sustainable growth." },
  "product-analytics": { title: "Product adoption", item: "measure", value: "Example count", subtitle: "Understand the experiences that bring golfers back." },
  finance: { title: "Financial activity", item: "entry", value: "Amount · USD", subtitle: "A precise view of revenue, costs and the path to reconciliation." },
  partnerships: { title: "Partnership pipeline", item: "opportunity", value: "Potential value · USD", subtitle: "Build lasting commercial relationships, from first conversation to agreement." },
  "ads-manager": { title: "Campaign workspace", item: "campaign", value: "Planned budget · USD", subtitle: "Campaign planning, creative review and placement management in one workspace." },
  objectives: { title: "Business objectives", item: "objective", value: "Progress", subtitle: "Connect the work that matters to measurable business outcomes." },
  tasks: { title: "Team work", item: "task", value: "Priority", subtitle: "Clear ownership, considered priorities, and a shared operating rhythm." },
  automations: { title: "Workflow library", item: "workflow", value: "Frequency", subtitle: "Design repeatable processes that keep the business moving." },
  reports: { title: "Report library", item: "report", value: "Cadence", subtitle: "The right context for each business conversation." },
  documents: { title: "Documents & templates", item: "document", value: "Format", subtitle: "A considered home for the knowledge behind the business." },
  settings: { title: "Workspace configuration", item: "setting", value: "Value", subtitle: "The foundations of a secure, well-defined business workspace." },
};
const statusTone = (status: string) => ["Reconciled", "On track", "Done"].includes(status) ? "green" as const : ["At risk", "Review", "Proposal"].includes(status) ? "gold" as const : "neutral" as const;

export function HqModulePreview({ module }: { module: ModuleSlug }) {
  const item = HQ_MODULES.find(item => item.slug === module)!;
  const cfg = config[module];
  const [rows, setRows] = useState(() => DEMO_RECORDS[module].map(row => ({ ...row })));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [range, setRange] = useState("28");
  const [board, setBoard] = useState(module === "partnerships");
  const [selected, setSelected] = useState<DemoRecord | null>(null);
  const [message, setMessage] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const statuses = [...new Set([...DEMO_RECORDS[module].map(row => row.status), "Draft"])];
  const filtered = filterDemoRecords(rows, query, status, range);
  const analytical = ["growth", "product-analytics", "finance"].includes(module);
  const edit = (row: DemoRecord | null) => { setSelected(row); drawer.current?.showModal(); };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    const value = String(form.get("value") ?? "").trim();
    const row: DemoRecord = { id: selected?.id ?? `EX-${rows.length + 1}`, name, category: String(form.get("category") ?? "Example"), status: String(form.get("status") ?? "Draft"), value, date: selected?.date ?? "2026-12-15", ...(module === "objectives" ? { progress: Math.max(0, Math.min(100, Number.parseFloat(value) || 0)) } : {}) };
    setRows(current => selected ? current.map(item => item.id === selected.id ? row : item) : [...current, row]);
    setMessage("Example updated in this view. Changes are discarded when you leave or reload.");
    drawer.current?.close();
  };
  const table = <div className={s.tableWrap}><table className={s.table}><thead><tr><th scope="col">{cfg.item === "task" ? "Task" : "Name"}</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col" className={s.numeric}>{cfg.value}</th><th scope="col">Example date</th></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td><button onClick={() => edit(row)}>{row.name}</button><small>{row.id}</small></td><td>{row.category}</td><td><Badge tone={statusTone(row.status)}>{row.status}</Badge></td><td className={s.numeric}>{row.value}</td><td>{row.date}</td></tr>)}</tbody></table></div>;

  return <>
    <PageHeader title={item.label} description={cfg.subtitle} eyebrow="Planned module" actions={module !== "settings" ? <button className={`${s.button} ${s.primary}`} onClick={() => edit(null)}><Plus size={14} />New example {cfg.item}</button> : <Badge>Platform-admin access</Badge>} />
    <div className={s.notice}><Info size={15} /><span><strong>Demonstration workspace.</strong> All entries and figures below are fictional. Edits stay in this view and are never sent to a server.{module === "ads-manager" && " Advertising delivery is disabled."}{module === "automations" && " No jobs or messages will run."}</span></div>
    {message && <div role="status" className={s.toast}>{message}</div>}
    {module === "settings" ? <>
      <Panel title="Workspace" subtitle="Current access and planned configuration" action={<ShieldCheck size={16} />}><div className={s.settingsRows}>{[
        ["Workspace", "Balata HQ is the permanent internal business operations workspace.", "Balata HQ"],
        ["Administrator access", "Existing platform-admin authorization applies. Permission management is not available here.", "Existing policy"],
        ["Confidential commercial data", "Finance and sensitive commercial controls require a separate permission review.", "Review required"],
        ["Reporting timezone", "A reporting timezone and financial currency have not been configured. Demo dates use a fixed fictional period.", "Planned"],
        ["Advertising delivery", "HQ has no active campaign delivery connection.", "Disabled"],
        ["Analytics collection", "HQ does not collect behavioral events or additional personal information.", "Disabled"],
      ].map(([name, description, value]) => <div key={name} className={s.settingsRow}><div><strong>{name}</strong><p>{description}</p></div><Badge>{value}</Badge></div>)}</div></Panel>
    </> : <>
      <div className={s.toolbar}><div className={s.segmented} aria-label="Module view"><button aria-pressed={!board} onClick={() => setBoard(false)}><List size={13} style={{ display: "inline", marginRight: 5 }} />List</button><button aria-pressed={board} onClick={() => setBoard(true)}><Columns3 size={13} style={{ display: "inline", marginRight: 5 }} />Board</button></div><div className={s.toolbarRight}><span className={s.fine}>Fixed demonstration period</span><select aria-label="Example date range" className={s.select} value={range} onChange={event => setRange(event.target.value)}><option value="28">Nov 18 – Dec 15, 2026</option><option value="7">Dec 9 – Dec 15, 2026</option></select></div></div>
      {module === "ads-manager" && <section className={s.metrics} aria-label="Campaign planning summary"><Metric label="Example campaigns" value={String(filtered.length)} basis="Demonstration" note="Filtered example records" /><Metric label="Delivery" value="Disabled" basis="Unavailable" note="No activation controls" /><Metric label="Impressions" value={null} basis="Unavailable" note="No delivery source" /><Metric label="Click-through rate" value={null} basis="Unavailable" note="No tracking source" /></section>}
      {analytical && <div className={s.gridMain}><Panel title={module === "finance" ? "Example transaction activity" : "Example daily activity"} subtitle="Fictional daily counts · not financial or product reporting" action={<Badge tone="gold">Demonstration</Badge>}><div className={s.panelBody}><DemoChart range={range} /></div></Panel><Panel title="Before this becomes operational" subtitle="Implementation dependencies"><div className={s.attention}><div className={s.attentionItem}><Badge tone="gold">Definitions</Badge><h3>Agree on the measure</h3><p>{item.planned}</p></div><div className={s.attentionItem}><Badge>Data quality</Badge><h3>Connect an approved source</h3><p>Validate coverage, access, retention and reconciliation before actual figures appear here.</p></div></div></Panel></div>}
      <Panel title={cfg.title} subtitle={`${filtered.length} of ${rows.length} demonstration records`} action={<Badge tone="gold">Demonstration</Badge>} footer={<><span>{module === "documents" ? "Example metadata only. No files are uploaded or downloadable." : "Select a name to explore the detail form."}</span><span>Changes are not saved</span></>}>
        <div className={s.filters}><Search size={14} /><input className={s.filterInput} aria-label="Filter example records" placeholder={`Find an example ${cfg.item}…`} value={query} onChange={event => setQuery(event.target.value)} /><select className={s.select} aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}><option>All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}</select><button className={s.button} onClick={() => { setQuery(""); setStatus("All statuses"); setRange("28"); }}>Reset filters</button></div>
        {!filtered.length ? <EmptyState title="No examples match these filters" description="Clear the filters or add a new example to explore this layout." /> : board ? <div className={s.panelBody}><div className={s.board}>{[...new Set(filtered.map(row => row.status))].map(stage => <section key={stage} className={s.boardColumn}><h3 className={s.boardTitle}><span>{stage}</span><Badge>{filtered.filter(row => row.status === stage).length}</Badge></h3>{filtered.filter(row => row.status === stage).map(row => <button className={s.deal} key={row.id} onClick={() => edit(row)}><strong>{row.name}</strong><p>{row.category} · {row.id}</p><footer><span>{row.value}</span><span>View details ↗</span></footer></button>)}</section>)}</div></div> : module === "objectives" ? filtered.map(row => <div key={row.id} className={s.goal}><div className={s.goalHeader}><button className={s.button} onClick={() => edit(row)}>{row.name}</button><Badge tone={statusTone(row.status)}>{row.status}</Badge></div><p>{row.category} · Demonstration · {row.value}</p><div className={s.progress} role="progressbar" aria-label={row.name} aria-valuenow={row.progress ?? 0} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${row.progress ?? 0}%` }} /></div></div>) : table}
      </Panel>
    </>}
    <dialog ref={drawer} className={`${s.modal} ${s.drawer}`} aria-label={`Example ${cfg.item} details`}><div className={s.modalHeader}><div><p className={s.eyebrow}>Demonstration / {selected?.id ?? "New example"}</p><h2>{selected ? `Edit example ${cfg.item}` : `New example ${cfg.item}`}</h2></div><button className={s.iconButton} onClick={() => drawer.current?.close()} aria-label="Close details"><X size={16} /></button></div>
      <form key={selected?.id ?? "new"} className={s.form} onSubmit={save}><p className={s.formNote}>Explore the planned workflow with fictional information. This form only changes the examples shown on this page.</p><label>Name<input name="name" required maxLength={100} defaultValue={selected?.name ?? ""} placeholder="Example name" /></label><label>Category<input name="category" required maxLength={60} defaultValue={selected?.category ?? "Example"} /></label><label>Status<select name="status" defaultValue={selected?.status ?? "Draft"}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label><label>{cfg.value}<input name="value" maxLength={40} defaultValue={selected?.value ?? ""} placeholder={module === "objectives" ? "0–100%" : "Example value"} /></label><p className={s.formNote}>{module === "objectives" ? "Configurable KPI targets, owners and milestones are planned. The example form illustrates progress editing only." : "No emails, uploads, exports, advertising or automation actions are triggered."}</p><div className={s.headerActions}><button className={`${s.button} ${s.primary}`} type="submit">Apply to example</button><button className={s.button} type="button" onClick={() => drawer.current?.close()}>Cancel</button></div></form>
    </dialog>
  </>;
}
