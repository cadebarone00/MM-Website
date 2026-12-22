"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { signOutWebsite } from "@/lib/website/signOut";
import { useDeveloper } from "./DeveloperAccess";
import { ClubhouseIcon } from "./ClubhouseIcon";
import styles from "./DashboardShell.module.css";

export type DashboardArea = "overview" | "discover" | "stats" | "history" | "trips" | "tournaments" | "leagues" | "account" | "developer" | "replay";

export function DashboardNavigation({ active, displayName, sampleQuery = "" }: { active: DashboardArea | null; displayName: string | null; sampleQuery?: string }) {
  const developer = useDeveloper() || (process.env.NODE_ENV === "development" && sampleQuery !== "");
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const onClick = (event: MouseEvent) => { if (!profileRef.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("keydown", onKey); document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);
  async function signOut() {
    setSigningOut(true); setSignOutFailed(false);
    try { window.location.replace(await signOutWebsite()); }
    catch { setSigningOut(false); setSignOutFailed(true); }
  }
  const initials = (displayName ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]!.toUpperCase()).join("") || "?";
  const items: { area: DashboardArea; label: string; path: string }[] = [
    { area: "overview", label: "Overview", path: "/dashboard" },
    { area: "discover", label: "Discover", path: "/dashboard/discover" },
    { area: "stats", label: "My game", path: "/dashboard/stats" },
    { area: "history", label: "Rounds", path: "/dashboard/history" },
    { area: "trips", label: "Trips", path: "/dashboard/trips" },
    { area: "tournaments", label: "Tournaments", path: "/dashboard/tournaments" },
    { area: "leagues", label: "Leagues", path: "/dashboard/leagues" },
    { area: "replay", label: "Replay", path: "/dashboard/replay" },
    ...(developer ? [{ area: "developer" as const, label: "Developer", path: "/dashboard/developer" }] : []),
  ];
  return <><header className={styles.nav}>
    <Link href={"/dashboard" + sampleQuery} className={styles.brand}><ClubhouseIcon width={32} height={32} /><span>My Clubhouse<small className={styles.byline}>By <span className={styles.balataLogo} role="img" aria-label="Balata" /></small></span></Link>
    <nav className={styles.links} aria-label="My Clubhouse">{items.map(item => <Link key={item.area} href={item.path + sampleQuery} aria-current={active === item.area ? "page" : undefined}>{item.label}</Link>)}</nav>
    <div className={styles.profile} ref={profileRef}><button type="button" className={styles.profileButton} aria-label="Account menu" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(value => !value)}><span className={styles.avatar}>{initials}</span><ChevronDown size={14} aria-hidden /></button>
      {open && <div role="menu" className={styles.profileMenu}><Link role="menuitem" href={"/dashboard/account" + sampleQuery} onClick={() => setOpen(false)}><Settings size={15} /> Account settings</Link><Link role="menuitem" href="/">Balata website</Link><Link role="menuitem" href="/#download">Get the app</Link><button role="menuitem" disabled={signingOut} onClick={() => void signOut()}><LogOut size={15} /> {signingOut ? "Signing out…" : "Sign out"}</button></div>}
    </div>
  </header>{signOutFailed && <p role="alert" className={styles.alert}>Could not sign out. Try again.</p>}</>;
}

export function DashboardShell({ active, displayName, sampleQuery = "", children }: { active: DashboardArea | null; displayName: string | null; sampleQuery?: string; children: ReactNode }) {
  return <div className={styles.frame}><a className={styles.skip} href="#main">Skip to content</a><DashboardNavigation active={active} displayName={displayName} sampleQuery={sampleQuery} /><main id="main" className={styles.main}>{children}</main></div>;
}
