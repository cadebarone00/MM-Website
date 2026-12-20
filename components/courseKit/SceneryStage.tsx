"use client";

import { useEffect, useRef, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { TournamentOptions } from "@/lib/courseKit/tournament";
import { wholeCoursePath, type WholeCourseFile } from "@/components/dev/scenery/wholeCourse";
import type { StageTools } from "@/components/dev/scenery/scene";
import type { CourseStage } from "./stageTools";
import styles from "./courseKit.module.css";

type SceneryStageHandle = CourseStage & { overview(): void; tools: StageTools };
type Phase = "loading" | "ready" | "failed";

/** Enough of the course file to build from: anything else is treated as a file that failed to load. */
function isWholeCourseFile(value: unknown): value is WholeCourseFile {
  const file = value as Partial<WholeCourseFile> | null;
  return !!file && typeof file === "object" && typeof file.photo === "string"
    && !!file.pictures && typeof file.pictures === "object"
    && Array.isArray(file.shapes?.features)
    && Array.isArray(file.scenery?.mercatorBox) && Array.isArray(file.scenery?.terrain?.heights);
}

/**
 * The enhanced 3D (Cam's whole-course scene) as a stage for the Tournament Builder and the putt test. Same role as
 * CourseScene: it loads the course's whole-course file, builds the scene, and hands the stage up through `onStage`
 * (null when torn down) and the scene's own tools through `onTools`. It opens on the picked hole, flying down from the whole course.
 */
export function SceneryStage({ folder, view, hole, tournament, puttTest = false, puttReplay = 0, onStage, onTools }: {
  folder: string; view: CourseView; hole: number; tournament?: TournamentOptions; puttTest?: boolean; puttReplay?: number;
  onStage?: (stage: CourseStage | null) => void; onTools?: (tools: StageTools | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null), engine = useRef<SceneryStageHandle | null>(null);
  const handStage = useRef(onStage), handTools = useRef(onTools);
  useEffect(() => { handStage.current = onStage; }, [onStage]);
  useEffect(() => { handTools.current = onTools; }, [onTools]);
  const [phase, setPhase] = useState<Phase>("loading"), [attempt, setAttempt] = useState(0);
  const [tournamentError, setTournamentError] = useState(false);

  useEffect(() => {
    let cancelled = false, timer: ReturnType<typeof setTimeout> | undefined;
    setPhase("loading");
    const letGo = () => {
      handStage.current?.(null); handTools.current?.(null);
      engine.current?.dispose(); engine.current = null;
    };
    const fail = (error?: unknown) => {
      if (cancelled) return;
      if (error) console.error("Enhanced 3D failed to load", error);
      letGo(); setPhase("failed");
    };
    (async () => {
      const response = await fetch(wholeCoursePath(folder));
      if (!response.ok) throw new Error(`Course file answered ${response.status}`);
      const file: unknown = await response.json();
      if (!isWholeCourseFile(file)) throw new Error("Course file is not a whole-course file");
      // sceneryWorld, not "sceneryStage": on Windows that name would find this very file (names that differ only in case).
      const { createSceneryStage } = await import("./sceneryWorld");
      if (cancelled) return;
      // Building the scene holds the page for many seconds: wait one paint so "Loading the course…" is on screen first.
      await new Promise<void>((resolve) => { timer = setTimeout(resolve, 30); });
      if (cancelled || !host.current) return;
      const stage = createSceneryStage(host.current, file, view, () => {
        if (cancelled || engine.current !== stage) return;
        setPhase("ready"); handStage.current?.(stage); handTools.current?.(stage.tools);
      }, () => fail());
      // Left while it was being built: let it go at once.
      if (cancelled) { stage.dispose(); return; }
      engine.current = stage;
    })().catch(fail);
    return () => { cancelled = true; if (timer) clearTimeout(timer); letGo(); };
  }, [folder, view, attempt]);

  const ready = phase === "ready";
  useEffect(() => {
    if (!ready || !engine.current) return;
    let cancelled = false;
    engine.current.setTournament(tournament)
      .then(() => { if (!cancelled) setTournamentError(false); })
      .catch((error) => { if (!cancelled) { console.error("Tournament setup failed", error); setTournamentError(true); } });
    return () => { cancelled = true; };
  }, [ready, tournament, view]);
  useEffect(() => { if (ready) engine.current?.setPuttTest(puttTest); }, [ready, puttTest]);
  useEffect(() => { if (ready && puttReplay > 0) engine.current?.replayPutt(); }, [ready, puttReplay]);
  // Once loaded it flies from the whole course down to the picked hole; every later pick flies to that hole.
  useEffect(() => { if (ready) engine.current?.setHole(hole); }, [ready, hole]);

  return <section className={styles.scene} aria-label={`${view.name}, enhanced 3D course`}>
    <div className={styles.canvas} ref={host} data-testid="course-canvas" aria-label="Drag to rotate. Scroll or pinch to zoom." />
    {phase === "loading" && <div role="status" className={styles.message}>Loading the course…</div>}
    {phase === "failed" && <div role="alert" className={styles.message}>
      The enhanced 3D for this course could not be loaded
      <div><button type="button" style={{ marginTop: 12, padding: "6px 14px", border: "1px solid currentColor", borderRadius: 8, background: "transparent", color: "inherit", font: "inherit", cursor: "pointer" }} onClick={() => { setTournamentError(false); setAttempt((n) => n + 1); }}>Try Again</button></div>
    </div>}
    {tournamentError && ready && <div role="alert" className={styles.message}>Tournament structures could not load. Turn Tournament off and on to retry.</div>}
  </section>;
}
