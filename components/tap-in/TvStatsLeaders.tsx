"use client";

import { useEffect, useMemo, useState } from "react";
import { statsShown, type TripStatsView } from "@/components/platform/GolfTripStats";
import { formatTvStat, shortPlayerName, tvStatPairs } from "@/lib/platform/tvStatsLeaders";
import styles from "./TvStatsLeaders.module.css";

/** How long a pair of boards stays up, and how long the fade takes. */
const SHOW_MS = 12_000;
const FADE_MS = 700;

/**
 * TV mode's stats side panel (owner 2026-12-14): two little individual leaderboards (top 8 each) at a time. After a
 * while the pair fades away and the next pair fades in, round and round.
 */
export function TvStatsLeaders({ stats, roster = [] }: { stats: TripStatsView; roster?: string[] }) {
  const pairs = useMemo(() => {
    // Live trip Stats (owner 2027-01-02): the live set (cards not submitted yet too) when there is one.
    const shown = statsShown(stats);
    const names = new Map(shown.players.map((player) => [player.profileId, player.name]));
    return tvStatPairs(shown.rounds ?? [], (id) => shortPlayerName(names.get(id) ?? "Player"), roster);
  }, [stats, roster]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const count = pairs.length;
  useEffect(() => {
    if (count < 2) return;
    let swap = 0;
    const fade = window.setTimeout(() => {
      setVisible(false);
      swap = window.setTimeout(() => { setIndex((i) => (i + 1) % count); setVisible(true); }, FADE_MS);
    }, SHOW_MS);
    return () => { window.clearTimeout(fade); window.clearTimeout(swap); };
  }, [index, count]);
  if (!count) return null;
  const pair = pairs[index % count];
  return <div className={styles.pair} data-visible={visible ? "" : undefined} aria-live="off">
    {pair.map((board) => <section key={board.id} className={styles.board} aria-label={board.title}>
      <h3>{board.title}</h3>
      <ol>
        {board.rows.map((row, i) => <li key={`${row.name}-${i}`}><span className={styles.rank}>{i + 1}</span><span className={styles.name}>{row.name}</span><b>{formatTvStat(board.unit, row.value)}</b></li>)}
      </ol>
    </section>)}
  </div>;
}
