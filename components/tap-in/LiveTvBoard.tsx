"use client";

import { createPortal } from "react-dom";
import { Shuffle } from "lucide-react";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { pointsText, toParText, tvBoards, tvScoreText, tvSideScore, tvTeamText, TV_PHASE_WORD, type TvBoardData, type TvShow } from "@/lib/platform/liveTv";
import styles from "./LiveTvBoard.module.css";

/** A board waits this long at the top, then slowly scrolls down, then waits this long at the bottom (a board that fits just waits twice this). */
const HOLD_SECONDS = 4;
/** The scroll is slow and steady: about this many seconds per screenful of rows. */
const SECONDS_PER_SCREEN = 8;
/** On the broadcast (`turnSeconds`) a board gets one short turn: still for this share of it, then one screenful of scrolling, then still again. A long board carries on from there on its next turn. */
const TURN_HOLD = 0.25;
/** Which boards TV mode plays: Shuffle = the organizer's pick (both boards take turns), or just Individual / just Team. */
type Pick = "shuffle" | "individual" | "match";

/**
 * The Maroon Live TV mode (project_specs.md, Step 4): a BlueGolf-style leaderboard for a big screen. The individual
 * board and/or the match play board, each scrolling slowly top to bottom and starting over; with both, they take turns.
 * Nothing to tap. Reduced motion: pages through instead of scrolling.
 */
export function LiveTvBoard({ data, show, surface = "desktop", player, homeHref, framed, hideTitle, controls, stats, statsStartOpen, statsSlot, statsOpen: statsOpenProp, onStatsOpen, overlay, breaks = 0, onTurn, turnSeconds }: { /** A trip's broadcast: how long a board is up each time. */ turnSeconds?: number;
  /** 3D shots play over the board (LiveShotsLayer). */ overlay?: ReactNode; /** How many breaks for shots there have been: after each, the next board starts at its top. */ breaks?: number;
  /** A board has shown all its rows: true = shots are playing now, so stay put until the break is over. */ onTurn?: () => boolean; data: TvBoardData; show: TvShow;
  /** Where it's open: a computer / TV browser ("desktop"), a phone's browser ("mobile") or the app ("app"); phones get a narrow layout. */
  surface?: "desktop" | "mobile" | "app";
  /** Desktop = TV (owner 2026-11-23), the mouse extras a TV ignores: names with a trip profile can be clicked (and the
   *  scroll pauses under the mouse), and "The Maroon Live" goes back to the directory. */
  player?: { has: (name: string) => boolean; open: (name: string) => void }; homeHref?: string;
  /** Plays inside a box (the phone's 16×9 TV screen) instead of filling the whole screen. */
  framed?: boolean;
  /** The event's name is shown above the board (LiveHeader), so leave the middle of this header empty. */
  hideTitle?: boolean;
  /** Bottom left: the Board | TV mode pills on an event page. */
  controls?: ReactNode;
  /** Bottom right: a Stats button that slides this panel out on the right, like Twitch chat; the board makes room. */
  stats?: ReactNode;
  /** The dev simulator's "Stats open" Conditional. */
  statsStartOpen?: boolean;
  /** A computer (owner 2026-12-14): the stats panel is drawn in this box on the page (full height, beside the header too) and the page
   *  collapses to make room, so whoever owns the page holds the open / closed state (`statsOpen`, `onStatsOpen`). */
  statsSlot?: HTMLElement | null; statsOpen?: boolean; onStatsOpen?: (open: boolean) => void }) {
  const [statsOpenOwn, setStatsOpenOwn] = useState(statsStartOpen ?? false);
  const statsOpen = statsOpenProp ?? statsOpenOwn;
  const setStatsOpen = (value: boolean) => { setStatsOpenOwn(value); onStatsOpen?.(value); };
  const [pick, setPick] = useState<Pick>("shuffle");
  // The switch only shows when there are two boards to choose between (and the organizer left both on).
  const canSwitch = show === "both" && Boolean(data.individual?.length) && Boolean(data.match);
  const boards = tvBoards(data, canSwitch && pick !== "shuffle" ? pick : show);
  const [index, setIndex] = useState(0);
  /** Bumps after every full pass so a single board starts over at the top (the key below remounts it). */
  const [pass, setPass] = useState(0);
  const board = boards[index % Math.max(boards.length, 1)];
  const count = Math.max(boards.length, 1);
  /** How many turns each board has had, so a long one carries on where it stopped. */
  const [turns, setTurns] = useState({ individual: 0, standings: 0, match: 0 });
  const next = useCallback(() => { setPass((p) => p + 1); setIndex((i) => (i + 1) % count); if (board) setTurns((t) => ({ ...t, [board]: t[board] + 1 })); }, [count, board]);
  const [seenBreaks, setSeenBreaks] = useState(breaks);
  if (seenBreaks !== breaks) { setSeenBreaks(breaks); next(); }
  const cycle = useCallback(() => { if (!onTurn?.()) next(); }, [onTurn, next]);
  const choose = (value: Pick) => { setPick(value); setIndex(0); setPass((p) => p + 1); };
  const modeSwitchNode = canSwitch ? <div className={styles.modeSwitch} role="radiogroup" aria-label="What TV mode shows">
          <button type="button" role="radio" aria-checked={pick === "shuffle"} aria-label="Shuffle: alternate individual and team" onClick={() => choose("shuffle")}><Shuffle size={14} aria-hidden /></button>
          <button type="button" role="radio" aria-checked={pick === "individual"} onClick={() => choose("individual")}>Indi</button>
          <button type="button" role="radio" aria-checked={pick === "match"} onClick={() => choose("match")}>Team</button>
        </div> : null;
  // Pairs / 3-Ball / 4-Ball: no team header and no team glow from the screen's sides, just the matches.
  const teamHeader = data.match?.teamHeader !== false;
  const teams = teamHeader ? data.match?.teams : undefined;
  return <div className={styles.screen} data-surface={surface} data-board={board} data-header={teamHeader ? undefined : "none"} data-interactive={player || homeHref ? "" : undefined} data-framed={framed ? "" : undefined} data-band={hideTitle ? "" : undefined} data-stats={stats && statsOpen && !statsSlot ? "open" : undefined}
    style={teams ? { "--team-left": teams[0].color, "--team-right": teams[1].color } as CSSProperties : undefined}>
    {/* Fills the screen, or a smaller box while the course is flown over behind it (LiveShotsLayer, data-behind). */}
    <div className={styles.panel}>
    {!hideTitle && <header className={styles.header}>
      {/* Owner 2026-11-22: brand with the time under it (left), name with the location / course under it (middle),
          the stage with the round under it (right): Upcoming / Live (red) / Up next / Final. */}
      <div className={styles.brand}>{!hideTitle && <p>{homeHref ? <Link href={homeHref} prefetch={false} className={styles.homeLink}>Balata Live</Link> : "Balata Live"}</p>}
        {!hideTitle && modeSwitchNode}
        {!hideTitle && <Clock />}</div>
      <div className={styles.title}>{!hideTitle && <><h1>{data.eventName}</h1>{data.place && <p>{data.place}</p>}</>}</div>
      {!hideTitle && <div className={styles.status}><p className={styles.live} data-phase={data.phase}>{TV_PHASE_WORD[data.phase]}</p>{data.roundLabel && <p className={styles.round}>{data.roundLabel}</p>}</div>}
    </header>}
    {!board ? <p className={styles.empty}>Scores will show here once the round starts.</p>
      : board === "individual" ? <Scroller key={`individual-${index}-${pass}`} onCycle={cycle} turn={turnSeconds ? { seconds: turnSeconds, number: turns.individual } : undefined} rowsPerPage={9} heading={<IndividualHeading today={data.phase === "between" || data.phase === "final" ? "LRD" : "TDY"} total={data.stableford ? "PTS" : "TOT"} />}>
        {data.individual!.map((row, i) => <div key={i} className={`${styles.row} ${row.groupStart ? styles.groupStart : ""}`}>
          <span className={styles.pos}>{row.position}</span>
          <span className={styles.player}><Name name={row.name} player={player} /></span>
          <span className={`${styles.num} ${styles.total} ${data.stableford ? "" : tone(row.total)}`}>{tvScoreText(data, row.total)}</span>
          <span className={`${styles.num} ${styles.today} ${data.stableford ? "" : tone(row.today)}`}>{tvScoreText(data, row.today)}</span>
          <span className={styles.num}>{row.thru}</span>
        </div>)}
      </Scroller>
      : board === "standings" ? <Scroller key={`standings-${index}-${pass}`} onCycle={cycle} turn={turnSeconds ? { seconds: turnSeconds, number: turns.standings } : undefined} rowsPerPage={9}
        heading={<div className={`${styles.row} ${styles.headRow}`}><span className={styles.pos}>Pos</span><span className={styles.player}>Team</span><span className={styles.num}>{data.standings!.by === "points" ? "PTS" : "TOT"}</span>
          <span className={`${styles.num} ${styles.today}`}>{data.standings!.by === "points" ? "W-L-H" : "TDY"}</span><span className={styles.num}>{data.standings!.by === "points" ? "" : "Thru"}</span></div>}>
        {data.standings!.rows.map((row) => <div key={row.name} className={styles.row}>
          <span className={styles.pos}>{row.position}</span>
          <span className={styles.player}>{row.name}</span>
          <span className={`${styles.num} ${styles.total} ${tone(row.total ?? null)}`}>{row.points ?? toParText(row.total ?? null)}</span>
          <span className={`${styles.num} ${styles.today} ${tone(row.today ?? null)}`}>{row.record ?? toParText(row.today ?? null)}</span>
          <span className={styles.num}>{row.thru ?? ""}</span>
        </div>)}
      </Scroller>
      : <>
        {teamHeader && <div className={styles.teams}>
          {/* Tigers · 12½ to win · Rebels: the target sits between the two teams. */}
          {data.match!.teams.map((team, i) => <Fragment key={team.name}>
            {i === 1 && <span className={styles.toWin}>{data.phase === "final" ? <b>Final</b> : data.match!.strokes ? <b>{data.match!.strokes}</b> : data.match!.toWin != null ? <><b>{pointsText(data.match!.toWin)}</b>to win</> : "vs"}</span>}
            <div className={`${styles.team} ${i === 1 ? styles.teamRight : ""}`} style={{ "--team": team.color } as CSSProperties}>
              <span className={styles.teamName}>{team.name}</span><span className={styles.teamPoints}>{tvTeamText(team)}</span>
            </div>
          </Fragment>)}
        </div>}
        <Scroller key={`match-${index}-${pass}`} onCycle={cycle} turn={turnSeconds ? { seconds: turnSeconds, number: turns.match } : undefined} heading={null}>
          {/* Like the app's Matches list: names on their sides, the score on the leader's half, Match # over Thru / F / tee
              time in the middle; the leading side glows from its corner. */}
          {data.match!.matches.map((m, i) => {
            const color = (side: "left" | "right") => (side === "left" ? m.leftColor : m.rightColor) ?? data.match!.teams[side === "left" ? 0 : 1].color;
            return <div key={i} className={styles.matchRow} data-leader={m.leader ?? undefined}
              style={m.leader ? { "--team": color(m.leader) } as CSSProperties : undefined}>
              <span className={`${styles.side} ${m.leader === "left" ? styles.up : ""}`}><SideName name={m.left} players={m.leftPlayers} player={player} /><span className={styles.sideScore}>{tvSideScore(m, "left")}</span></span>
              <span className={styles.middle}><span className={styles.matchNumber}>Match {m.number}</span><span className={styles.matchState}>{m.middle}</span></span>
              <span className={`${styles.side} ${styles.right} ${m.leader === "right" ? styles.up : ""}`}><SideName name={m.right} players={m.rightPlayers} player={player} /><span className={styles.sideScore}>{tvSideScore(m, "right")}</span></span>
            </div>;
          })}
        </Scroller>
      </>}
    {/* With both boards, small dots show which one is up. */}
    <footer className={styles.footer}>
      <span className={styles.footerStart}>{controls}</span>
      {boards.length > 1 ? <span className={styles.dots} aria-hidden>{boards.map((b, i) => <i key={b} data-on={i === index % boards.length ? "" : undefined} />)}</span> : <span />}
      <span className={styles.footerEnd}>{hideTitle && modeSwitchNode}{stats && <button type="button" className={styles.statsButton} aria-expanded={statsOpen} aria-controls="tv-stats" onClick={() => setStatsOpen(!statsOpen)}>{statsOpen ? "Close stats" : "Stats"}</button>}</span>
    </footer>
    </div>
    {overlay}
    {stats && (() => {
      const panel = <aside id="tv-stats" className={styles.statsPanel} data-open={statsOpen ? "" : undefined} data-slot={statsSlot ? "" : undefined} aria-label="Stats insights" aria-hidden={!statsOpen} inert={!statsOpen}>
        {stats}
      </aside>;
      return statsSlot ? createPortal(panel, statsSlot) : panel;
    })()}
  </div>;
}

/** A match side: the name (a player, or a team), with the team's players under it for Pairs / 3-Ball / 4-Ball. */
function SideName({ name, players, player }: { name: string; players?: string; player?: Player }) {
  return <span className={styles.sideWho}><b className={styles.sideName}><Name name={name} player={player} /></b>{players && <span className={styles.sidePlayers}>{players}</span>}</span>;
}

type Player = { has: (name: string) => boolean; open: (name: string) => void };
/** A golfer's name: a button that opens their trip profile when there is one (computers only), else plain text. */
function Name({ name, player }: { name: string; player?: Player }) {
  return player?.has(name) ? <button type="button" className={styles.nameButton} onClick={() => player.open(name)} aria-haspopup="dialog" aria-label={`${name} public trip profile`}>{name}</button> : <>{name}</>;
}

const tone = (value: number | null) => value != null && value < 0 ? styles.under : "";

/** `today`: the round column's name, "Today" before / during a round, "Last rd" once it's finished. */
function IndividualHeading({ today, total }: { today: string; total: string }) {
  return <div className={`${styles.row} ${styles.headRow}`}><span className={styles.pos}>Pos</span><span className={styles.player}>Player</span>
    <span className={styles.num}>{total}</span><span className={`${styles.num} ${styles.today}`}>{today}</span><span className={styles.num}>Thru</span></div>;
}

/**
 * A board's rows (owner 2026-12-14): it starts at the top, waits HOLD_SECONDS, slowly scrolls down until the last row is
 * at the bottom, waits HOLD_SECONDS, then `onCycle` runs (the other board, or the same one starting over at the top).
 * A board that fits on screen just waits. Reduced motion: no scrolling, it pages through instead.
 */
function Scroller({ heading, children, onCycle, rowsPerPage, turn }: { /** One short turn (TURN_HOLD). */ turn?: { seconds: number; number: number }; heading: ReactNode; children: ReactNode; onCycle: () => void;
  /** Sizes the rows so exactly this many fit on one screen (the individual board: 9). */
  rowsPerPage?: number }) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState({ overflow: false, count: 0, pageHeight: 0, listHeight: 1 });
  const [reduced, setReduced] = useState(false);
  const [page, setPage] = useState(0);
  /** The row height (px) that makes `rowsPerPage` rows fill the window; 0 = leave the rows at their normal size. */
  const [rowPx, setRowPx] = useState(0);
  /** How far down the list has scrolled (px); 0 = the top. */
  const [offset, setOffset] = useState<number | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      if (!viewport.current || !list.current) return;
      const avail = viewport.current.clientHeight, listHeight = list.current.scrollHeight;
      if (rowsPerPage) setRowPx(Math.floor(avail / rowsPerPage));
      const rowHeight = list.current.firstElementChild?.getBoundingClientRect().height ?? 0;
      const overflow = listHeight > avail + 2;
      // The window shows a whole number of rows, so the top and bottom of the board never cut a name in half.
      const pageHeight = overflow && rowHeight > 0 ? Math.max(rowHeight, Math.floor(avail / rowHeight) * rowHeight) : avail;
      setRows({ overflow, count: list.current.children.length, pageHeight, listHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [children, rowsPerPage, rowPx]);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const { pageHeight, listHeight, overflow, count } = rows;
  const distance = Math.max(0, listHeight - pageHeight);
  const turnSeconds = turn?.seconds ?? 0, steps = Math.max(1, Math.ceil(distance / Math.max(pageHeight, 1)));
  const from = turn ? Math.min(distance, ((turn.number % steps) * pageHeight)) : 0, to = turn ? Math.min(distance, from + pageHeight) : distance;
  const scrollSeconds = turnSeconds ? turnSeconds * (1 - TURN_HOLD * 2) : overflow ? Math.max(4, (distance / Math.max(pageHeight, 1)) * SECONDS_PER_SCREEN) : 0;
  // Reduced motion: a page of rows at a time instead of scrolling.
  useEffect(() => {
    if (!reduced || !overflow || turnSeconds) return;
    const timer = window.setInterval(() => setPage((p) => p + 1), 8000);
    return () => window.clearInterval(timer);
  }, [reduced, overflow, turnSeconds]);
  // The schedule (numbers only in the deps, so a score refresh doesn't restart the wait).
  useEffect(() => {
    if (pageHeight === 0) return;
    const timers: number[] = [];
    if (turnSeconds) {
      timers.push(window.setTimeout(() => setOffset(to), turnSeconds * TURN_HOLD * 1000));
      timers.push(window.setTimeout(onCycle, turnSeconds * 1000));
    } else if (reduced || !overflow) timers.push(window.setTimeout(onCycle, (reduced && overflow ? Math.max(20, count * 2.4) : HOLD_SECONDS * 2) * 1000));
    else {
      timers.push(window.setTimeout(() => setOffset(to), HOLD_SECONDS * 1000));
      timers.push(window.setTimeout(onCycle, (HOLD_SECONDS * 2 + scrollSeconds) * 1000));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [onCycle, reduced, overflow, count, pageHeight, to, scrollSeconds, turnSeconds]);
  const pages = Math.max(1, Math.ceil(listHeight / Math.max(pageHeight, 1)));
  const moving = overflow && (!reduced || turnSeconds > 0);
  return <section className={styles.board}>
    {heading}
    <div ref={viewport} className={styles.viewport} style={rowPx ? { "--tv-row": `${rowPx}px` } as CSSProperties : undefined}>
      <div style={{ height: pageHeight || undefined, overflow: "hidden" }}>
      <div style={moving ? { transform: `translateY(-${offset ?? from}px)`, transition: offset !== null && !reduced ? `transform ${scrollSeconds}s linear` : "none" } as CSSProperties
        : reduced && overflow ? { transform: `translateY(-${(page % pages) * pageHeight}px)` } : undefined}>
        <div ref={list}>{children}</div>
      </div>
      </div>
    </div>
  </section>;
}

/** The time, under "The Maroon Live", like a broadcast. */
function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    tick();
    const timer = window.setInterval(tick, 15000);
    return () => window.clearInterval(timer);
  }, []);
  return <p className={styles.time}>{now}</p>;
}
