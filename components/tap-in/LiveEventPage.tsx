"use client";

import { useState, useSyncExternalStore } from "react";
import { LiveTvPage } from "./LiveTvPage";
import { LiveHeader } from "./LiveHeader";
import { FollowButton } from "./FollowButton";
import { WatchPage } from "@/components/platform/WatchPage";
import { KeepMaroon } from "@/components/KeepMaroon";
import type { WatchView } from "@/lib/platform/watchView";
import type { LiveTheme } from "@/lib/platform/liveTheme";
import styles from "./LiveEventPage.module.css";

/** Phone width: the same cutoff TV mode uses for its narrow layout. */
const PHONE = "(max-width: 700px)";
const subscribe = (change: () => void) => { const query = window.matchMedia(PHONE); query.addEventListener("change", change); return () => query.removeEventListener("change", change); };

export type LiveMode = "board" | "tv";

/**
 * An event's page (/tap-in/<code>), Board / TV mode pills (owner 2026-11-23, approved):
 * - Board (always first): today's live page (Leaderboard, Matches, Stats, scorecards), to tap or click around.
 * - TV mode: the scrolling TV board. A wide screen gets the full board (names open trip profiles, a Stats slide-out);
 *   a phone gets a 16×9 TV screen with Full screen and the stats insights under it.
 * `sample` / `wide` / `start` (the dev simulator): made-up data, the simulator's View, and its Conditionals.
 * `theme` (owner 2026-12-12): Balata green, or maroon for The Maroon's own events (the default, so older callers look the same).
 */
export function LiveEventPage({ code, sample, wide, start, theme = "maroon" }: { code: string; sample?: WatchView | "missing"; wide?: boolean;
  start?: { mode?: LiveMode; statsOpen?: boolean; full?: boolean }; theme?: LiveTheme }) {
  const [mode, setMode] = useState<LiveMode>(start?.mode ?? "board");
  /** A computer: TV mode's stats panel (a box on the page) and whether it is open; the header and board collapse beside it. */
  const [statsSlot, setStatsSlot] = useState<HTMLElement | null>(null);
  const [statsOpen, setStatsOpen] = useState(start?.statsOpen ?? false);
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => null);
  const isWide = wide ?? (phone === null ? null : !phone);
  if (isWide === null) return null;
  const pills = <ModePills mode={mode} onMode={setMode} />;
  // A computer (owner 2026-12-14): one header that never changes between Board and TV mode, the page or the TV board under it.
  if (isWide) {
    const open = mode === "tv" && statsOpen;
    const shell = <div className={styles.wideShell} data-stats={open ? "open" : undefined}>
      <div className={styles.main}>
        <LiveHeader code={code} sample={sample} />
        {/* Board | TV mode, bottom left of the screen in both modes (owner 2026-12-14). */}
        <div className={styles.modeDock}>{pills}</div>
        {mode === "board" ? <WatchPage code={code} sample={sample} brand={theme === "maroon" ? "The Maroon" : "Balata"} chrome={false} />
          : <div className={styles.tvStage}><LiveTvPage code={code} show="both" interactive sample={sample} withStats start={start} below statsSlot={statsSlot} statsOpen={statsOpen} onStatsOpen={setStatsOpen} /></div>}
      </div>
      <div ref={setStatsSlot} className={styles.statsSlot} data-open={open ? "" : undefined} />
    </div>;
    return theme === "green" ? <div className={styles.green}>{shell}</div> : <KeepMaroon>{shell}</KeepMaroon>;
  }
  // A phone (owner 2026-12-16): Follow under the Board | TV mode pills.
  const follow = sample ? null : <div className={styles.followBar}><FollowButton code={code} /></div>;
  const page = mode === "board" ? <WatchPage code={code} sample={sample} brand={theme === "maroon" ? "The Maroon" : "Balata"} toolbar={<><div className={styles.pillBar}>{pills}</div>{follow}</>} />
    : isWide ? <LiveTvPage code={code} show="both" interactive sample={sample} controls={pills} withStats start={start} />
    : <LiveTvPage code={code} show="both" sample={sample} layout="phone" controls={<div className={styles.pillBar}>{pills}</div>} withStats start={start} />;
  // Green: one wrapper swaps the maroon colors for Balata greens on everything inside (LiveEventPage.module.css).
  // Maroon: KeepMaroon holds The Maroon's colors even though Balata green is the site default (owner 2026-12-22).
  return theme === "green" ? <div className={styles.green}>{page}</div> : <KeepMaroon>{page}</KeepMaroon>;
}

/** Board | TV mode. */
function ModePills({ mode, onMode }: { mode: LiveMode; onMode: (mode: LiveMode) => void }) {
  return <div className={styles.pills} role="group" aria-label="View">
    {([["board", "Board"], ["tv", "TV mode"]] as const).map(([id, label]) =>
      <button key={id} type="button" className={styles.pill} aria-pressed={mode === id} onClick={() => onMode(id)}>{label}</button>)}
  </div>;
}
