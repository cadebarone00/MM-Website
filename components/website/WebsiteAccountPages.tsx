import { PageIntro, SectionHeading } from "@/components/marketing/WebsiteShell";
import { DashboardShell } from "./DashboardShell";
import type { WebsiteAccount, WebsiteLeagues } from "@/lib/website/dashboardAccount";
import site from "@/components/marketing/MarketingWebsite.module.css";
import styles from "./Insights.module.css";

/** Website dashboard → Leagues and → Account settings (owner 2026-11-30). Look-only, like the other dashboard pages. */
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function WebsiteLeaguesPage({ data, sampleQuery }: { data: WebsiteLeagues; sampleQuery: string }) {
  return <DashboardShell active="leagues" displayName={data.displayName} sampleQuery={sampleQuery}>
    <PageIntro label="YOUR LEAGUES" title={<>Every league,<br /><em>one place.</em></>} copy="The leagues you're in and the ones you've played. Open the app to join, score and run a league." />
    <section className={site.how} id="leagues">
      <SectionHeading label="LEAGUES" title="Leagues" />
      {!data.leagues.connected ? <p className={styles.empty}>We couldn&apos;t load your leagues right now.</p>
        : data.leagues.value.length === 0 ? <p className={styles.empty}>No leagues yet.</p>
        : <div className={styles.cardGrid}>{data.leagues.value.map((l) => <article key={l.id} className={styles.partCard}>
          <p className={site.eyebrow}>{l.section.toUpperCase()}</p><h3>{l.name}</h3>
          <p>{[l.course || null, l.date ? day(l.date) : null, `${l.playerCount} player${l.playerCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</p>
        </article>)}</div>}
    </section>
  </DashboardShell>;
}

export function WebsiteAccountPage({ data, sampleQuery }: { data: WebsiteAccount; sampleQuery: string }) {
  const rows: [string, string][] = [["Name", data.displayName], ["Username", `@${data.username}`], ["Email", data.email]];
  return <DashboardShell active="account" displayName={data.displayName} sampleQuery={sampleQuery}>
    <PageIntro label="ACCOUNT SETTINGS" title={<>Your account,<br /><em>at a glance.</em></>} copy="Change your name, photo, password and settings in the Balata app." />
    <section className={styles.statSection}>
      <div className={styles.tiles}>{rows.map(([label, value]) => <div key={label} className={styles.tile}><p>{label}</p><b style={{ fontSize: 22, overflowWrap: "anywhere" }}>{value}</b></div>)}</div>
    </section>
  </DashboardShell>;
}
