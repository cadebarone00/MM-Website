"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { ChevronRight, Smartphone } from "lucide-react";
import { DashboardShell } from "./DashboardShell";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { GolfTripStats } from "@/components/platform/GolfTripStats";
import { LiveTvBoard } from "@/components/tap-in/LiveTvBoard";
import { Badge, EmptyState, Panel } from "@/components/admin/hq/HqUi";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import { tapInStats } from "@/lib/platform/tapInStats";
import type { WebsiteTrip } from "@/lib/website/tripDashboard";
import tv from "@/components/tap-in/LiveTvBoard.module.css";
import hq from "@/components/admin/hq/hq.module.css";
import c from "@/components/admin/hq/courses/coursePage.module.css";
import styles from "./TripDashboard.module.css";

/** The website's own trip tabs (owner 2026-11-30), kept in the address as `?tab=`. Organizer only shows for the trip's organizers. */
export type TripTab = "schedule" | "competition" | "players" | "organizer";
const TRIP_TABS: readonly TripTab[] = ["schedule", "competition", "players", "organizer"];
const TAB_LABEL: Record<TripTab, string> = { schedule: "Golf Schedule", competition: "Competition", players: "Players", organizer: "Organizer" };
const ROLE_LABEL: Record<WebsiteTrip["role"], string> = { organizer: "Organizer", "co-organizer": "Co-organizer", player: "Player" };
/** How often the Competition tab re-reads the trip from the server (Balata Live checks every 15s; a dashboard can wait a bit longer). */
const REFRESH_MS = 30_000;

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const day = (iso: string | null) => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;
const dates = (start: string | null, end: string | null) => start && end && start !== end ? `${day(start)} – ${day(end)}` : day(start) ?? "Dates not set";
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The small line under each tab's name. Blank (kept one line tall) when there is nothing to say. */
function tabStatus(tab: TripTab, data: WebsiteTrip): string {
  if (tab === "schedule") return data.rounds.length === 0 ? "No rounds yet" : count(data.rounds.length, "round", "rounds");
  if (tab === "competition") return "Live board";
  if (tab === "players") return `${data.players} joined`;
  return data.invitedCount > 0 ? `${count(data.invitedCount, "invite", "invites")} waiting` : "";
}

/**
 * Website → Golf trips → one trip (project_specs.md "Website trip dashboard"): the app's trip on a big screen, in HQ's
 * look (light page, flat panels, tabs with a status line). The open tab and round live in the address, so a reload
 * keeps them. Competition = the Balata Live board (same data, same drawing) with the trip's stats beside it.
 */
export function WebsiteTripDashboard({ data, sampleQuery, tab, round }: { data: WebsiteTrip; sampleQuery: string; tab: TripTab; round: string | null }) {
  const pathname = usePathname();
  const { trip } = data;
  const tabs = TRIP_TABS.filter((key) => key !== "organizer" || data.isOrganizer);
  const sample = sampleQuery ? "&sample=1" : "";
  // The open round only matters on Golf Schedule, so only that tab's link keeps it.
  const hrefFor = (key: TripTab) => `${pathname}?tab=${key}${key === "schedule" && round ? `&round=${round}` : ""}${sample}`;
  return <DashboardShell active="trips" displayName={data.displayName} sampleQuery={sampleQuery}>
    <div className={`${hq.look} ${styles.page}`} data-mod={data.mod ?? undefined}>
      <nav className={c.crumbs} aria-label="Breadcrumb">
        <Link href={`/dashboard/trips${sampleQuery}`}>Golf trips</Link><ChevronRight size={12} aria-hidden /><span>{trip.name}</span>
      </nav>
      <header className={styles.header}>
        <div className={styles.headerMain}>
          <div className={styles.titleRow}>
            <h1 className={`${hq.pageTitle} ${styles.title}`}>{trip.name}</h1>
            <Badge tone={data.role === "player" ? "neutral" : "gold"}>{ROLE_LABEL[data.role]}</Badge>
          </div>
          <p className={styles.facts}>
            {trip.destination && <span>{trip.destination}</span>}
            <span>{dates(trip.startDate, trip.endDate)}</span>
            <span>{count(data.players, "player", "players")}</span>
          </p>
        </div>
        <Link className={hq.button} href="/#download"><Smartphone size={14} aria-hidden /> Open in the app</Link>
      </header>
      <div className={c.tabs} role="tablist" aria-label="Trip">
        {tabs.map((key) => <Link key={key} href={hrefFor(key)} scroll={false} replace role="tab" id={`trip-tab-${key}`} aria-controls="trip-panel"
          aria-selected={tab === key} className={c.tab}>
          <span>{TAB_LABEL[key]}</span><small>{tabStatus(key, data) || " "}</small>
        </Link>)}
      </div>
      <section id="trip-panel" role="tabpanel" aria-labelledby={`trip-tab-${tab}`} className={styles.panel}>
        {/* Golf Schedule slot: the next task mounts <TripScheduleTab> here in place of the placeholder. */}
        {tab === "schedule" ? <ScheduleTabPlaceholder data={data} />
          : tab === "competition" ? <CompetitionTab data={data} live={!sampleQuery} />
          : tab === "players" ? <PlayersTab data={data} />
          : <OrganizerTab data={data} />}
      </section>
    </div>
  </DashboardShell>;
}

/** Read-only list of the trip's rounds, as before. Replaced by the real Golf Schedule tab in the next task. */
function ScheduleTabPlaceholder({ data }: { data: WebsiteTrip }) {
  return <Panel title="Golf Schedule">
    {data.rounds.length === 0 ? <EmptyState title="No rounds yet" description="Rounds planned for this trip show here." /> : <ol className={styles.schedule}>
      {data.rounds.map((r) => <li key={r.roundNumber}><b>Round {r.roundNumber}</b><span>{r.courseName ? courseDisplayName(r.courseName) : "Course not picked yet"}</span><small>{day(r.playDate) ?? `Day ${r.dayNumber}`}</small></li>)}
    </ol>}
  </Panel>;
}

function PlayersTab({ data }: { data: WebsiteTrip }) {
  return <Panel title="Players" subtitle={data.invitedCount > 0 ? `${data.invitedCount} more invited, not joined yet.` : undefined}>
    {data.members.length === 0 ? <EmptyState title="No one has joined yet" description="Players show here once they accept the invite." /> : <ul className={styles.members}>
      {data.members.map((m) => <li key={m.name}><ProfileAvatar name={m.name} photoUrl={m.avatarUrl} size={32} /><span>{m.name}</span>{m.organizer && <Badge tone="gold">Organizer</Badge>}</li>)}
    </ul>}
  </Panel>;
}

/** Organizers only. Website editing comes in a later round; for now it points to the app's Trip Settings. */
function OrganizerTab({ data }: { data: WebsiteTrip }) {
  return <Panel title="Organizer" subtitle="Only organizers see this tab.">
    <div className={styles.body}>
      <p className={styles.muted}>Managing the trip from the website is coming next. Use Trip Settings in the app for now.</p>
      {data.invitedCount > 0 && <p className={styles.muted}>{count(data.invitedCount, "invite", "invites")} still waiting on an answer.</p>}
    </div>
  </Panel>;
}

function CompetitionTab({ data, live }: { data: WebsiteTrip; live: boolean }) {
  const router = useRouter();
  // Fresh scores while the tab is open (not for the made-up sample trip).
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [live, router]);
  const board = useMemo(() => { try { return tvFromWatch(data.watch, localToday()); } catch (error) { console.error("Trip board couldn't read this trip:", error); return null; } }, [data.watch]);
  const stats = useMemo(() => { try { return data.watch.kind === "trip" ? tapInStats(data.watch.trip) : null; } catch { return null; } }, [data.watch]);
  return <div className={styles.golfGrid}>
    <Panel title="Live board" subtitle="The same board as Balata Live.">
      <div className={styles.body}>
        <div className={styles.frame}>
          {board ? <LiveTvBoard data={board} show="both" framed />
            : <div className={tv.screen} data-framed=""><p className={tv.empty} role="alert">Couldn&apos;t show this trip&apos;s board.</p></div>}
        </div>
      </div>
    </Panel>
    <Panel title="Stats insights">
      <div className={`${styles.body} ${styles.stats}`}>
        {stats ? <GolfTripStats stats={stats} /> : <p className={styles.muted}>No stats yet.</p>}
      </div>
    </Panel>
  </div>;
}

/** Trip not found / couldn't load: same frame, a short message and a way back. */
export function WebsiteTripMessage({ title, copy, displayName }: { title: string; copy: string; displayName: string | null }) {
  return <DashboardShell active="trips" displayName={displayName}>
    <div className={`${hq.look} ${styles.page}`}>
      <nav className={c.crumbs} aria-label="Breadcrumb"><Link href="/dashboard/trips">Golf trips</Link></nav>
      <section className={hq.panel}>
        <EmptyState title={title} description={copy} />
      </section>
    </div>
  </DashboardShell>;
}
