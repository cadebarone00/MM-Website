"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { pointsText, type TvBoardData } from "@/lib/platform/liveTv";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import type { WatchView } from "@/lib/platform/watchView";
import styles from "./LiveHeader.module.css";

const POLL_MS = 15_000;
/** Biggest and smallest a team name gets (px). */
const MAX_NAME = 110, MIN_NAME = 14;
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/**
 * The top of an event's page on a computer (owner 2026-12-14), the same in Board and TV mode: the event name, the
 * Board | TV mode switch under it, then the points to win and to retain. With two teams, each top corner glows in the
 * team's color with its name and score. A line ends the header; "All events" sits on it at the left, the Balata Live pill
 * at the right. Reads its own copy of the event's data (the same public watch data the board uses).
 */
export function LiveHeader({ code, sample }: { code: string; sample?: WatchView | "missing" }) {
  const [view, setView] = useState<WatchView | null>(sample && sample !== "missing" ? sample : null);
  useEffect(() => {
    if (sample) return;
    let current = true;
    const load = async () => {
      const reply = await fetch(`/api/watch/${encodeURIComponent(code)}`, { cache: "no-store" })
        .then((r) => r.json() as Promise<{ ok: boolean } & Partial<WatchView>>).catch(() => null);
      if (current && reply?.ok && reply.kind) setView(reply as WatchView);
    };
    const first = window.setTimeout(load, 0);
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, POLL_MS);
    return () => { current = false; window.clearTimeout(first); window.clearInterval(timer); };
  }, [code, sample]);
  /** Both team names share one font size (below). */
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const data = useMemo<TvBoardData | null>(() => { try { return view ? tvFromWatch(view, localToday()) : null; } catch { return null; } }, [view]);
  const match = data?.match && data.match.teamHeader !== false ? data.match : data?.headerTeams ?? null;
  // One font size for both team names: the largest where each still fits its box (10% of the screen) in at most two lines (and under 120px tall, so it stays clear of the pills below).
  const teamKey = match ? match.teams.map((team) => team.name).join("|") : "";
  useLayoutEffect(() => {
    const els = names.current.filter((el): el is HTMLSpanElement => el !== null);
    if (!els.length) return;
    const fit = () => {
      for (let size = MAX_NAME; size >= MIN_NAME; size -= 2) {
        els.forEach((el) => { el.style.fontSize = `${size}px`; });
        if (els.every((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= 120)) return;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [teamKey]);
  return <header className={styles.header} style={match ? { "--left": match.teams[0].color, "--right": match.teams[1].color } as CSSProperties : undefined} data-teams={match ? "" : undefined}>
    {match && match.teams.map((team, i) => <div key={team.name} className={`${styles.team} ${i === 1 ? styles.right : ""}`} style={{ "--team": team.color } as CSSProperties}>
      <span ref={(el) => { names.current[i] = el; }} className={styles.teamName}>{team.name}</span><b className={styles.teamPoints}>{pointsText(team.points)}</b>
    </div>)}
    <div className={styles.center}>
      <h1>{data?.eventName ?? " "}</h1>
      {data?.place && <p className={styles.place}>{data.place}</p>}
      <div className={styles.presentedRow}><p className={styles.presented}>Presented by</p><span className={styles.logo} role="img" aria-label="Balata" /></div>
    </div>
    <div className={styles.line}>
      <Link href="/balata-live" prefetch={false} className={styles.back}><ChevronLeft size={16} aria-hidden="true" /> All events</Link>
      <span className={styles.livePill}>Balata Live</span>
    </div>
  </header>;
}

