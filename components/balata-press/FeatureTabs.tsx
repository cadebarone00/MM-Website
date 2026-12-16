"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./FeatureTabs.module.css";

type Category = { id: string; label: string; items: readonly string[] };

/**
 * "What you can do with Balata" (owner 2026-12-16): panels you can swipe, plus a four-part selector (Golf Trips, Play Golf, Tourneys,
 * Leagues) frozen to the bottom of the screen, like the Balata Press 1 vs 1 / 2 vs 2 switch. Every panel is in the page's HTML (search engines
 * read all of them). The box shrinks or grows to the list showing, so "Our Story" moves up under a shorter list (owner's choice).
 */
export function FeatureTabs({ categories }: { categories: readonly Category[] }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const [height, setHeight] = useState<number | null>(null);

  // The box is as tall as the list showing (kept up to date if the text wraps differently, e.g. the phone turns).
  useEffect(() => {
    const panel = panels.current[active];
    if (!panel) return;
    const measure = () => setHeight(panel.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [active]);

  const go = (i: number) => {
    setActive(i);
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    // The selector stays on screen while you read the story; if the lists are out of view, bring them back so the tap shows something.
    const box = el.getBoundingClientRect();
    if (box.bottom < 80 || box.top > window.innerHeight - 80) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active && i >= 0 && i < categories.length) setActive(i);
  };

  return <div className={styles.wrap}>
    <div className={styles.track} ref={track} onScroll={onScroll} style={height === null ? undefined : { height }}>
      {categories.map((c, i) => (
        <section key={c.id} ref={(el) => { panels.current[i] = el; }} id={`panel-${c.id}`} role="tabpanel" aria-labelledby={`tab-${c.id}`} className={styles.panel} aria-hidden={i !== active}>
          <h3>{c.label}</h3>
          <ul>{c.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
    </div>
    <p className={styles.hint} aria-hidden="true">{categories.map((c, i) => <i key={c.id} data-on={i === active} />)}</p>
    <div className={styles.bar}>
      <div className={styles.tabs} role="tablist" aria-label="Features by category" style={{ ["--count" as string]: categories.length, ["--i" as string]: active }}>
        <span className={styles.thumb} aria-hidden="true" />
        {categories.map((c, i) => (
          <button key={c.id} id={`tab-${c.id}`} type="button" role="tab" aria-selected={i === active} aria-controls={`panel-${c.id}`} onClick={() => go(i)}>{c.label}</button>
        ))}
      </div>
    </div>
  </div>;
}
