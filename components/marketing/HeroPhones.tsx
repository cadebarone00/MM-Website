"use client";

import { useEffect, useRef } from "react";
import { TripHomePreview } from "./TripHomePreview";
import styles from "./HeroPhones.module.css";

/**
 * Hero phones (owner sketch 2026-12-12): three phones overlapping on the right. The two at the back are still
 * pictures (Trip Home, a live leaderboard); the front one is a feed that scrolls by itself and can be scrolled by
 * hand, with a fade to dark and a headline at the bottom (Robinhood Social style). All names and scores are made up.
 */
export function HeroPhones() {
  return <div className={styles.stack} role="img" aria-label="Design concept: three Balata app screens. A trip home, a live leaderboard, and a feed of friends' rounds and results.">
    <div className={`${styles.phone} ${styles.back1}`} aria-hidden="true"><TripHomePreview /></div>
    <div className={`${styles.phone} ${styles.back2}`} aria-hidden="true"><LeaderboardScreen /></div>
    <div className={`${styles.phone} ${styles.front}`}><FeedScreen /></div>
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

function FeedCards() {
  return <>
    <article className={styles.post}>
      <header><Avatar initials="RT" /><span><b>Ryan T.</b> · 12m ago</span></header>
      <p>Shot 78 at Mission Hills. Back nine was a different sport.</p>
      <div className={styles.card}>
        <div className={styles.cardHead}><strong>Scorecard</strong><span>Back 9 · 37</span></div>
        <div className={styles.holes}>{["4", "3", "5", "4", "4", "3", "5", "4", "5"].map((s, i) => <span key={i} className={i === 1 || i === 6 ? styles.birdie : undefined}>{s}</span>)}</div>
      </div>
    </article>
    <article className={styles.post}>
      <header><Avatar initials="IN" /><span><b>The Invitational</b> · Round 2</span></header>
      <p>Team Gold takes the lead heading into the final day.</p>
      <div className={styles.card}>
        <div className={styles.cardHead}><strong>Team points</strong><span>12 to play</span></div>
        <div className={styles.split}><i style={{ width: "62%" }} /></div>
        <div className={styles.cardHead}><span>Gold 7½</span><span>Green 4½</span></div>
      </div>
    </article>
    <article className={styles.post}>
      <header><Avatar initials="JM" /><span><b>Jake M.</b> · 40m ago</span></header>
      <p>Three skins on the back nine. Drinks are on me.</p>
      <div className={styles.card}><div className={styles.cardHead}><strong>Skins</strong><span>3 won · $45</span></div></div>
    </article>
    <article className={styles.post}>
      <header><Avatar initials="WP" /><span><b>Will P.</b> · 1h ago</span></header>
      <p>Closed it out on 16.</p>
      <div className={styles.card}><div className={styles.cardHead}><strong>Match</strong><span className={styles.gold}>Won 3&amp;2</span></div><p className={styles.small}>Will &amp; Nate def. Chris &amp; Ben</p></div>
    </article>
    <article className={styles.post}>
      <header><Avatar initials="TL" /><span><b>Thursday League</b> · Week 6</span></header>
      <div className={styles.card}>
        <div className={styles.cardHead}><strong>Standings</strong><span>Week 6 of 10</span></div>
        {[["1", "Marcus L.", "84 pts"], ["2", "Ryan T.", "79 pts"], ["3", "Ben K.", "71 pts"]].map(([p, n, pts]) => <div className={styles.cardHead} key={n}><span>{p}. {n}</span><span>{pts}</span></div>)}
      </div>
    </article>
  </>;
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
    <div className={styles.feed} ref={listRef} tabIndex={0} aria-label="Sample feed (scrolls)">
      <FeedCards />
      <div aria-hidden="true"><FeedCards /></div>
    </div>
    <div className={styles.fade} aria-hidden="true">
      <strong>Your crew, every round</strong>
      <span>Rounds, matches and standings from your friends, trips and leagues.</span>
      <small>DESIGN CONCEPT</small>
    </div>
  </div>;
}
