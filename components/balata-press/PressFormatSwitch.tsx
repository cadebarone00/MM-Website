"use client";

import { useState, type ReactNode } from "react";
import styles from "./PressFormatSwitch.module.css";

type Format = "1v1" | "2v2";

/**
 * The 1 vs 1 / 2 vs 2 switch frozen to the bottom of the screen (owner 2026-12-16). Both versions of the rules and the example are in the
 * page's HTML (so search engines read both); the switch only shows one at a time, so readers get the version for their game as they scroll.
 */
export function PressFormatSwitch({ one, two, labels }: { one: ReactNode; two: ReactNode; labels: Record<Format, string> }) {
  const [format, setFormat] = useState<Format>("1v1");
  return <>
    <div hidden={format !== "1v1"}>{one}</div>
    <div hidden={format !== "2v2"}>{two}</div>
    <div className={styles.formatBar}>
      <div className={styles.formatTrack} data-format={format} role="group" aria-label="Show the rules for">
        <span className={styles.formatThumb} aria-hidden="true" />
        {(["1v1", "2v2"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)}>{labels[f]}</button>
        ))}
      </div>
    </div>
  </>;
}
