import Link from "next/link";
import { ArrowUpRight, Flag, MapPin, CalendarDays, Compass, Trophy, Users, SlidersHorizontal } from "lucide-react";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { insights } from "@/lib/insights/stats";
import { parScoringTrends } from "@/lib/insights/parScoringTrend";
import type { WebsiteGolf } from "@/lib/website/playerGolf";
import type { ClubhouseExtras, loadClubhouseBoard } from "@/lib/website/clubhouseServer";
import type { ClubhouseEvent } from "@/lib/website/clubhouse";
import { toParText } from "@/lib/platform/liveTv";
import { ClubhouseCareer } from "./ClubhouseCareer";
import { DashboardNavigation } from "./DashboardShell";
import styles from "./Clubhouse.module.css";
const number = (v: number | null | undefined, digits = 1) => v == null ? "—" : v.toFixed(digits);
const percent = (v: number | null) => v == null ? "—" : `${Math.round(v)}%`;
const date = (v: string | null) => v ? new Date(`${v}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "Dates to come";
export function Clubhouse({ golf, extras, events, board, query, today }: { golf: WebsiteGolf; extras: ClubhouseExtras; events: ClubhouseEvent[]; board: Awaited<ReturnType<typeof loadClubhouseBoard>>; query: string; today: string }) {
  const rounds = golf.rounds.connected ? golf.rounds.value : [];
  const stats = insights(rounds, { range: "all", only18: false, today });
  const parTrends = parScoringTrends(rounds.filter(round => round.datePlayed <= today));
  const event = events[0];
  const live = event?.state === "Live" || board?.statusItems?.some(item => item.word === "Live");
  const latest = [...rounds].sort((a, b) => b.datePlayed.localeCompare(a.datePlayed)).slice(0, 3);
  const upcomingTrips = events.filter(item => item.kind === "Trip" && item.state === "Upcoming").slice(0, 3);
  const advanced = [["Fairways", percent(stats.offTheTee.fairwaysPct), stats.offTheTee.fairwaysPct], ["Greens in regulation", percent(stats.approach.girPct), stats.approach.girPct], ["Scrambling", percent(stats.putting.scramblingPct), stats.putting.scramblingPct]] as const;
  return <div className={styles.page}>
    <a href="#clubhouse-main" className={styles.skip}>Skip to content</a>
    <div className={styles.backdrop} aria-hidden="true" />
    <DashboardNavigation active="overview" displayName={golf.displayName} sampleQuery={query} />
    <main id="clubhouse-main" className={styles.main}>
      <div className={styles.greeting}><h1>Welcome back, {golf.displayName.split(" ")[0]}.</h1></div>
      {!golf.rounds.connected && <p role="status" className={styles.notice}>Your round history is unavailable right now. Refresh to try again.</p>}
      <section className={styles.snapshots} aria-label="Player snapshot">
        {[["HANDICAP INDEX", number(stats.overview.handicapIndex), stats.overview.handicapChange == null ? "Your current index" : `${stats.overview.handicapChange > 0 ? "+" : ""}${stats.overview.handicapChange.toFixed(1)} over 5 rounds`], ["SCORING AVERAGE", number(stats.overview.scoringAverage), "18-hole rounds"], ["CAREER LOW", number(stats.overview.best?.total, 0), stats.overview.best?.course.name ?? "Your best is ahead"], ["ROUNDS PLAYED", golf.rounds.connected ? String(stats.rounds) : "—", "Every round tells a story"]].map(([label, value, detail]) => <article key={label} className={`${styles.glass} ${styles.snapshot}`}><p>{label}</p><strong>{value}</strong><span>{detail}</span></article>)}
      </section>
      <div className={styles.heroGrid}>
        <section className={`${styles.glass} ${styles.career}`}><div className={styles.panelHeading}><div><h2>Your career</h2></div><Link href={`/dashboard/stats?${query ? "sample=1&" : ""}tab=trends`} aria-label="Explore all trends"><ArrowUpRight /></Link></div><ClubhouseCareer handicap={stats.trends.handicap} score={stats.trends.score} parTrends={parTrends} firstRound={rounds.reduce<string | null>((first, round) => round.datePlayed <= today && (!first || round.datePlayed < first) ? round.datePlayed : first, null)} today={today} /></section>
        <section className={`${styles.glass} ${styles.discover}`} aria-label="Discover and upcoming golf trips">
          <div className={styles.panelHeading}><div><h2>Golf trips</h2></div><Compass size={22} strokeWidth={1.4} /></div>
          <Link href={`/dashboard/discover${query}`} className={styles.discoverLink}><span className={styles.discoverIcon}><Compass size={23} strokeWidth={1.4} /></span><span><strong>Discover</strong><small>Find courses and dream up your next trip.</small></span><ArrowUpRight size={18} /></Link>
          <div className={styles.tripHeading}><span>UPCOMING TRIPS</span><Link href={`/dashboard/trips${query}`}>View all <ArrowUpRight size={13} /></Link></div>
          {!golf.trips.connected ? <p className={styles.footnote}>Your trips could not be loaded. Refresh to try again.</p> : upcomingTrips.length ? upcomingTrips.map(trip => <Link className={styles.upcomingTrip} key={trip.id} href={trip.href}><span><b>{trip.name}</b><small>{trip.place || "Location to come"}</small></span><span>{date(trip.date)} <ArrowUpRight size={15} /></span></Link>) : <p className={styles.tripEmpty}>No upcoming trips yet. Your next getaway starts with an idea.</p>}
        </section>
      </div>
      <div className={styles.lowerGrid}>
        <section className={styles.glass}><div className={styles.panelHeading}><div><h2>A closer look</h2></div><SlidersHorizontal size={19} /></div><div className={styles.advanced}>{advanced.map(([label, value, pct]) => <div key={label}><div><span>{label}</span><b>{value}</b></div><div className={styles.track}><i style={{ width: `${pct ?? 0}%` }} /></div></div>)}</div><div className={styles.putts}><span>Putts / round</span><strong>{number(stats.putting.puttsPerRound)}</strong></div><Link href={`/dashboard/stats${query}`} className={styles.panelLink}>Explore advanced stats <ArrowUpRight size={16} /></Link></section>
        <section className={styles.glass}><div className={styles.panelHeading}><div><h2>Recent rounds</h2></div><Flag size={19} /></div>{latest.length ? latest.map(r => <Link href={`/dashboard/history${query}`} className={styles.round} key={r.id}><span className={styles.roundScore}>{r.total}</span><span><b>{r.course.name}</b><small>{date(r.datePlayed)} · {r.holesPlayed} holes</small></span><ArrowUpRight size={14} /></Link>) : <p className={styles.empty}>{golf.rounds.connected ? "Play a round in the app to start your story." : "Round history is unavailable."}</p>}<Link href={`/dashboard/history${query}`} className={styles.panelLink}>All rounds <ArrowUpRight size={16} /></Link></section>
        <section className={styles.glass}><div className={styles.panelHeading}><div><h2>Your people</h2></div><Users size={19} /></div>{extras.friends.connected && extras.friends.value.length ? extras.friends.value.slice(0, 4).map((friend, i) => <div className={styles.friend} key={`${friend.name}-${i}`}><ProfileAvatar name={friend.name} photoUrl={friend.photoUrl} size={34} /><span><b>{friend.name}</b><small>{friend.tripMate ? "Golf trip friend" : "Your golf circle"}</small></span></div>) : <p className={styles.empty}>{extras.friends.connected ? "Your golf friends will appear here. Find your people in the app." : "Your friends could not be loaded."}</p>}<span className={styles.footnote}>The people you share the game with.</span></section>
      </div>
      <div className={styles.bottomGrid}><section className={`${styles.glass} ${styles.event}`}><div className={styles.panelHeading}><div><h2>{live ? "In play" : event?.state === "Recent" ? "The last chapter" : "Your next chapter"}</h2></div><span className={styles.badge} data-live={live || undefined}>{live ? "● Live" : event?.state ?? "Your golf"}</span></div>
          {event ? <><p className={styles.eventKind}>{event.kind}</p><h3>{event.name}</h3><div className={styles.eventMeta}><span><MapPin size={13} />{event.place || "Location to come"}</span><span><CalendarDays size={13} />{date(event.date)}</span></div>
            {board?.individual?.length ? <table className={styles.leaderboard}><caption>Leaderboard · latest loaded scores</caption><thead><tr><th>Pos</th><th>Player</th><th>Thru</th><th>Total</th></tr></thead><tbody>{board.individual.map((row, i) => <tr key={`${row.name}-${i}`}><td>{row.position || "—"}</td><th scope="row">{row.name}</th><td>{row.thru}</td><td>{toParText(row.total)}</td></tr>)}</tbody></table> : board?.match ? <div className={styles.teamScore}>{board.match.teams.map(team => <div key={team.name}><span>{team.name}</span><strong>{team.points}</strong></div>)}</div> : <div className={styles.eventMoment}><Flag size={28} strokeWidth={1} /><p>{event.state === "Upcoming" ? "Something to look forward to." : "Your people. Your competition."}</p><span>{event.players != null ? `${event.players} players · ` : ""}Schedule, details & standings</span></div>}
            <Link className={styles.panelLink} href={event.href}>Explore {event.kind.toLowerCase()} <ArrowUpRight size={16} /></Link>
          </> : <div className={styles.empty}><Flag size={32} /><p>{!golf.trips.connected || !golf.tournaments.connected || !extras.leagues.connected ? "Some events could not be loaded. Refresh to try again." : "Your next great golf memory starts here."}</p><Link href={`/dashboard/trips${query}`}>Explore your trips →</Link></div>}
        </section><section className={styles.glass}><div className={styles.panelHeading}><div><h2>Personal bests</h2></div><Trophy size={19} /></div><div className={styles.records}><div><strong>{number(stats.overview.lowestNine, 0)}</strong><span>Lowest nine</span></div><div><strong>{number(stats.records.mostBirdies?.birdies, 0)}</strong><span>Birdies in a round</span></div><div><strong>{stats.scoring.holes ? stats.records.longestParStreak : "—"}</strong><span>Par-or-better streak</span></div></div><Link className={styles.panelLink} href={`/dashboard/stats?${query ? "sample=1&" : ""}tab=records`}>Your milestones <ArrowUpRight size={16} /></Link></section></div>
      {events.length > 1 && <section className={`${styles.glass} ${styles.calendar}`}><div className={styles.panelHeading}><div><h2>Around your clubhouse</h2></div><CalendarDays size={19} /></div><div>{events.slice(1, 4).map(item => <Link href={item.href} key={`${item.kind}-${item.id}`}><small>{item.kind} · {item.state}</small><b>{item.name}</b><span>{date(item.date)} <ArrowUpRight size={14} /></span></Link>)}</div></section>}
      <footer className={styles.footer}><Link href="/">BALATA</Link><span>Your game, with a little more perspective.</span><Link href="/#download">Take it to the course ↗</Link></footer>
    </main>
  </div>;
}
