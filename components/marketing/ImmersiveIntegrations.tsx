"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import styles from "./ImmersiveIntegrations.module.css";

/**
 * Immersive Integrations (owner 2026-12-12): a MacBook, an iPhone and an Apple Watch (Apple's official Product Bezels,
 * public/marketing/devices) with a pretend user clicking and tapping through a workflow. Buttons pick the workflow:
 * Auto (Play then Trips, on repeat), Play, Trips. Tourneys and Leagues come later. Each workflow is a list of steps;
 * every step changes only what it names and the rest carries over. Made-up names and scores; purely visual.
 * Loops only while on screen; with "reduce motion" on it shows each workflow's last step, still.
 */

type MacView = "home" | "trip" | "live" | "stats";
type PhoneView = "playHome" | "setup" | "scorecard" | "gps" | "summary" | "tripsTab" | "create" | "tripHome" | "golf";
type WatchView = "clock" | "gps" | "score" | "birdie";
type Beam = "cp" | "pc" | "pw" | "wp";

interface State {
  caption: string;
  mac: { view: MacView; newTrip?: boolean; sat?: boolean; sun?: string; sunNew?: boolean; moved?: boolean; newRound?: boolean };
  phone: { view: PhoneView; friend?: boolean; hole?: number; picked?: number | null; sat?: boolean; sun?: string; editing?: boolean; banner?: string | null };
  watch: { view: WatchView; hole?: number; yds?: number };
  // These last for one step only.
  tapOn?: string; cursorOn?: string; pressed?: boolean; beam?: Beam; buzz?: boolean; watchTap?: boolean;
}
type Patch = Partial<Omit<State, "mac" | "phone" | "watch">> & { mac?: Partial<State["mac"]>; phone?: Partial<State["phone"]>; watch?: Partial<State["watch"]>; ms: number };

const PLAY: Patch[] = [
  { ms: 1500, caption: "Open Play and start a round.", phone: { view: "playHome" }, mac: { view: "stats", newRound: false }, watch: { view: "clock" } },
  { ms: 800, tapOn: "start" },
  { ms: 1400, caption: "Pick the course and the game…", phone: { view: "setup", friend: false } },
  { ms: 700, caption: "…and add a friend.", tapOn: "addFriend" },
  { ms: 1100, phone: { friend: true } },
  { ms: 800, tapOn: "teeOff" },
  { ms: 1400, caption: "Your scorecard opens on hole 1.", phone: { view: "scorecard", hole: 1, picked: null } },
  { ms: 700, tapOn: "gps" },
  { ms: 900, caption: "GPS on your phone, and on your Apple Watch.", phone: { view: "gps", hole: 1 }, beam: "pw" },
  { ms: 1600, watch: { view: "gps", hole: 1, yds: 412 } },
  { ms: 1500, caption: "Enter your score right from your wrist…", watch: { view: "score", hole: 1 }, watchTap: true },
  { ms: 900, caption: "…and it lands on your phone.", beam: "wp" },
  { ms: 1700, caption: "Cam makes bogey. You win the skin.", phone: { view: "scorecard", hole: 1, picked: 4 } },
  { ms: 800, tapOn: "finish" },
  { ms: 1500, caption: "Finish the round and it's saved.", phone: { view: "summary" }, watch: { view: "clock" } },
  { ms: 900, caption: "Your stats update on the website.", beam: "pc" },
  { ms: 3000, mac: { newRound: true } },
];

const TRIPS: Patch[] = [
  { ms: 1400, caption: "Start a trip on your phone.", phone: { view: "tripsTab", banner: null, sat: false, sun: "9:00 AM", editing: false }, mac: { view: "home", newTrip: false, sat: false, sun: "9:00 AM", sunNew: false, moved: false }, watch: { view: "clock" } },
  { ms: 800, tapOn: "create" },
  { ms: 1600, caption: "Name it, pick the place and dates. Done in seconds.", phone: { view: "create" } },
  { ms: 800, tapOn: "createBtn" },
  { ms: 1200, caption: "Your trip is ready…", phone: { view: "tripHome" } },
  { ms: 900, caption: "…and it's already on the website.", beam: "pc" },
  { ms: 1100, mac: { newTrip: true }, cursorOn: "tripCard" },
  { ms: 1100, caption: "Open the trip dashboard on your computer…", mac: { view: "trip" } },
  { ms: 1000, caption: "…add Saturday's tee time…", cursorOn: "addTee", pressed: true },
  { ms: 900, caption: "…and it pops up on every phone.", mac: { sat: true }, beam: "cp" },
  { ms: 1800, phone: { sat: true, banner: "Tee time added: Sat 8:10 AM" } },
  { ms: 900, caption: "Change things from your phone too…", phone: { banner: null }, tapOn: "editSun" },
  { ms: 1200, phone: { editing: true, sun: "9:30 AM" } },
  { ms: 900, caption: "…and the website updates.", phone: { editing: false }, beam: "pc" },
  { ms: 1500, mac: { sun: "9:30 AM", sunNew: true } },
  { ms: 800, caption: "Slide over to Golf to see the competition.", tapOn: "golfTab" },
  { ms: 1900, phone: { view: "golf" } },
  { ms: 800, caption: "Open your scorecard on the course.", tapOn: "scorecard" },
  { ms: 1200, phone: { view: "scorecard", hole: 7, picked: null } },
  { ms: 700, tapOn: "gps" },
  { ms: 900, caption: "GPS on your phone, and on your Apple Watch.", phone: { view: "gps", hole: 7 }, beam: "pw" },
  { ms: 1600, watch: { view: "gps", hole: 7, yds: 152 } },
  { ms: 1000, caption: "Tap in a birdie…", phone: { view: "scorecard", hole: 7 }, tapOn: "pad3" },
  { ms: 1600, caption: "…your wrist buzzes…", phone: { picked: 3 }, watch: { view: "birdie", hole: 7 }, buzz: true },
  { ms: 900, caption: "…and Balata Live updates on the big screen.", beam: "pc" },
  { ms: 3200, mac: { view: "live", moved: true } },
];

const WORKFLOWS = { play: PLAY, trips: TRIPS } as const;
type Flow = keyof typeof WORKFLOWS;
type Mode = "auto" | Flow;
const MODES: [Mode, string][] = [["play", "Play"], ["trips", "Trips"]];
const AUTO_ORDER: Flow[] = ["play", "trips"];

const BLANK: State = { caption: "", mac: { view: "home" }, phone: { view: "playHome" }, watch: { view: "clock" } };

/** The state at `step`: every earlier step applied in order; one-step extras (taps, beams…) only from `step` itself. */
function stateAt(flow: Patch[], step: number): State {
  let s: State = BLANK;
  for (let i = 0; i <= step; i++) {
    const { ms: _ms, mac, phone, watch, ...rest } = flow[i];
    s = { caption: rest.caption ?? s.caption, mac: { ...s.mac, ...mac }, phone: { ...s.phone, ...phone }, watch: { ...s.watch, ...watch } };
    if (i === step) s = { ...s, ...rest, caption: s.caption };
  }
  return s;
}

export function ImmersiveIntegrations() {
  const [mode, setMode] = useState<Mode>("auto");
  const [flow, setFlow] = useState<Flow>("play");
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [still, setStill] = useState(false);
  const [section, setSection] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStill(true);
  }, []);
  useEffect(() => {
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(section);
    return () => observer.disconnect();
  }, [section]);

  const steps = WORKFLOWS[flow];
  const shownStep = still ? steps.length - 1 : Math.min(step, steps.length - 1);
  useEffect(() => {
    if (still || !visible) return;
    const timer = setTimeout(() => {
      if (step < steps.length - 1) { setStep(step + 1); return; }
      if (mode === "auto") setFlow((f) => AUTO_ORDER[(AUTO_ORDER.indexOf(f) + 1) % AUTO_ORDER.length]);
      setStep(0);
    }, steps[shownStep].ms);
    return () => clearTimeout(timer);
  }, [step, shownStep, steps, visible, still, mode]);

  const s = useMemo(() => stateAt(steps, shownStep), [steps, shownStep]);
  // Both functions scroll through on their own by default; tapping one holds it, tapping it again goes back to scrolling both.
  const pick = (m: Mode) => { const next: Mode = mode === m ? "auto" : m; setMode(next); setFlow(next === "auto" ? "play" : next); setStep(0); };
  const tap = (id: string) => s.tapOn === id ? <i className={styles.tap} /> : null;
  const cursor = (id: string) => s.cursorOn === id ? <>{s.pressed && <i className={styles.click} />}<svg className={styles.cursor} viewBox="0 0 20 24"><path d="M2 2 L2 19 L7 14.5 L10.5 22 L13.5 20.6 L10 13.2 L16.5 13.2 Z" fill="#fbf8f1" stroke="#123c2d" strokeWidth="1.4" strokeLinejoin="round" /></svg></> : null;

  return <section id="integrations" ref={setSection} className={styles.section} aria-labelledby="integrations-title">
    <div className={styles.top}>
      <h2 id="integrations-title" className={styles.title}>Immersive Integrations</h2>
      <div className={styles.modes} role="group" aria-label="Choose a workflow to watch">
        {MODES.map(([m, label]) => <button suppressHydrationWarning key={m} type="button" aria-pressed={mode === m} className={`${styles.mode} ${mode === m ? styles.modeOn : ""}`} onClick={() => pick(m)}>
          {label}
        </button>)}
      </div>
    </div>
    <div className={styles.ticker}><p key={`${flow}-${s.caption}`} className={styles.tickerLine}>{s.caption}</p></div>

    <div className={styles.stage} aria-hidden="true">
      <div className={styles.computer}>
        <div className={styles.macScreen}><div className={styles.desk}><MacScreen s={s} cursor={cursor} /></div></div>
        <img className={styles.frame} src="/marketing/devices/macbook-pro-14-space-black.webp" alt="" draggable={false} />
        <span className={styles.deviceLabel}>WEBSITE</span>
      </div>
      <div className={styles.phone}>
        <div className={styles.phoneScreen}><PhoneScreen s={s} tap={tap} /></div>
        <img className={styles.frame} src="/marketing/devices/iphone-18-pro-black.webp" alt="" draggable={false} />
        <span className={styles.deviceLabel}>iPHONE</span>
      </div>
      <div className={styles.watch}>
        <div className={`${styles.watchBody} ${s.buzz ? styles.buzz : ""}`}>
          <div className={styles.watchScreen}><WatchScreen s={s} /></div>
          <img className={styles.frame} src="/marketing/devices/apple-watch-s11-46-forest.webp" alt="" draggable={false} />
        </div>
        <span className={styles.deviceLabel}>APPLE WATCH</span>
      </div>
      {(["cp", "pc", "pw", "wp"] as Beam[]).map((b) => <span key={b} className={`${styles.beam} ${styles[`beam_${b}`]} ${s.beam === b ? (b === "pc" || b === "wp" ? styles.goBack : styles.go) : ""}`}><i /></span>)}
    </div>
  </section>;
}

/* ---------- Computer (website) ---------- */

function MacScreen({ s, cursor }: { s: State; cursor: (id: string) => ReactNode }) {
  const m = s.mac;
  if (m.view === "live") return <div className={styles.live}>
    <div className={styles.liveBar}><b>BALATA LIVE</b><span>The Invitational · Round 2</span><em>● LIVE</em></div>
    <div className={styles.liveTeams}><div><small>TEAM GOLD</small><strong>{m.moved ? "8" : "7½"}</strong></div><span>vs</span><div><small>TEAM GREEN</small><strong>4½</strong></div></div>
    <div className={styles.liveBoard}>
      {(m.moved
        ? [["1", "Ryan T.", "-3", "14", false], ["T2", "You", "-2", "7", true], ["T2", "Marcus L.", "-2", "13", false], ["4", "Jake M.", "-1", "12", false], ["5", "Will P.", "E", "15", false]]
        : [["1", "Ryan T.", "-3", "14", false], ["2", "Marcus L.", "-2", "13", false], ["3", "Jake M.", "-1", "12", false], ["4", "You", "-1", "6", false], ["5", "Will P.", "E", "15", false]]
      ).map(([pos, name, tot, thru, hot]) => <div key={String(name)} className={`${styles.liveRow} ${hot ? styles.liveHot : ""}`}><span>{pos}</span><span>{name}</span><b>{tot}</b><small>THRU {thru}</small></div>)}
    </div>
  </div>;
  if (m.view === "stats") return <>
    <div className={styles.deskBar}><b>Balata</b><span>My dashboard · Stats</span></div>
    <div className={styles.deskPad}>
      <div className={styles.tiles}>
        <div><small>ROUNDS</small><strong key={`r${m.newRound}`} className={m.newRound ? styles.pop : ""}>{m.newRound ? "42" : "41"}</strong></div>
        <div><small>SCORING AVG</small><strong key={`a${m.newRound}`} className={m.newRound ? styles.pop : ""}>{m.newRound ? "84.1" : "84.3"}</strong></div>
        <div><small>HANDICAP</small><strong key={`h${m.newRound}`} className={m.newRound ? styles.pop : ""}>{m.newRound ? "12.1" : "12.4"}</strong></div>
      </div>
      <div className={styles.deskCardWide}>
        <p className={styles.deskLabel}>RECENT ROUNDS</p>
        {m.newRound && <div className={`${styles.row} ${styles.rowNew}`}><span>Today</span><span>Mission Hills CC · Skins</span><b>78</b></div>}
        <div className={styles.row}><span>Dec 6</span><span>PGA West · Stroke play</span><b>84</b></div>
        <div className={styles.row}><span>Nov 29</span><span>Indian Wells · Nassau</span><b>81</b></div>
        {!m.newRound && <div className={styles.row}><span>Nov 22</span><span>Desert Willow · Wolf</span><b>86</b></div>}
      </div>
    </div>
  </>;
  if (m.view === "home") return <>
    <div className={styles.deskBar}><b>Balata</b><span>My dashboard · Trips</span></div>
    <div className={styles.deskPad}>
      <p className={styles.deskLabel}>MY TRIPS</p>
      {m.newTrip
        ? <div className={`${styles.tripCard} ${styles.rowNew}`}><div><strong>The Invitational</strong><span>Rancho Mirage, CA · Jan 5 – 10</span></div><b>12 players</b>{cursor("tripCard")}</div>
        : <div className={styles.emptyCard}>No upcoming trips</div>}
      <div className={styles.tripCard}><div><strong>Spring Classic</strong><span>Scottsdale, AZ · Past trip</span></div><b className={styles.muted}>Final</b></div>
    </div>
  </>;
  return <>
    <div className={styles.deskBar}><b>Balata</b><span>The Invitational · Trip dashboard</span></div>
    <div className={styles.deskBody}>
      <div className={styles.deskCard}>
        <p className={styles.deskLabel}>TEE TIMES</p>
        <div className={styles.row}><span>Fri</span><span>Round 1 · PGA West</span><b>9:00 AM</b></div>
        <div className={styles.row}><span>Sat</span><span>Round 2 · Mission Hills</span>{m.sat ? <b className={styles.pop}>8:10 AM</b> : <b className={styles.muted}>—</b>}</div>
        <div className={`${styles.row} ${m.sunNew ? styles.rowNew : ""}`}><span>Sun</span><span>Round 3 · Desert Willow</span><b key={m.sun} className={m.sunNew ? styles.pop : ""}>{m.sun}</b></div>
        <div className={`${styles.addBtn} ${s.pressed ? styles.pressed : ""} ${m.sat ? styles.done : ""}`}>{m.sat ? "✓ Tee time added" : "+ Add tee time"}{cursor("addTee")}</div>
      </div>
      <div className={styles.deskCard}>
        <p className={styles.deskLabel}>PLAYERS · 12</p>
        <div className={styles.faces}>{["RT", "ML", "JM", "WP", "CD", "NS", "BK", "YO", "TA", "SG", "DL", "KP"].map((i) => <span key={i}>{i}</span>)}</div>
        <p className={styles.deskLabel}>TEAMS</p>
        <div className={styles.row}><span /><span>Team Gold</span><b>6</b></div>
        <div className={styles.row}><span /><span>Team Green</span><b>6</b></div>
      </div>
    </div>
  </>;
}

/* ---------- iPhone ---------- */

function PhoneScreen({ s, tap }: { s: State; tap: (id: string) => ReactNode }) {
  const p = s.phone;
  const banner = <div className={`${styles.banner} ${p.banner ? styles.bannerIn : ""}`}><b>BALATA · now</b><span>{p.banner ?? " "}</span></div>;
  const status = <div className={styles.status}><span>9:41</span><span>●▰</span></div>;
  const tabbar = (on: string) => <div className={styles.tabbar}>{["Play", "Trips", "Profile", "Tourneys", "Leagues"].map((t) => <span key={t} className={t === on ? styles.tabOn : ""}>{t}</span>)}</div>;
  let body: ReactNode;
  switch (p.view) {
    case "playHome":
      body = <>
        <p className={styles.pTitle}>Play</p>
        <div className={styles.goldCard}><small>YOUR GAME STARTS HERE</small><strong>Ready for your next round?</strong><span className={styles.cta}>Start a round →{tap("start")}</span><span className={styles.ghostBtn}>Join a round</span></div>
        <p className={styles.pLabel}>ACTIVITY</p>
        <div className={styles.pCard}><b>Ryan T.</b> shot 79 at PGA West</div>
        <div className={styles.pCard}><b>Marcus L.</b> won 3 skins</div>
        {tabbar("Play")}
      </>;
      break;
    case "setup":
      body = <>
        <p className={styles.pTitle}>New round</p>
        <div className={styles.field}><small>COURSE</small><span>Mission Hills CC ✓</span></div>
        <div className={styles.field}><small>GAME</small><span>Skins · $5 a hole</span></div>
        <div className={styles.field}><small>PLAYERS</small><span className={styles.chips}><em>You</em>{p.friend && <em className={styles.pop}>Cam R.</em>}<i className={styles.addChip}>＋{tap("addFriend")}</i></span></div>
        <span className={styles.cta}>Tee off →{tap("teeOff")}</span>
      </>;
      break;
    case "scorecard": {
      const hole = p.hole ?? 1;
      const yds = hole === 1 ? 412 : 386;
      body = <>
        <p className={styles.pTitle}>{hole === 1 ? "Mission Hills CC" : "Round 2 · Mission Hills"}</p>
        <div className={styles.holeCard}>
          <p>HOLE {hole} · PAR 4 · {yds} YDS</p>
          <div className={styles.pad}>{[3, 4, 5, 6].map((n) => <span key={n} className={p.picked === n ? styles.picked : undefined}>{n}{tap(`pad${n}`)}</span>)}</div>
          <strong className={p.picked ? styles.goldText : styles.muted}>{p.picked === 3 ? "Birdie" : p.picked === 4 ? "Par · from your watch" : "Tap a score"}</strong>
        </div>
        <span className={styles.gpsPill}>◎ GPS{tap("gps")}</span>
        {hole === 1
          ? <div className={styles.pCard}>{p.picked ? <><b>Skin to you</b> · Cam made 5</> : <>Skins · $5 a hole · 2 players</>}</div>
          : <div className={styles.pCard}><b>You</b> {p.picked ? "-2" : "-1"} · thru {p.picked ? 7 : 6}</div>}
        {hole === 1 && p.picked ? <span className={styles.cta}>Finish round{tap("finish")}</span> : null}
      </>;
      break;
    }
    case "gps":
      body = <>
        <p className={styles.pTitle}>Hole {p.hole ?? 1} · GPS</p>
        <svg className={styles.map} viewBox="0 0 100 150" preserveAspectRatio="none">
          <rect width="100" height="150" fill="#1d4a37" />
          <path d="M45 145 C35 110 60 95 50 70 C42 50 58 35 52 18" stroke="#3f8a63" strokeWidth="22" fill="none" strokeLinecap="round" />
          <circle cx="52" cy="18" r="11" fill="#5fae7d" />
          <ellipse cx="70" cy="40" rx="6" ry="4" fill="#d8c98f" />
          <line x1="52" y1="18" x2="52" y2="6" stroke="#fbf8f1" strokeWidth="1" />
          <path d="M52 6 L60 9 L52 12 Z" fill="#c9a86e" />
          <circle cx="47" cy="128" r="2.6" fill="#fbf8f1" />
          <path d="M47 128 L52 18" stroke="#c9a86e" strokeWidth=".8" strokeDasharray="3 2" />
        </svg>
        <div className={styles.yards}><span><small>FRONT</small>{p.hole === 7 ? 141 : 401}</span><span><small>MIDDLE</small><b>{p.hole === 7 ? 152 : 412}</b></span><span><small>BACK</small>{p.hole === 7 ? 163 : 425}</span></div>
      </>;
      break;
    case "summary":
      body = <>
        <p className={styles.pTitle}>Round saved</p>
        <div className={styles.goldCard}><small>MISSION HILLS CC · TODAY</small><strong className={styles.big}>78 <em>+6</em></strong><span>Skins: you won 3 · +$15</span></div>
        <div className={styles.pCard}>Fairways 9/14 · Greens 10/18 · Putts 31</div>
        <span className={styles.cta}>Done</span>
      </>;
      break;
    case "tripsTab":
      body = <>
        <p className={styles.pTitle}>Trips</p>
        <div className={styles.actions}><span>＋ Create{tap("create")}</span><span>↗ Join</span></div>
        <p className={styles.pLabel}>MY TRIPS</p>
        <div className={styles.pCard}><b>Spring Classic</b> · Past trip</div>
        {tabbar("Trips")}
      </>;
      break;
    case "create":
      body = <>
        <p className={styles.pTitle}>New trip</p>
        <div className={styles.field}><small>NAME</small><span>The Invitational</span></div>
        <div className={styles.field}><small>WHERE</small><span>Rancho Mirage, CA</span></div>
        <div className={styles.field}><small>DATES</small><span>Jan 5 – Jan 10</span></div>
        <div className={styles.field}><small>PLAYERS</small><span>12</span></div>
        <span className={styles.cta}>Create trip{tap("createBtn")}</span>
      </>;
      break;
    case "tripHome":
    case "golf": {
      const golf = p.view === "golf";
      body = <>
        <p className={styles.pTitle}>The Invitational</p>
        <div className={styles.tripTabs}><span className={!golf ? styles.tabOn : ""}>Home</span><span className={golf ? styles.tabOn : ""}>Golf{tap("golfTab")}</span><span>Venue</span><span>Itinerary</span><i className={`${styles.tabSlide} ${golf ? styles.tabSlideGolf : ""}`} /></div>
        {!golf ? <>
          <div className={styles.countdown}>{[["DAYS", "24"], ["HRS", "07"], ["MIN", "50"]].map(([l, v]) => <span key={l}><small>{l}</small>{v}</span>)}</div>
          <p className={styles.pLabel}>TEE TIMES</p>
          <div className={styles.pRow}><span>Fri</span><b>9:00 AM</b></div>
          <div className={styles.pRow}><span>Sat</span>{p.sat ? <b className={styles.pop}>8:10 AM</b> : <b className={styles.muted}>—</b>}</div>
          <div className={`${styles.pRow} ${p.editing ? styles.pRowEdit : ""}`}><span>Sun</span><b key={p.sun}>{p.sun}{p.editing && " ✓"}</b><i className={styles.pencil}>✎{tap("editSun")}</i></div>
        </> : <div className={styles.slideIn}>
          <div className={styles.teamsCard}><div><small>TEAM GOLD</small><strong>7½</strong></div><div><small>TEAM GREEN</small><strong>4½</strong></div></div>
          <div className={styles.teamBar}><i /></div>
          <p className={styles.pLabel}>ROUND 2 MATCHES</p>
          <div className={styles.pRow}><span>You &amp; Will</span><b className={styles.goldText}>2 UP</b></div>
          <div className={styles.pRow}><span>Ryan &amp; Jake</span><b>AS</b></div>
          <span className={styles.cta}>My scorecard{tap("scorecard")}</span>
        </div>}
      </>;
      break;
    }
  }
  return <>{status}{banner}<div key={p.view} className={styles.phoneBody}>{body}</div></>;
}

/* ---------- Apple Watch ---------- */

function WatchScreen({ s }: { s: State }) {
  const w = s.watch;
  if (w.view === "gps") return <><small>HOLE {w.hole}</small><strong key={`g${w.yds}`} className={styles.pop}>{w.yds}</strong><span>yds to middle</span></>;
  if (w.view === "score") return <><small>HOLE {w.hole}</small><strong className={styles.pop}>4</strong><span>Par · Save</span>{s.watchTap && <i className={styles.tap} />}</>;
  if (w.view === "birdie") return <><small>HOLE {w.hole}</small><strong className={`${styles.goldText} ${styles.pop} ${styles.wordBig}`}>BIRDIE</strong><span>You · -2</span></>;
  return <><small>BALATA</small><strong>9:41</strong><span>Next: Sat 8:10 AM</span></>;
}
