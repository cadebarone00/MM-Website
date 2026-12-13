"use client";

import { useEffect, useRef } from "react";
import { TripHomePreview } from "./TripHomePreview";
import { IPhoneFrame } from "./IPhoneFrame";
import styles from "./HeroPhones.module.css";

/**
 * Hero phones (owner sketch 2026-12-12): three phones overlapping on the right. The two at the back are still
 * pictures (Trip Home, a live leaderboard); the front one is a column of example testimonials that scrolls by itself and can be scrolled by
 * hand, with a fade to dark and a headline at the bottom (Robinhood Social style). All names and scores are made up.
 */
export function HeroPhones() {
  return <div className={styles.stack}>
    <div className={`${styles.phone} ${styles.back1}`} aria-hidden="true"><IPhoneFrame><TripHomePreview /></IPhoneFrame></div>
    <div className={`${styles.phone} ${styles.back2}`} aria-hidden="true"><IPhoneFrame><LeaderboardScreen /></IPhoneFrame></div>
    <div className={`${styles.phone} ${styles.front}`}><IPhoneFrame><FeedScreen /></IPhoneFrame></div>
  </div>;
}

function StatusBar() {
  return <div className={styles.status}><span>9:41</span><span className={styles.island} /><span>● ▰</span></div>;
}

const BOARD = [["1", "Ryan T.", "-3", "14"], ["2", "Marcus L.", "-1", "15"], ["T3", "Jake M.", "E", "13"], ["T3", "Will P.", "E", "16"], ["5", "Chris D.", "+2", "14"], ["6", "Nate S.", "+4", "12"], ["7", "Ben K.", "+5", "15"]];

function LeaderboardScreen() {
  return <div className={styles.screen}>
    <StatusBar />
    <div className={styles.title}><strong>The Invitational</strong><span className={styles.live}>● LIVE</span></div>
    <div className={styles.teams}>
      <div><span>TEAM GOLD</span><strong>7½</strong></div>
      <div className={styles.teamBar}><i style={{ width: "62%" }} /></div>
      <div><span>TEAM GREEN</span><strong>4½</strong></div>
    </div>
    <div className={styles.boardHead}><span>POS</span><span>PLAYER</span><span>TOT</span><span>THRU</span></div>
    {BOARD.map(([pos, name, tot, thru]) => <div className={styles.boardRow} key={name}><span>{pos}</span><span>{name}</span><b className={tot.startsWith("-") ? styles.under : undefined}>{tot}</b><span>{thru}</span></div>)}
  </div>;
}

function Avatar({ initials }: { initials: string }) {
  return <span className={styles.avatar}>{initials}</span>;
}

/**
 * Example testimonials (owner 2026-12-12). NOT real reviews: every card says "Example" until real quotes from testers
 * (with their OK) replace them. Swap the entries in TESTIMONIALS; keep `example: true` on any that aren't real.
 */
const TESTIMONIALS = [
  { initials: "RT", name: "Ryan T.", role: "Trip organizer · 12 players", quote: "Planning our annual trip used to be a group chat nightmare. Now the tee times, teams and scores all live in one place.", stat: ["Trips planned", "3"], example: true },
  { initials: "ML", name: "Marcus L.", role: "Weekend golfer", quote: "The live leaderboard is the best part. Everyone checks it between shots.", stat: ["Rounds tracked", "41"], example: true },
  { initials: "JM", name: "Jake M.", role: "League commissioner", quote: "Standings update themselves after every round. I haven't touched a spreadsheet all season.", stat: ["League weeks", "10"], example: true },
  { initials: "WP", name: "Will P.", role: "Team captain", quote: "The team draft felt like a real draft night. The trash talk started a month early.", stat: ["Match record", "4-1"], example: true },
  { initials: "CD", name: "Chris D.", role: "Plays every Saturday", quote: "Skins and Nassau settle themselves. No more arguing in the parking lot.", stat: ["Skins won", "12"], example: true },
] as const;

function TestimonialCards() {
  return <>{TESTIMONIALS.map((t) => <article className={styles.review} key={t.name}>
    <header><Avatar initials={t.initials} /><span><b>{t.name}</b><small>{t.role}</small></span>{t.example && <em className={styles.exampleTag}>EXAMPLE</em>}</header>
    <p>“{t.quote}”</p>
    <div className={styles.reviewStat}><span>{t.stat[0]}</span><b>{t.stat[1]}</b></div>
  </article>)}</>;
}

/** Scrolls slowly by itself; pauses for a few seconds whenever someone scrolls it by hand. Loops forever. */
function FeedScreen() {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pausedUntil = 0;
    let position = list.scrollTop;
    let frame = 0;
    let last = performance.now();
    const pause = () => { pausedUntil = performance.now() + 3000; };
    const tick = (now: number) => {
      const step = Math.min(now - last, 50);
      last = now;
      const half = list.scrollHeight / 2;
      if (now < pausedUntil) position = list.scrollTop;
      else {
        position += step * 0.025;
        if (position >= half) position -= half;
        list.scrollTop = position;
      }
      if (list.scrollTop >= half) { list.scrollTop -= half; position = list.scrollTop; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    list.addEventListener("wheel", pause, { passive: true });
    list.addEventListener("touchstart", pause, { passive: true });
    list.addEventListener("pointerdown", pause);
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener("wheel", pause);
      list.removeEventListener("touchstart", pause);
      list.removeEventListener("pointerdown", pause);
    };
  }, []);
  return <div className={styles.screen}>
    <StatusBar />
    <div className={styles.feed} ref={listRef} tabIndex={0} aria-label="Example reviews (scrolls). These are examples, not real reviews.">
      <TestimonialCards />
      <div aria-hidden="true"><TestimonialCards /></div>
    </div>
    <div className={styles.fade} aria-hidden="true">
      <strong>Hear it from the crew</strong>
      <span>What groups say after a season on Balata.</span>
      <small>EXAMPLE REVIEWS · REAL ONES COMING SOON</small>
    </div>
  </div>;
}
