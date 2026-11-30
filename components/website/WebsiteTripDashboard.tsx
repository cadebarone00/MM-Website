"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Smartphone, Users } from "lucide-react";
import { DashboardShell } from "./DashboardShell";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { GolfTripStats } from "@/components/platform/GolfTripStats";
import { LiveTvBoard } from "@/components/tap-in/LiveTvBoard";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import { tapInStats } from "@/lib/platform/tapInStats";
import type { WebsiteTrip } from "@/lib/website/tripDashboard";
import tv from "@/components/tap-in/LiveTvBoard.module.css";
import styles from "./TripDashboard.module.css";

/** The website's own trip tabs (owner 2026-11-30). Organizer only shows for the trip's organizers. */
const TABS = ["Golf Schedule", "Competition", "Players", "Organizer"] as const;
type Tab = (typeof TABS)[number];
/** How often the Competition tab re-reads the trip from the server (Balata Live checks every 15s; a dashboard can wait a bit longer). */
const REFRESH_MS = 30_000;

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const day = (iso: string | null) => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;
const dates = (start: string | null, end: string | null) => start && end && start !== end ? `${day(start)} – ${day(end)}` : day(start) ?? "Dates not set";

/**
 * Website → Golf trips → one trip (project_specs.md "Website trip dashboard", step 1): the app's trip on a big screen,
 * read only. Top bar like Balata Live, tabs Golf Schedule · Competition · Players (+ Organizer for organizers).
 * Competition = the Balata Live board (same data, same drawing) with the trip's stats beside it.
 */
export function WebsiteTripDashboard({ data, sampleQuery }: { data: WebsiteTrip; sampleQuery: string }) {
  const [tab, setTab] = useState<Tab>("Golf Schedule");
  const { trip } = data;
  const tabs = TABS.filter((name) => name !== "Organizer" || data.isOrganizer);
  return <DashboardShell active="trips" displayName={data.displayName} sampleQuery={sampleQuery}>
    <div className={styles.page}>
      <Link href={`/dashboard/trips${sampleQuery}`} className={styles.back}><ArrowLeft size={15} aria-hidden /> All trips</Link>
      <header className={styles.bar}>
        <div className={styles.barMain}>
          <p className={styles.eyebrow}>BALATA GOLF TRIP{data.isOrganizer ? " · ORGANIZER" : " · PLAYER"}</p>
          <h1>{trip.name}</h1>
          <p className={styles.facts}>
            {trip.destination && <span><MapPin size={14} aria-hidden /> {trip.destination}</span>}
            <span><CalendarDays size={14} aria-hidden /> {dates(trip.startDate, trip.endDate)}</span>
            <span><Users size={14} aria-hidden /> {data.members.length} player{data.members.length === 1 ? "" : "s"}</span>
          </p>
        </div>
        <Link className={styles.appLink} href="/#download"><Smartphone size={15} aria-hidden /> Open in the app</Link>
      </header>
      <div className={styles.tabs} role="tablist" aria-label="Trip">
        {tabs.map((name) => <button key={name} type="button" role="tab" id={`tab-${name.replace(" ", "-")}`} aria-controls="trip-panel" aria-selected={tab === name} className={styles.tab} onClick={() => setTab(name)}>{name}</button>)}
      </div>
      <section id="trip-panel" role="tabpanel" aria-labelledby={`tab-${tab.replace(" ", "-")}`} className={styles.panel}>
        {tab === "Golf Schedule" ? <ScheduleTab data={data} /> : tab === "Competition" ? <CompetitionTab data={data} live={!sampleQuery} /> : tab === "Players" ? <PlayersTab data={data} /> : <OrganizerTab data={data} />}
      </section>
    </div>
  </DashboardShell>;
}

function ScheduleTab({ data }: { data: WebsiteTrip }) {
  return <div className={styles.card}>
    <h2>Golf schedule</h2>
    {data.rounds.length === 0 ? <p className={styles.muted}>No rounds planned yet.</p> : <ol className={styles.schedule}>
      {data.rounds.map((r) => <li key={r.roundNumber}><b>Round {r.roundNumber}</b><span>{r.courseName ?? "Course not picked yet"}</span><small>{day(r.playDate) ?? `Day ${r.dayNumber}`}</small></li>)}
    </ol>}
  </div>;
}

function PlayersTab({ data }: { data: WebsiteTrip }) {
  return <div className={styles.card}>
    <h2>Players</h2>
    {data.members.length === 0 ? <p className={styles.muted}>No one has joined yet.</p> : <ul className={styles.members}>
      {data.members.map((m) => <li key={m.name}><ProfileAvatar name={m.name} photoUrl={m.avatarUrl} size={36} /><span>{m.name}</span>{m.organizer && <small>Organizer</small>}</li>)}
    </ul>}
    {data.invitedCount > 0 && <p className={styles.muted}>{data.invitedCount} more invited, not joined yet.</p>}
  </div>;
}

/** Organizers only. Website editing comes in a later round; for now it points to the app's Trip Settings. */
function OrganizerTab({ data }: { data: WebsiteTrip }) {
  return <div className={styles.card}>
    <h2>Organizer</h2>
    <p className={styles.muted}>Only organizers see this tab. Managing the trip from the website is coming next — use Trip Settings in the app for now.</p>
    {data.invitedCount > 0 && <p className={styles.muted} style={{ marginTop: 10 }}>{data.invitedCount} invite{data.invitedCount === 1 ? "" : "s"} still waiting on an answer.</p>}
  </div>;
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
    <div className={styles.frame}>
      {board ? <LiveTvBoard data={board} show="both" framed />
        : <div className={tv.screen} data-framed=""><p className={tv.empty} role="alert">Couldn&apos;t show this trip&apos;s board.</p></div>}
    </div>
    <aside className={`${styles.card} ${styles.statsCard}`} aria-label="Stats insights">
      <h2>Stats insights</h2>
      {stats ? <GolfTripStats stats={stats} /> : <p className={styles.muted}>No stats yet.</p>}
    </aside>
  </div>;
}

/** Trip not found / couldn't load: same frame, a short message and a way back. */
export function WebsiteTripMessage({ title, copy, displayName }: { title: string; copy: string; displayName: string | null }) {
  return <DashboardShell active="trips" displayName={displayName}>
    <div className={styles.page}>
      <Link href="/dashboard/trips" className={styles.back}><ArrowLeft size={15} aria-hidden /> All trips</Link>
      <div className={styles.card}><h2>{title}</h2><p className={styles.muted}>{copy}</p></div>
    </div>
  </DashboardShell>;
}
