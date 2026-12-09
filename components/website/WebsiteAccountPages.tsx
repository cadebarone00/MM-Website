import { PageIntro } from "@/components/marketing/WebsiteShell";
import { DashboardShell } from "./DashboardShell";
import type { WebsiteAccount } from "@/lib/website/dashboardAccount";
import styles from "./Insights.module.css";

/** Website dashboard → Account settings (owner 2026-11-30). Look-only, like the other dashboard pages. */

export function WebsiteAccountPage({ data, sampleQuery }: { data: WebsiteAccount; sampleQuery: string }) {
  const rows: [string, string][] = [["Name", data.displayName], ["Username", `@${data.username}`], ["Email", data.email]];
  return <DashboardShell active="account" displayName={data.displayName} sampleQuery={sampleQuery}>
    <PageIntro label="ACCOUNT SETTINGS" title={<>Your account,<br /><em>at a glance.</em></>} copy="Change your name, photo, password and settings in the Balata app." />
    <section className={styles.statSection}>
      <div className={styles.tiles}>{rows.map(([label, value]) => <div key={label} className={styles.tile}><p>{label}</p><b style={{ fontSize: 22, overflowWrap: "anywhere" }}>{value}</b></div>)}</div>
    </section>
  </DashboardShell>;
}

/** Developer (owner 2026-11-30): Cade + Cam's tools in one place. */
const DEV_TOOLS: { title: string; where: string; copy: string; href?: string }[] = [
  { title: "Sponsorships & UI", where: "ADMIN ACCOUNTS", copy: "Design scoreboard sponsor panels and plan daily rotations.", href: "/admin/sponsorships" },
  { title: "Admin dashboard", where: "LIVE SITE · ADMIN ACCOUNTS", copy: "Announcements, highlights, notification tests and access requests. Opens only for accounts marked admin.", href: "/admin" },
  { title: "Simulator", where: "YOUR COMPUTER ONLY", copy: "Every screen and state in phone, TV and desktop frames. Run the website locally, then open localhost:3001/dev." },
  { title: "Building blocks", where: "IN THE APP", copy: "The app's building blocks and dev screens: Profile → Building blocks, for developer logins." },
];
export function WebsiteDeveloperPage({ displayName, sampleQuery }: { displayName: string; sampleQuery: string }) {
  return <DashboardShell active="developer" displayName={displayName} sampleQuery={sampleQuery}>
    <header className={styles.statsHead}><div><h1>Developer</h1><p>Tools for Balata developers. Only developer accounts see this.</p></div></header>
    <section className={styles.listSection}><div className={styles.cardGrid}>{DEV_TOOLS.map((t) => <article key={t.title} className={styles.partCard}>
      <p className={styles.devWhere}>{t.where}</p><h3>{t.title}</h3><p>{t.copy}</p>
      {t.href && <a className={styles.open} href={t.href}>Open {t.title.toLowerCase()} →</a>}
    </article>)}</div></section>
  </DashboardShell>;
}
