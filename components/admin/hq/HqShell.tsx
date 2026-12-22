"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Search, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HQ_MODULES } from "@/lib/hq/navigation";
import s from "./hq.module.css";

const groups = [
  { title: "Business", modules: HQ_MODULES.slice(0, 6) },
  { title: "Operations", modules: HQ_MODULES.slice(6, 12) },
  { title: "Workspace", modules: HQ_MODULES.slice(12) },
];
export function HqShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const search = useRef<HTMLDialogElement>(null);
  const mobile = useRef<HTMLDialogElement>(null);
  const openSearch = () => {
    search.current?.showModal();
    search.current?.querySelector<HTMLInputElement>("input")?.focus();
  };
  const current = HQ_MODULES.find(item => item.href === pathname || (item.slug === "courses" && pathname.startsWith(item.href + "/")))?.label ?? "Workspace";
  const results = HQ_MODULES.filter(item => (item.label + " " + item.planned).toLowerCase().includes(query.toLowerCase()));
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        mobile.current?.close();
        if (search.current?.open) search.current.close(); else openSearch();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const brand = <Link href="/admin/hq" className={s.brand} aria-label="Balata HQ overview"><Image className={s.wordmark} src="/marketing/balata-ivory.png" width={102} height={35} alt="Balata" priority /><span className={s.brandTag}>HQ</span></Link>;
  const nav = (isMobile = false) => <nav aria-label={isMobile ? "Mobile HQ navigation" : "HQ navigation"} className={s.nav}>
    {groups.map(group => <div key={group.title}><p className={s.groupTitle}>{group.title}</p>{group.modules.map(item => {
      const Icon = item.icon;
      return <Link key={item.slug} href={item.href} className={s.navLink} aria-label={item.label} title={collapsed ? item.label : undefined} aria-current={pathname === item.href || (item.slug === "courses" && pathname.startsWith(item.href + "/")) ? "page" : undefined} onClick={() => mobile.current?.close()}><Icon size={16} strokeWidth={1.6} /><span className={s.navLabel}>{item.label}</span>{item.slug !== "overview" && item.slug !== "objectives" && item.slug !== "courses" && item.slug !== "sponsors" && <span className={s.plannedDot} title="Planned module" />}</Link>;
    })}</div>)}
  </nav>;
  return <div className={[s.shell, collapsed ? s.collapsed : ""].join(" ")}>
    <a className={s.skip} href="#hq-content">Skip to content</a>
    <aside className={s.sidebar} aria-label="Workspace sidebar">{brand}<p className={s.workspace}>Internal workspace</p>{nav()}<div className={s.sidebarFooter}>
      <Link href="/admin" aria-label="Admin portal"><ArrowLeft size={16} /><span>Admin portal</span></Link>
      <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}<span>Collapse sidebar</span></button>
    </div></aside>
    <div className={s.body}>
      <header className={s.topbar}>
        <button className={[s.iconButton, s.mobileToggle].join(" ")} aria-label="Open navigation" onClick={() => mobile.current?.showModal()}><Menu size={17} /></button>
        <div className={s.breadcrumb}><span>Workspace</span><ChevronRight size={12} /><strong>{current}</strong></div>
        <div className={s.topbarRight}><button className={s.searchButton} onClick={openSearch} aria-label="Search HQ"><Search size={16} /><span>Search HQ</span><kbd>Ctrl K</kbd></button><span className={s.adminTag}><ShieldCheck size={14} />Admin workspace</span></div>
      </header>
      <main id="hq-content" tabIndex={-1} className={s.content}>{children}<footer className={s.footer}><span>Balata HQ · Business operations</span><span>Private workspace / Platform administrators</span></footer></main>
    </div>
    <dialog ref={mobile} className={s.mobileNav} aria-label="HQ navigation"><div className={s.mobileNavHeader}>{brand}<button className={s.iconButton} onClick={() => mobile.current?.close()} aria-label="Close navigation"><X size={16} /></button></div>{nav(true)}<Link className={s.navLink} href="/admin"><ArrowLeft size={16} />Admin portal</Link></dialog>
    <dialog ref={search} className={s.modal} aria-label="Search HQ destinations">
      <div className={s.modalHeader}><h2>Find your workspace</h2><button className={s.iconButton} onClick={() => search.current?.close()} aria-label="Close search"><X size={16} /></button></div>
      <input className={s.searchInput} placeholder="Search modules, reports, objectives…" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search modules" onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); search.current?.querySelector<HTMLAnchorElement>("[data-search-result]")?.focus(); } }} />
      <div className={s.searchResults} onKeyDown={event => { if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return; const links = Array.from(search.current?.querySelectorAll<HTMLAnchorElement>("[data-search-result]") ?? []); const index = links.indexOf(document.activeElement as HTMLAnchorElement); if (index < 0) return; event.preventDefault(); links[(index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length]?.focus(); }}>
        {results.map(item => <Link data-search-result key={item.slug} href={item.href} className={s.searchResult} onClick={() => search.current?.close()}><span>{item.label}</span><small>{item.slug === "overview" ? "Operational overview" : item.slug === "objectives" ? "Objectives" : item.slug === "courses" ? "Course library" : item.slug === "sponsors" ? "Course kit sponsors" : "Planned module"} ↗</small></Link>)}
        {!results.length && <p className={s.panelBody}>No matching modules. Try “tasks” or “finance”.</p>}
      </div><div className={s.panelFooter}>Navigation search only. Business record search is planned.<span>Esc to close</span></div>
    </dialog>
  </div>;
}
