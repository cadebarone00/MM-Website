import { Activity, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import s from "./hq.module.css";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "gold" | "red" | "blue" }) {
  return <span className={s.badge} data-tone={tone}><span className={s.statusDot} />{children}</span>;
}
export function PageHeader({ title, description, eyebrow = "Business intelligence", actions }: { title: string; description: string; eyebrow?: string; actions?: ReactNode }) {
  return <header className={s.pageHeader}><div><p className={s.eyebrow}>{eyebrow}</p><h1 className={s.pageTitle}>{title}</h1><p className={s.description}>{description}</p></div>{actions && <div className={s.headerActions}>{actions}</div>}</header>;
}
export function Panel({ title, subtitle, action, children, footer }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return <section className={s.panel}><header className={s.panelHeader}><div><h2 className={s.panelTitle}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</header>{children}{footer && <div className={s.panelFooter}>{footer}</div>}</section>;
}
export function Metric({ label, value, basis, comparison, note }: { label: string; value: string | null; basis: "Actual" | "Demonstration" | "Unavailable"; comparison?: string; note?: string }) {
  return <article className={s.metric}><div className={s.metricTop}><h2 className={s.metricLabel}>{label}</h2><Badge tone={basis === "Actual" ? "green" : basis === "Demonstration" ? "gold" : "neutral"}>{basis}</Badge></div><p className={s.metricValue}>{value ?? "—"}</p><p className={s.comparison} data-unavailable={!comparison}>{comparison ? <ArrowUpRight size={13} /> : <Minus size={13} />}{comparison ?? (value === null ? "Metric unavailable" : "Comparison unavailable")}</p>{note && <p className={s.metricFoot}>{note}</p>}</article>;
}
export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className={s.empty}><Activity size={25} strokeWidth={1.3} /><strong>{title}</strong><p>{description}</p></div>;
}
export function HqLoading() {
  return <div className={s.loading} role="status" aria-label="Loading HQ"><span className={s.srOnly}>Loading workspace…</span><div className={s.skeleton} style={{ width: "35%", height: 30 }} /><div className={s.metrics}>{[0, 1, 2, 3].map(key => <div className={s.metric} key={key}><div className={s.skeleton} /><div className={s.skeleton} style={{ marginTop: 20, width: "60%", height: 30 }} /></div>)}</div><div className={s.gridMain}><div className={`${s.skeleton} ${s.skeletonBlock}`} /><div className={`${s.skeleton} ${s.skeletonBlock}`} /></div></div>;
}
