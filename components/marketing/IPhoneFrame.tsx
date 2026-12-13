import type { ReactNode } from "react";
import styles from "./IPhoneFrame.module.css";

/**
 * Apple's official iPhone 18 Pro (Black) Product Bezel around a screen (owner 2026-12-12: the same phone everywhere on
 * the website). The child is the screen: it fills the bezel's see-through area (1206 × 2622, the real screen size).
 */
export function IPhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`${styles.phone} ${className ?? ""}`}>
    <div className={styles.screen}>{children}</div>
    <img className={styles.frame} src="/marketing/devices/iphone-18-pro-black.webp" alt="" draggable={false} />
  </div>;
}
