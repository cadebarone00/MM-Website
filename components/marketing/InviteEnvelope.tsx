"use client";

import { useEffect, useState } from "react";
import { NotifyMe } from "./NotifyMe";
import styles from "./InviteEnvelope.module.css";

/**
 * The master invite (owner 2026-12-14): the only thing in this section is an envelope. When it scrolls into view the
 * flap opens and a "You're invited" card slides out, inviting website visitors to join Balata (the email box saves
 * them to the launch list). Opens once.
 */
export function InviteEnvelope() {
  const [section, setSection] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setOpen(true); observer.disconnect(); }
    }, { threshold: 0.4 });
    observer.observe(section);
    return () => observer.disconnect();
  }, [section]);

  return <section id="our-story" ref={setSection} className={styles.section} aria-label="You're invited to Balata">
    <div className={`${styles.stage} ${open ? styles.open : ""}`}>
      <div className={styles.back} />
      <div className={styles.flap}><span className={styles.seal} aria-hidden="true">B</span></div>
      <div className={styles.card}>
        <p className={styles.line}>You have been invited to join</p>
        <span className={styles.logo} role="img" aria-label="Balata" />
        <p className={styles.welcome}>We hope you will be a part of our golf community. See you on the course.</p>
        <div className={styles.rsvp}><NotifyMe /></div>
      </div>
      <div className={styles.pocket} />
    </div>
  </section>;
}
