"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import type { SceneryData, TracedShapes, startScenery } from "@/components/dev/scenery/scene";
import type { CameraMode, ReplayStage, StageState } from "./replayStage";
import { scoreText, shotRows } from "./replayRows";
import { sampleHole } from "./sampleHole";
import styles from "./HoleReplay.module.css";

/**
 * Website replay (design .superpowers/sdd/gps-replay/design.md, "Replay on the computer"): the signed-in golfer's latest
 * GPS-scored hole 18 at Pete Dye Challenge, flown shot by shot on the 3D hole. ONE hole for now (owner 2026-12-20).
 * three.js loads only in the browser (dynamic imports), never in the server bundle.
 */
const COURSE_NAME = "Pete Dye Challenge";
const HOLE = 18;
const HOLE_FILE = `/course-3d/pete-dye/${HOLE}.json`;
const HOLE_PHOTO = `/course-3d/pete-dye/${HOLE}.jpg`;
const EMPTY = "No GPS-scored hole 18 at Pete Dye Challenge yet. Plot the hole in the app, tap Submit Hole, then Refresh.";
const CAMERAS: [CameraMode, string][] = [["behind", "Behind the Ball"], ["overhead", "Overhead"], ["side", "Side View"], ["green", "Green"], ["free", "Free"]];

type HoleFile = { hole: number; meters: number; scenery: SceneryData; shapes: TracedShapes };
type Replay = { hole: HoleShots; updatedAt: string; roundId: string };
type Scene = ReturnType<typeof startScenery>;
/** undefined = loading; null = nothing saved; string = it failed (the words to show). */
type ReplayLoad = Replay | null | string | undefined;

/** Hole 18's line in the hole file (tee first), lng-lat. */
function holeLine(file: HoleFile): number[][] {
  const feature = file.shapes.features.find((f) => f.properties.kind === "hole_line" && f.properties.holes?.includes(HOLE));
  return (feature?.geometry.coordinates as number[][] | undefined) ?? [];
}

const plotted = (iso: string) => {
  const when = new Date(iso);
  return Number.isNaN(when.getTime()) ? "" : `Plotted ${when.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}`;
};

/** `demo` (?demo=1): built-in sample shots on this hole, no server read. */
export function HoleReplay({ demo = false }: { demo?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const stageRef = useRef<ReplayStage | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<HoleFile | null>(null);
  const [view, setView] = useState<"loading" | "ready" | "failed" | "lost">("loading");
  const [sceneOn, setSceneOn] = useState(0); // bumps when a new scene is up
  const [replay, setReplay] = useState<ReplayLoad>(undefined);
  const [stage, setStage] = useState<StageState>({ playing: false, current: null, finished: false });
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [camera, setCamera] = useState<CameraMode>("behind");
  const settings = useRef<{ speed: 1 | 2; camera: CameraMode }>({ speed: 1, camera: "behind" }); // for a rebuilt replay layer

  // The shots: my most recent save of this hole near this course's tee. No polling; Refresh reads again.
  const loadReplay = useCallback(async (from: HoleFile) => {
    try {
      const line = holeLine(from) as [number, number][];
      const tee = line[0];
      if (!tee) throw new Error("This hole file has no hole 18 line.");
      if (demo) { setReplay({ hole: sampleHole(line, HOLE), updatedAt: "", roundId: "sample" }); return; }
      const reply = await fetch(`/api/rounds/replay?hole=${HOLE}&near=${tee[1]},${tee[0]}`, { cache: "no-store" });
      const body = (await reply.json().catch(() => null)) as { ok?: boolean; replay?: Replay | null; error?: string } | null;
      if (!reply.ok || !body?.ok) { setReplay(body?.error ?? "Couldn't load your shots. Try again."); return; }
      setReplay(body.replay ?? null);
    } catch {
      setReplay("Couldn't load your shots. Try again.");
    }
  }, [demo]);

  // The 3D hole: the same per-hole file and photo the phone's Scout In 3D page uses (components/dev/scenery/phone/main.ts).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const reply = await fetch(HOLE_FILE);
        if (!reply.ok) throw new Error(String(reply.status));
        const loaded = (await reply.json()) as HoleFile;
        const { startScenery } = await import("@/components/dev/scenery/scene");
        const host = hostRef.current;
        if (cancelled || !host) return;
        const started = startScenery(host, loaded.scenery, loaded.shapes, {
          photo: HOLE_PHOTO, holeMeters: loaded.meters,
          ready: () => { if (!cancelled) setView("ready"); },
          failed: () => { if (!cancelled) setView("failed"); },
        });
        started.renderer.domElement.addEventListener("webglcontextlost", (event) => { event.preventDefault(); if (!cancelled) setView("lost"); });
        sceneRef.current = started;
        setFile(loaded);
        setSceneOn((n) => n + 1);
        void loadReplay(loaded);
      } catch {
        if (!cancelled) setView("failed");
      }
    })();
    return () => {
      cancelled = true;
      stageRef.current?.dispose(); stageRef.current = null;
      sceneRef.current?.dispose(); sceneRef.current = null;
    };
  }, [attempt, loadReplay]);

  // The replay layer on the scene: rebuilt when the scene or the shots change.
  useEffect(() => {
    const scene = sceneRef.current, host = hostRef.current;
    if (!scene || !host || !file || replay === undefined) return;
    let cancelled = false;
    void import("./replayStage").then(({ startReplayStage }) => {
      if (cancelled || sceneRef.current !== scene) return;
      const made = startReplayStage({
        tools: scene.tools, host, holeLine: holeLine(file), hole: typeof replay === "object" && replay ? replay.hole : null,
        onState: (state) => { if (!cancelled) setStage(state); },
      });
      made.setSpeed(settings.current.speed);
      made.setCamera(settings.current.camera);
      stageRef.current = made;
    });
    return () => { cancelled = true; stageRef.current?.dispose(); stageRef.current = null; };
  }, [sceneOn, file, replay]);

  const shots = typeof replay === "object" && replay ? replay : null;
  const rows = shots ? shotRows(shots.hole) : [];
  const broken = view === "failed" || view === "lost";

  return <section className={styles.page}>
    <header className={styles.head}>
      <h1>{COURSE_NAME}, Hole {HOLE}</h1>
      {shots && <p className={styles.meta}><span>{scoreText(shots.hole)}</span><span>{demo ? "Sample shots" : plotted(shots.updatedAt)}</span></p>}
    </header>

    <div className={styles.layout}>
      <div className={styles.stageColumn}>
        <div className={styles.scene}>
          <div className={styles.canvas} ref={hostRef} />
          {view === "loading" && <p className={styles.overlay}>Loading the hole…</p>}
          {broken && <div className={styles.overlay} role="alert">
            <p>{view === "lost" ? "The 3D view stopped working." : "Couldn't load the 3D hole."}</p>
            <button type="button" className={styles.button} onClick={() => { setView("loading"); setFile(null); setReplay(undefined); setAttempt((n) => n + 1); }}>Try Again</button>
          </div>}
        </div>

        <div className={styles.controls}>
          <div className={styles.group} role="group" aria-label="Playback">
            <button type="button" className={styles.button} disabled={!rows.some((r) => !r.lost) || broken}
              onClick={() => (stage.playing ? stageRef.current?.pause() : stageRef.current?.play())}>{stage.playing ? "Pause" : "Play"}</button>
            <button type="button" className={styles.button} disabled={!rows.some((r) => !r.lost) || broken} onClick={() => stageRef.current?.restart()}>Restart</button>
          </div>
          <div className={styles.group} role="group" aria-label="Speed">
            {([1, 2] as const).map((s) => <button key={s} type="button" className={styles.button} aria-pressed={speed === s}
              onClick={() => { setSpeed(s); settings.current.speed = s; stageRef.current?.setSpeed(s); }}>{s}x</button>)}
          </div>
          <div className={styles.group} role="group" aria-label="Camera">
            {CAMERAS.map(([id, label]) => <button key={id} type="button" className={styles.button} aria-pressed={camera === id}
              onClick={() => { setCamera(id); settings.current.camera = id; stageRef.current?.setCamera(id); }}>{label}</button>)}
          </div>
          <div className={styles.group}>
            <button type="button" className={styles.button} disabled={!file || replay === undefined} onClick={() => { if (file) { setReplay(undefined); void loadReplay(file); } }}>Refresh</button>
          </div>
        </div>
      </div>

      <aside className={styles.list} aria-label="Shots">
        {replay === undefined && <p className={styles.note}>Loading your shots…</p>}
        {replay === null && <p className={styles.note}>{EMPTY}</p>}
        {replay === null && !demo && <p className={styles.note}><Link className={styles.link} href="/dashboard/replay?demo=1">See sample shots</Link></p>}
        {demo && <p className={styles.note}><Link className={styles.link} href="/dashboard/replay">Show my shots</Link></p>}
        {typeof replay === "string" && <p className={styles.note} role="alert">{replay}</p>}
        {shots && <ol className={styles.shots}>
          {rows.map((row) => <li key={row.index}>
            <button type="button" className={styles.shot} disabled={row.lost} aria-current={stage.current === row.index || undefined}
              onClick={() => stageRef.current?.jumpTo(row.index)}>
              <span className={styles.number}>{row.index + 1}</span>
              <span className={styles.club}>{row.club}</span>
              <span className={styles.finish}>{row.finish}{row.penalty && <b className={styles.penalty}>{row.penalty}</b>}</span>
              {!row.lost && <span className={styles.detail}><span>{row.yards}</span><span>{row.apex}</span><span>{row.shape}</span></span>}
            </button>
          </li>)}
        </ol>}
      </aside>
    </div>
  </section>;
}
