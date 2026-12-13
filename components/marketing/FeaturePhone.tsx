import { TripHomePreview } from "./TripHomePreview";
import { IPhoneFrame } from "./IPhoneFrame";
import styles from "./FeaturePhone.module.css";

type Feature = "Play" | "Trips" | "Tourneys" | "Leagues";

/** Static illustrations inspired by the app, not interactive app screens. */
export function FeaturePhone({ feature }: { feature: Feature }) {
  return <figure className={styles.figure}>
    <IPhoneFrame className={styles.frame}>{feature === "Trips" ? <TripHomePreview /> : <div className={styles.screen} role="img" aria-label={`${feature} app screen illustration`}>
      <div className={styles.status}><span>9:41</span><span className={styles.island} /><span>● ▰</span></div>
      <div className={styles.header}><span>☰</span><strong>Balata</strong><span>◯</span></div>
      {feature === "Play" ? <div className={styles.body}>
        <div className={styles.playBoard}><span>YOUR GAME STARTS HERE</span><strong>Play</strong><p>Ready for your next round?</p><b>Start a round &nbsp; →</b><small>Join a round</small></div>
        <h4>On The Range</h4><div className={styles.range}>◌<span>Practice your game</span></div><h4>Activity</h4><div className={styles.card}><strong>Your golf community</strong><p>See what your friends are up to.</p></div>
      </div> : <div className={styles.body}>
        <h3>{feature}</h3><div className={styles.actions}><div>＋<span>Create</span></div><div>↗<span>Join</span></div></div>
        <p className={styles.label}>MY {feature.toUpperCase()}</p><div className={styles.card}><span className={styles.label}>UPCOMING</span><strong>{feature === "Tourneys" ? "The Invitational" : "Thursday Golf League"}</strong><p>{feature === "Tourneys" ? "Tournament · 16 players" : "Weekly league · 12 players"}</p><div className={styles.rule} /><span>View details &nbsp; →</span></div>
        <p className={styles.label}>PAST {feature.toUpperCase()}</p><div className={styles.card}><strong>{feature === "Tourneys" ? "Spring Classic" : "Summer League"}</strong><p>View results and standings</p></div>
      </div>}
      <div className={styles.tabbar}><span>Play</span><span>Trips</span><span>Profile</span><span>Tourneys</span><span>Leagues</span></div>
    </div>}</IPhoneFrame>
  </figure>;
}
