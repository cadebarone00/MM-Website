"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BarChart3, ChevronDown, Code2, Flag, Globe, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plane, Settings, Smartphone, Trophy, Users, X, type LucideIcon } from "lucide-react";
import { signOutWebsite } from "@/lib/website/signOut";
import { useDeveloper } from "./DeveloperAccess";
import site from "@/components/marketing/MarketingWebsite.module.css";
import styles from "./DashboardShell.module.css";

/**
 * The player dashboard's own frame, Supabase-style (project_specs.md "Player dashboard with a Supabase-style side menu",
 * owner 2026-11-28): a thin top bar, and a left menu that opens wide (icons + words) or tucks in (icons only, names on
 * hover). The choice is remembered on this computer. On phones the menu hides behind ☰ and slides in from the left.
 */
export type DashboardArea = "overview" | "stats" | "history" | "trips" | "tournaments" | "leagues" | "account" | "developer";

type Item = { area?: DashboardArea; label: string; icon: LucideIcon; href: string };
// Menu order (owner 2026-11-30): Overview | Stats + History | Golf trips, Tournaments, Leagues | (bottom) Back to website.
const GROUPS = (q: string): Item[][] => [
  [{ area: "overview", label: "My Clubhouse", icon: LayoutDashboard, href: `/dashboard${q}` }],
  [
    { area: "stats", label: "Stats", icon: BarChart3, href: `/dashboard/stats${q}` },
    { area: "history", label: "History", icon: Flag, href: `/dashboard/history${q}` },
    { label: "Replay", icon: Flag, href: `/dashboard/replay${q}` },
  ],
  [
    { area: "trips", label: "Golf trips", icon: Plane, href: `/dashboard/trips${q}` },
    { area: "tournaments", label: "Tournaments", icon: Trophy, href: `/dashboard/tournaments${q}` },
    { area: "leagues", label: "Leagues", icon: Users, href: `/dashboard/leagues${q}` },
  ],
];
const BOTTOM: Item = { label: "Back to website", icon: Globe, href: "/" };
/** Developers only (Cade + Cam, APP_DEVELOPER_EMAILS): its own group above Back to website. */
const DEVELOPER = (q: string): Item => ({ area: "developer", label: "Developer", icon: Code2, href: `/dashboard/developer${q}` });
const TUCKED_KEY = "dashboardMenuTucked";
// Wide or tucked, remembered on this computer (browser storage). If storage is blocked the menu simply starts wide.
const readTucked = () => { try { return window.localStorage.getItem(TUCKED_KEY) === "1"; } catch { return false; } };
const listeners = new Set<() => void>();
const subscribeTucked = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const writeTucked = (value: boolean) => { try { window.localStorage.setItem(TUCKED_KEY, value ? "1" : "0"); } catch { /* this visit only */ } listeners.forEach((l) => l()); };

export function DashboardShell({ active, displayName, sampleQuery = "", children }: { active: DashboardArea | null; displayName: string | null; sampleQuery?: string; children: ReactNode }) {
  const stored = useSyncExternalStore(subscribeTucked, readTucked, () => false);
  const [override, setOverride] = useState<boolean | null>(null); // used only if storage is blocked
  const tucked = override ?? stored;
  const [drawer, setDrawer] = useState(false);
  // The local sample preview (?sample=1) shows the Developer section too, so it can be checked without signing in.
  const developer = useDeveloper() || (process.env.NODE_ENV === "development" && sampleQuery !== "");
  const groups = developer ? [...GROUPS(sampleQuery), [DEVELOPER(sampleQuery)]] : GROUPS(sampleQuery);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLSpanElement>(null);
  const toggle = () => { const next = !tucked; setOverride(next); writeTucked(next); };
  useEffect(() => {
    if (!drawer) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setDrawer(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [drawer]);
  // The profile drop-down closes on Escape or a click anywhere else.
  useEffect(() => {
    if (!profileOpen) return;
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setProfileOpen(false); };
    const click = (event: MouseEvent) => { if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false); };
    window.addEventListener("keydown", key); document.addEventListener("mousedown", click);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("mousedown", click); };
  }, [profileOpen]);
  async function signOut() {
    setSigningOut(true); setSignOutFailed(false);
    try { window.location.replace(await signOutWebsite()); }
    catch { setSignOutFailed(true); setSigningOut(false); }
  }
  const initials = (displayName ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

  return <div className={`${site.website} ${styles.frame}`} data-tucked={tucked || undefined} data-drawer={drawer || undefined}>
    <a className={site.skip} href="#main">Skip to content</a>
    <header className={styles.top}>
      <button type="button" className={styles.menuButton} aria-label="Open menu" aria-expanded={drawer} aria-controls="dashboard-menu" onClick={() => setDrawer(true)}><Menu size={20} aria-hidden /></button>
      <Link href="/" className={styles.logo} aria-label="Balata website home"><span className={styles.logoMark} role="img" aria-label="Balata" /></Link>
      <span className={styles.topDivider} aria-hidden>/</span>
      <span className={styles.topTitle}>My Clubhouse</span>
      <span className={styles.topEnd}>
        <Link className={styles.getApp} href="/#download"><Smartphone size={15} aria-hidden /> Get the app</Link>
        {displayName && <span className={styles.profile} ref={profileRef}>
          <button type="button" className={styles.me} aria-haspopup="menu" aria-expanded={profileOpen} aria-controls="profile-menu" onClick={() => setProfileOpen((open) => !open)}>
            <span className={styles.avatar} aria-hidden>{initials}</span><span className={styles.meName}>{displayName}</span><ChevronDown size={14} aria-hidden className={styles.chevron} />
          </button>
          {profileOpen && <span id="profile-menu" role="menu" className={styles.profileMenu}>
            <Link role="menuitem" href={`/dashboard/account${sampleQuery}`} className={styles.profileItem} onClick={() => setProfileOpen(false)}><Settings size={15} aria-hidden /> Account settings</Link>
            <button role="menuitem" type="button" className={styles.profileItem} onClick={() => void signOut()} disabled={signingOut}><LogOut size={15} aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}</button>
          </span>}
        </span>}
      </span>
    </header>
    {signOutFailed && <p className={styles.alert} role="alert">Could not sign out. Try again.</p>}
    <div className={styles.body}>
      {drawer && <button type="button" className={styles.backdrop} aria-label="Close menu" onClick={() => setDrawer(false)} />}
      <nav id="dashboard-menu" className={styles.menu} aria-label="Dashboard">
        <button type="button" className={styles.closeDrawer} aria-label="Close menu" onClick={() => setDrawer(false)}><X size={20} aria-hidden /></button>
        <div className={styles.groups}>
          {groups.map((group, i) => <ul key={i} className={styles.group}>
            {group.map((item) => <li key={item.label}><MenuLink item={item} active={active} tucked={tucked} onPick={() => setDrawer(false)} /></li>)}
          </ul>)}
        </div>
        <ul className={`${styles.group} ${styles.bottom}`}><li><MenuLink item={BOTTOM} active={active} tucked={tucked} onPick={() => setDrawer(false)} /></li></ul>
        {/* Tucked = icons only, and hovering the menu opens it for a moment; this keeps it open or tucks it (owner 2026-11-30). */}
        <button type="button" className={styles.tuck} onClick={toggle} aria-pressed={!tucked}
          aria-label={tucked ? "Keep menu open" : "Tuck menu in"} title={tucked ? "Keep menu open" : "Tuck menu in"}>
          {tucked ? <PanelLeftOpen size={18} strokeWidth={1.6} aria-hidden /> : <PanelLeftClose size={18} strokeWidth={1.6} aria-hidden />}
        </button>
      </nav>
      <main id="main" className={styles.main}>{children}</main>
    </div>
  </div>;
}

function MenuLink({ item: { area, label, icon: Icon, href }, active, tucked, onPick }: { item: Item; active: DashboardArea | null; tucked: boolean; onPick: () => void }) {
  return <Link href={href} className={styles.item} aria-current={area && area === active ? "page" : undefined} onClick={onPick} aria-label={tucked ? label : undefined}>
    <Icon size={18} strokeWidth={1.6} aria-hidden /><span className={styles.label}>{label}</span>
    <span className={styles.tip} aria-hidden>{label}</span>
  </Link>;
}
