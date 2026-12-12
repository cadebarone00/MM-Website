import styles from "./TripHomePreview.module.css";

/** A static marketing illustration based on the Expo trip home, using the proposed Balata palette. */
export function TripHomePreview() {
  return <div className={styles.screen} role="img" aria-label="Illustration of the trip home screen in Balata's green and gold colors, showing a countdown, upcoming tee time, Balata Live and team draft.">
    <div className={styles.status}><span>9:41</span><span className={styles.island} /><span>● ◔ ▰</span></div>
    <div className={styles.titlebar}><span>☰</span><strong>The Invitational</strong><span>☷ &nbsp; ◇</span></div>
    <div className={styles.tabs}><b>Home</b><span>Golf</span><span>Venue</span><span>Itinerary</span></div>
    <div className={styles.content}>
      <h3>Your trip to<br />Rancho Mirage, CA</h3><p className={styles.date}>Jan 5 – Jan 10, 2027</p>
      <div className={styles.card}>
        <div className={styles.countdown}>{[["DAYS", "35"], ["HRS", "07"], ["MIN", "50"], ["SEC", "34"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className={styles.plan}><div><span>⚑ &nbsp; TEE TIME</span><span>NEXT</span></div><strong>Wed, Jan 6 · 7:00 AM</strong><small>Round 2</small><b>‹ <em>Course TBD</em> ›</b></div>
      </div>
      <div className={styles.dots}>━━━━ &nbsp; ● &nbsp; ● &nbsp; ●</div>
      <div className={`${styles.card} ${styles.live}`}><div><strong>Balata Live</strong><span>View</span></div><p>Invite your peers to follow along.</p><div className={styles.link}><span>balata.live / trip</span><b>Copy link</b></div></div>
      <h4>Team Draft</h4><div className={`${styles.card} ${styles.draft}`}><strong>Set up team selection</strong><span>Set up teams</span></div>
      <h4>Match Selection</h4>
    </div>
  </div>;
}
