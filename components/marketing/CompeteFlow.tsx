"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { COMPETE_BUILT_IN, COMPETE_FLOW, COMPETE_SIDE_GAMES, nextFlowPath, type FlowPath } from "@/lib/website/competeFlow";
import { gameRuleHref } from "@/lib/website/gameRules";
import styles from "./CompeteFlow.module.css";

const CYCLE_MS = 4500;

/** A name, linked to its rules page when it has one. */
function Item({ name }: { name: string }) {
  const href = gameRuleHref(name);
  return href ? <Link className={styles.ruleLink} href={href}>{name}</Link> : <>{name}</>;
}

/**
 * Competitions & Games on the home page (owner 2026-12-13): cream title strip, built-in tools, an interactive
 * flow chart (tap Individual / Pairs / Two Teams and that path lights up) and the side games list.
 * Untouched, it cycles the paths while on screen; it holds still with reduce motion.
 */
export function CompeteSection() {
  const [active, setActive] = useState<FlowPath["id"]>("individual");
  const [touched, setTouched] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (touched || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((a) => nextFlowPath(a)), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [touched, visible]);

  const choose = (id: FlowPath["id"]) => { setTouched(true); setActive(id); };
  const current = COMPETE_FLOW.find((p) => p.id === active)!;

  return <>
    <div id="compete" className={styles.titleStrip}>
      <h2 id="compete-title">Competitions &amp; Games</h2>
      <Link className={styles.libraryLink} href="/website/games">Golf rules library <span aria-hidden="true">→</span></Link>
    </div>
    <section ref={ref} className={styles.section} aria-labelledby="compete-title">
      <div className={styles.inner}>
        <div className={styles.builtIn}>
          <p className={styles.label}>BUILT IN</p>
          <ul>{COMPETE_BUILT_IN.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>

        <div className={styles.layout}>
          <div className={styles.chart}>
            <p className={styles.label}>WHO&apos;S PLAYING</p>
            <div className={styles.starts} role="tablist" aria-label="Who's playing">
              {COMPETE_FLOW.map((p) => <button key={p.id} type="button" role="tab" id={`flow-tab-${p.id}`} aria-selected={p.id === active} aria-controls={`flow-${p.id}`}
                className={`${styles.start} ${p.id === active ? styles.on : ""}`} onClick={() => choose(p.id)}>{p.label}</button>)}
            </div>
            <p className={styles.blurb} aria-live="polite">{current.blurb}</p>
            <div className={styles.paths}>
              {COMPETE_FLOW.map((p) => <div key={p.id} id={`flow-${p.id}`} role="tabpanel" aria-labelledby={`flow-tab-${p.id}`}
                className={`${styles.path} ${p.id === active ? styles.on : styles.off}`}>
                {p.steps.map((step) => <div key={step.label} className={styles.step}>
                  <span className={styles.arrow} aria-hidden="true" />
                  <p className={styles.stepLabel}>{step.label}</p>
                  <ul>{step.items.map((i) => <li key={i}><Item name={i} /></li>)}</ul>
                </div>)}
              </div>)}
            </div>
          </div>

          <aside className={styles.side} aria-labelledby="side-games-title">
            <h3 id="side-games-title">Side games <small>{COMPETE_SIDE_GAMES.length}</small></h3>
            <ul>{COMPETE_SIDE_GAMES.map((g) => <li key={g}><Item name={g} /></li>)}</ul>
          </aside>
        </div>

      </div>
    </section>
  </>;
}
