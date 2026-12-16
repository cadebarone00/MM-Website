import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import Link from "next/link";
import { ChevronRight, Flag, Plus } from "lucide-react";
import { formatDateRange } from "@/lib/platform/publicSite";
import type { PastTournament } from "@/lib/platform/pastTournaments";
import { TourneyActions } from "./TourneyActions";
import { PublicTournamentSearch } from "./PublicTournamentSearch";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import type { TourneysHomeData } from "@/lib/platform/tourneyScreensData";
import landing from "./SectionLanding.module.css";
import { SignInRequiredLink } from "./SignInRequiredLink";
import styles from "./JoinTournament.module.css";
import { JoinTournamentEntrance } from "@/components/motion/JoinTournamentEntrance";

/**
 * Tourneys (/tournaments/join): create or join a tournament (by code), find public ones (by name, location or date; Live,
 * Upcoming and Past), go to My Tournaments, or revisit the finished tournaments you played in. The data comes from
 * loadTourneysHome (website page and the app's /api/app/tourneys?view=join).
 */
export function JoinTournamentPage({ past, codeTournaments }: TourneysHomeData) {

  return <>
    <JoinTournamentEntrance className={`${styles.page} ${styles.tourneys}`}>
      <h1 className={landing.title}>Tourneys</h1>
      <div className={styles.photoPanel}>
      <h2 className={styles.descriptor}>Get started</h2>
      <TourneyActions create={<SignInRequiredLink href="/tournaments/code/new" className={styles.actionBox} message="Sign in to create a tournament"><Plus size={22} aria-hidden="true" /><span>Create a Tournament</span></SignInRequiredLink>} />
      </div>
      <div className={styles.lowerContent}>
      <PublicTournamentSearch />

      <section aria-labelledby="my-tournaments-heading" className={styles.tournamentSection}>
        <h2 id="my-tournaments-heading" className={styles.descriptor}>My Tournaments</h2>
        {codeTournaments.some((t) => t.status === "live") && <div className={styles.past}>
          <h3 className={styles.pastLabel}>Current</h3>
          <CodeTournamentRows tournaments={codeTournaments.filter((t) => t.status === "live")} />
        </div>}
        <div className={styles.past}>
        <h3 className={styles.pastLabel}>Past Tournaments</h3>
        {!past.signedIn ? <p className={styles.note}><Link href="/login">Log in</Link> to see your past tournaments.</p>
          : !past.ok ? <p className={styles.note} role="alert">We couldn&apos;t load your past tournaments right now. Refresh the page to try again.</p>
          : past.tournaments.length === 0 && !codeTournaments.some((t) => t.status === "ended") ? <p className={styles.note}>No past tournaments yet.</p>
          : <><CodeTournamentRows tournaments={codeTournaments.filter((t) => t.status === "ended")} /><TournamentRows tournaments={past.tournaments} /></>}
        </div>
      </section>
      </div>
    </JoinTournamentEntrance>
  </>;
}

/**
 * One tappable row per tournament year; shared with My Tournaments, which
 * passes `enter` to add an explicit Enter Tournament button to each card.
 */
export function TournamentRows({ tournaments, enter = false }: { tournaments: PastTournament[]; enter?: boolean }) {
  return <ul className={styles.list}>{tournaments.map((t) =>
    <li key={`${t.href}-${t.year}`} className={enter ? styles.card : undefined}>
      <Link href={t.href} className={styles.row}>
        <span className={styles.badge} aria-hidden="true"><Flag size={20} /></span>
        <span className={styles.rowText}>
          <strong>{t.name} {t.year}</strong>
          {t.destination && <span>{t.destination}</span>}
          {t.startDate && <span className={styles.dates}>{formatDateRange(t.startDate, t.endDate)}</span>}
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
      {enter && <Link href={t.href} className={styles.enter}>
        Enter Tournament<span className={styles.srOnly}> {t.name} {t.year}</span>
      </Link>}
    </li>)}
  </ul>;
}

/** Tournaments joined by code, one row each, opening the tournament. */
function CodeTournamentRows({ tournaments }: { tournaments: MyCodeTournament[] }) {
  if (!tournaments.length) return null;
  return <ul className={styles.list}>{tournaments.map((t) =>
    <li key={t.id}>
      <Link href={`/tournaments/code/${t.id}`} className={styles.row}>
        <span className={styles.badge} aria-hidden="true"><Flag size={20} /></span>
        <span className={styles.rowText}>
          <strong>{t.name}</strong>
          {t.course && <span>{courseDisplayName(t.course)}</span>}
          {t.firstDate && <span className={styles.dates}>{formatDateRange(t.firstDate, t.lastDate ?? t.firstDate)}</span>}
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
    </li>)}
  </ul>;
}
