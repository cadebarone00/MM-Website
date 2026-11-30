import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardShell, type DashboardArea } from "./DashboardShell";
import type { WebsiteGolf } from "@/lib/website/playerGolf";
import type { WebsiteLeagues } from "@/lib/website/dashboardAccount";
import site from "@/components/marketing/MarketingWebsite.module.css";
import styles from "./Insights.module.css";

/**
 * Website dashboard → Golf trips, Tournaments, Leagues (owner 2026-11-30): laid out like Stats, no maroon intro box.
 * Top = a rundown (how many upcoming / live / past), then a big tab selector (picked tab underlined, `?tab=`), then the list.
 */
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Tab = { id: string; label: string; count: number };
/** The tab asked for in the URL, else the first one with something in it, else the first. */
export function pickTab(tabs: Tab[], asked: string | undefined): string {
  return tabs.find((t) => t.id === asked)?.id ?? tabs.find((t) => t.count > 0)?.id ?? tabs[0].id;
}

function EventListPage({ active, title, rundown, tabs, tab, path, sampleQuery, displayName, children }: { active: DashboardArea; title: string;
  rundown: [string, number][]; tabs: Tab[]; tab: string; path: string; sampleQuery: string; displayName: string; children: ReactNode }) {
  const href = (id: string) => { const q = new URLSearchParams(sampleQuery.replace(/^\?/, "")); q.set("tab", id); return `${path}?${q}`; };
  return <DashboardShell active={active} displayName={displayName} sampleQuery={sampleQuery}>
    <header className={styles.statsHead}><div><h1>{title}</h1></div></header>
    <div className={styles.rundown}>{rundown.map(([label, n]) => <div key={label} className={styles.tile}><p>{label}</p><b>{n}</b></div>)}</div>
    <nav aria-label={title} className={styles.statsTabs}>{tabs.map((t) => <Link key={t.id} href={href(t.id)} aria-current={tab === t.id ? "page" : undefined}>{t.label} <small>{t.count}</small></Link>)}</nav>
    <section className={styles.listSection}>{children}</section>
  </DashboardShell>;
}

/** Golf trips: Upcoming / Past. Each card opens the trip's dashboard. */
export function WebsiteTrips({ golf, sampleQuery, asked }: { golf: WebsiteGolf; sampleQuery: string; asked?: string }) {
  const value = golf.trips.connected ? golf.trips.value : { current: [], past: [] };
  const tabs = [{ id: "upcoming", label: "Upcoming", count: value.current.length }, { id: "past", label: "Past", count: value.past.length }];
  const tab = pickTab(tabs, asked);
  const shown = tab === "past" ? value.past : value.current;
  const organizing = [...value.current, ...value.past].filter((t) => t.role === "organizer").length;
  return <EventListPage active="trips" title="Golf trips" displayName={golf.displayName} sampleQuery={sampleQuery} path="/dashboard/trips" tabs={tabs} tab={tab}
    rundown={[["Upcoming", value.current.length], ["Played", value.past.length], ["Organizing", organizing]]}>
    {!golf.trips.connected ? <p className={styles.empty}>We couldn&apos;t load your trips right now.</p>
      : shown.length === 0 ? <p className={styles.empty}>{tab === "past" ? "No past trips yet." : "No upcoming trips. Start one in the app."}</p>
      : <div className={styles.cardGrid}>{shown.map((t) => <Link key={`${t.href}${t.name}`} href={tripDashboardHref(t.href, sampleQuery)} className={`${styles.partCard} ${styles.tripLink}`}>
        <p className={site.eyebrow}>{tab === "past" ? "PLAYED" : "COMING UP"}{t.role === "organizer" ? " · ORGANIZER" : ""}</p><h3>{t.name}</h3>
        <p>{[t.destination, t.startDate ? day(t.startDate) : null, plural(t.playerCount, "player")].filter(Boolean).join(" · ")}</p>
        <span className={styles.open}>Open trip →</span>
      </Link>)}</div>}
  </EventListPage>;
}

/** A trip card's way in: the app's trip link ("/golf-trips/<id>") → the dashboard's trip page. The sample trips ("#") open the sample trip. */
function tripDashboardHref(appHref: string, sampleQuery: string) {
  const id = appHref.match(/^\/golf-trips\/([^/?#]+)/)?.[1] ?? "sample";
  return `/dashboard/trips/${encodeURIComponent(id)}${sampleQuery}`;
}

/** Tournaments: Upcoming (not finished yet) / Past, with your team. */
export function WebsiteTournaments({ golf, sampleQuery, asked }: { golf: WebsiteGolf; sampleQuery: string; asked?: string }) {
  const all = golf.tournaments.connected ? golf.tournaments.value : [];
  const now = today(), year = Number(now.slice(0, 4));
  const isPast = (t: (typeof all)[number]) => t.endDate ? t.endDate < now : t.year < year;
  const upcoming = all.filter((t) => !isPast(t)), past = all.filter(isPast);
  const tabs = [{ id: "upcoming", label: "Upcoming", count: upcoming.length }, { id: "past", label: "Past", count: past.length }];
  const tab = pickTab(tabs, asked);
  const shown = tab === "past" ? past : upcoming;
  return <EventListPage active="tournaments" title="Tournaments" displayName={golf.displayName} sampleQuery={sampleQuery} path="/dashboard/tournaments" tabs={tabs} tab={tab}
    rundown={[["Upcoming", upcoming.length], ["Played", past.length], ["Captain", all.filter((t) => t.isCaptain).length]]}>
    {!golf.tournaments.connected ? <p className={styles.empty}>We couldn&apos;t load your tournaments right now.</p>
      : shown.length === 0 ? <p className={styles.empty}>{tab === "past" ? "No past tournaments yet." : "No upcoming tournaments."}</p>
      : <div className={styles.cardGrid}>{shown.map((t) => <article key={`${t.href}${t.year}`} className={styles.partCard}>
        <p className={site.eyebrow}>{t.label.toUpperCase()}</p><h3>{t.name}</h3>
        <p>{[t.destination, t.startDate ? day(t.startDate) : null].filter(Boolean).join(" · ") || String(t.year)}</p>
        {t.team && <p className={styles.team}><i style={{ background: t.team.color }} aria-hidden />{t.team.name}{t.isCaptain ? " · Captain" : ""}</p>}
      </article>)}</div>}
  </EventListPage>;
}

/** Leagues: Live / Upcoming / Past (the app's own Leagues list). */
export function WebsiteLeaguesPage({ data, sampleQuery, asked }: { data: WebsiteLeagues; sampleQuery: string; asked?: string }) {
  const all = data.leagues.connected ? data.leagues.value : [];
  const by = (section: "Live" | "Upcoming" | "Past") => all.filter((l) => l.section === section);
  const tabs = [{ id: "live", label: "Live", count: by("Live").length }, { id: "upcoming", label: "Upcoming", count: by("Upcoming").length }, { id: "past", label: "Past", count: by("Past").length }];
  const tab = pickTab(tabs, asked);
  const shown = by(tab === "live" ? "Live" : tab === "upcoming" ? "Upcoming" : "Past");
  return <EventListPage active="leagues" title="Leagues" displayName={data.displayName} sampleQuery={sampleQuery} path="/dashboard/leagues" tabs={tabs} tab={tab}
    rundown={[["Live", by("Live").length], ["Upcoming", by("Upcoming").length], ["Past", by("Past").length]]}>
    {!data.leagues.connected ? <p className={styles.empty}>We couldn&apos;t load your leagues right now.</p>
      : shown.length === 0 ? <p className={styles.empty}>No {tab} leagues.</p>
      : <div className={styles.cardGrid}>{shown.map((l) => <article key={l.id} className={styles.partCard}>
        <p className={site.eyebrow}>{l.section.toUpperCase()}</p><h3>{l.name}</h3>
        <p>{[l.course || null, l.date ? day(l.date) : null, plural(l.playerCount, "player")].filter(Boolean).join(" · ")}</p>
      </article>)}</div>}
  </EventListPage>;
}
