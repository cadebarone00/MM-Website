"use client";

import { useState } from "react";
import { APP_ICON_LIBRARY, type AppIconId } from "@/lib/branding/appIconLibrary";
import general from "@/mobile/assets/icon-green.png";
import christmas from "@/mobile/assets/icon-christmas-green.png";
import christmasSnowbank from "@/mobile/assets/landing-christmas-snowbank.png";
import christmasWordmark from "@/mobile/assets/landing-christmas-wordmark.png";
import generalLogo from "@/mobile/assets/brand/balata-3d.png";
import styles from "./library.module.css";

const images: Record<AppIconId, string> = { "general-1": general.src, "christmas-1": christmas.src };

export default function AppLibraryPage() {
  const [selected, setSelected] = useState<AppIconId>("general-1");
  const current = APP_ICON_LIBRARY.find((icon) => icon.id === selected)!;
  return <main className={styles.page}>
    <h1>App Skins</h1>
    {(["General", "Christmas"] as const).map((category) => <section key={category} className={styles.group}>
      <h2>{category}</h2>
      <div className={styles.grid}>{APP_ICON_LIBRARY.filter((icon) => icon.category === category).map((icon) =>
        <button key={icon.id} type="button" aria-pressed={selected === icon.id} className={styles.card} onClick={() => setSelected(icon.id)}>
          <img src={images[icon.id]} alt="" /><span>{icon.label}</span>
        </button>)}</div>
    </section>)}
    <section className={styles.preview} aria-label={`${current.label} sizes`}>
      <h2>{current.label}</h2>
      <div className={styles.sizes}><div><img className={styles.iphone} src={images[selected]} alt="" /><span>iPhone</span></div><div><img className={styles.android} src={images[selected]} alt="" /><span>Android</span></div></div>
    </section>
    <section className={styles.preview}>
      <h2>{current.label} landing page</h2>
      {selected === "christmas-1" ? <div className={styles.snowScene}><div aria-hidden="true" className={styles.snowfall}>{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ left: `${5 + i * 10}%`, animationDelay: `${-i * 1.7}s` }} />)}</div><img aria-hidden="true" className={styles.snowbank} src={christmasSnowbank.src} alt="" /><img className={styles.wordmark} src={christmasWordmark.src} alt="Balata with a Santa hat" /></div> : <div className={styles.generalLanding}><img src={generalLogo.src} alt="Balata" /></div>}
    </section>
  </main>;
}
