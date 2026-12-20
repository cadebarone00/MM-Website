"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { SponsorArt, SponsorChoice } from "@/lib/courseKit/sponsors";
import { TOURNAMENT_THEMES } from "@/lib/courseKit/tournament";
import { SAMPLE_BOARD_PAGES, wantsBigType as bigTypeFor, VIDEO_BOARD } from "@/lib/courseKit/videoBoard";
import type { StageTools } from "@/components/dev/scenery/scene";
import { SceneryStage } from "./SceneryStage";
import type { VideoBoardPart } from "./videoBoard";
import studio from "./tournamentStudio.module.css";

/** Two made-up sponsors (the same placeholder pictures the builder dev page uses). */
const SAMPLES: SponsorArt[] = [
  { id: "0d5e7a10-5a4c-4c8e-9b1a-5a3b1e000001", name: "Sample Lager", artUrl: "/dev/sponsors/sample-lager.png", artWidth: 1200, artHeight: 300, panelColor: "#13233f" },
  { id: "0d5e7a10-5a4c-4c8e-9b1a-5a3b1e000002", name: "Sample Mark", artUrl: "/dev/sponsors/sample-mark.png", artWidth: 560, artHeight: 520, panelColor: "#ffffff" },
];
const SPONSOR_CHOICES: { value: SponsorChoice; label: string }[] = [{ value: "none", label: "Plain" }, { value: "balata", label: "Brand name" }, ...SAMPLES.map((s) => ({ value: s.id, label: s.name }))];
const HOLE = 18, SECONDS_A_PAGE = 7, FADE_MS = 700;

/**
 * Look test for the electronic leaderboard (/dev/course-kit?board=1, owner 2026-12-20): the new board standing behind
 * the 18th green of Pete Dye on the enhanced 3D, with made-up names. For looking only; it is not in the builder yet.
 */
export function VideoBoardLab({ view }: { view: CourseView }) {
  const [tools, setTools] = useState<StageTools | null>(null);
  const [theme, setTheme] = useState<"balata" | "maroonMasters">("maroonMasters");
  const [left, setLeft] = useState(true), [right, setRight] = useState(true);
  const [leftSponsor, setLeftSponsor] = useState<SponsorChoice>(SAMPLES[0].id), [rightSponsor, setRightSponsor] = useState<SponsorChoice>(SAMPLES[1].id);
  const [scale, setScale] = useState(1.3), [cycling, setCycling] = useState(true), [pageIndex, setPageIndex] = useState(0);
  // Far away the screen switches to a few lines of very large type; `big` is what is up now.
  const big = useRef(false);
  const board = useRef<VideoBoardPart | null>(null), shown = useRef(0);
  // The page asked for, readable by a board that is still being built when the page changes.
  const wanted = useRef(pageIndex);
  useEffect(() => { wanted.current = pageIndex; }, [pageIndex]);
  // Where it stands: 30 m past the middle of the green, facing back down the hole.
  const spot = useMemo(() => {
    const feature = view.holes.find((h) => h.number === HOLE)?.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
    const line = feature?.geometry.type === "LineString" ? feature.geometry.coordinates : [];
    return line.length >= 2 ? { green: line[line.length - 1], before: line[line.length - 2] } : null;
  }, [view]);

  const place = useMemo(() => {
    if (!tools || !spot) return null;
    const [gx, gn] = tools.local(spot.green), [bx, bn] = tools.local(spot.before);
    const length = Math.hypot(gx - bx, gn - bn) || 1, dx = (gx - bx) / length, dn = (gn - bn) / length;
    return { dx, dn, x: gx + dx * 30, north: gn + dn * 30 };
  }, [tools, spot]);

  useEffect(() => {
    if (!tools || !place) return;
    let cancelled = false, made: VideoBoardPart | null = null;
    void Promise.all([import("./videoBoard"), import("./tournamentParts").then((m) => m.loadTournamentFont())]).then(async ([{ createVideoBoard, loadBoardFont }]) => {
      await loadBoardFont();
      if (cancelled) return;
      made = createVideoBoard({ scale, title: theme === "maroonMasters" ? "The Maroon Masters" : "Balata Invitational", leftPanel: left, rightPanel: right, leftSponsor, rightSponsor }, TOURNAMENT_THEMES[theme], SAMPLES);
      made.group.position.set(place.x, tools.groundAt(place.x, place.north), -place.north);
      made.group.rotation.y = Math.atan2(-place.dx, place.dn); // front (+Z) faces back toward the tee
      shown.current = wanted.current;
      made.paint(SAMPLE_BOARD_PAGES[shown.current], null, 1, big.current);
      tools.scene.add(made.group); tools.shadows();
      board.current = made;
    }).catch((error) => console.error("Leaderboard look test failed", error));
    return () => {
      cancelled = true;
      if (made) { tools.scene.remove(made.group); made.dispose(); tools.shadows(); }
      if (board.current === made) board.current = null;
    };
  }, [tools, place, theme, left, right, leftSponsor, rightSponsor, scale]);

  // A soft change from the page that is up to the one asked for.
  useEffect(() => {
    const part = board.current;
    if (!part || !tools || shown.current === pageIndex) return;
    const from = SAMPLE_BOARD_PAGES[shown.current], to = SAMPLE_BOARD_PAGES[pageIndex], start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const mix = Math.min(1, (now - start) / FADE_MS);
      part.paint(to, from, mix * mix * (3 - 2 * mix), big.current); tools.redraw();
      if (mix < 1) frame = requestAnimationFrame(step); else shown.current = pageIndex;
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); shown.current = pageIndex; };
  }, [pageIndex, tools]);
  useEffect(() => {
    if (!cycling) return;
    const timer = setInterval(() => setPageIndex((i) => (i + 1) % SAMPLE_BOARD_PAGES.length), SECONDS_A_PAGE * 1000);
    return () => clearInterval(timer);
  }, [cycling]);

  // Every frame: how tall is the board on the screen? Small = big type. Repaints only when that answer changes.
  useEffect(() => {
    if (!tools || !place) return;
    const at = { x: place.x, y: tools.groundAt(place.x, place.north) + 4 * scale, z: -place.north };
    const faceM = (VIDEO_BOARD.titleH + VIDEO_BOARD.screenH + VIDEO_BOARD.stripH) * scale;
    return tools.onFrame(() => {
      const d = Math.hypot(tools.camera.position.x - at.x, tools.camera.position.y - at.y, tools.camera.position.z - at.z);
      const facePx = (faceM / (2 * d * Math.tan((tools.camera.fov * Math.PI) / 360))) * tools.canvas.clientHeight;
      const next = bigTypeFor(facePx, big.current);
      if (next === big.current) return false;
      big.current = next;
      board.current?.paint(SAMPLE_BOARD_PAGES[shown.current], null, 1, next);
      return true;
    });
  }, [tools, place, scale]);

  /** Stand `back` meters down the hole from the board, `up` meters high, looking at the screen. */
  const lookFrom = (back: number, up: number) => {
    if (!tools || !place) return;
    const ex = place.x - place.dx * back, en = place.north - place.dn * back;
    tools.camera.position.set(ex, tools.groundAt(ex, en) + up, -en);
    tools.controls.target.set(place.x, tools.groundAt(place.x, place.north) + 4 * scale, -place.north);
    tools.redraw();
    setTimeout(() => console.info(`BOARDLAB back=${back} dist=${tools.camera.position.distanceTo(tools.controls.target).toFixed(1)} cam=${tools.camera.position.toArray().map((n) => n.toFixed(1))} target=${tools.controls.target.toArray().map((n) => n.toFixed(1))} h=${tools.canvas.clientHeight} fov=${tools.camera.fov}`), 1500);
  };

  return <main className={studio.demoPage}>
    <div className={studio.demoBar}>
      <h1>Electronic leaderboard, look test</h1>
      <button onClick={() => lookFrom(190, 14)} disabled={!tools}>From the fairway</button>
      <button onClick={() => lookFrom(75, 7)} disabled={!tools}>By the green</button>
      <button onClick={() => lookFrom(24, 4.5)} disabled={!tools}>Up close</button>
      <label>Look <select aria-label="Look" value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)}><option value="maroonMasters">The Maroon Masters</option><option value="balata">Balata</option></select></label>
      <label>Page <select aria-label="Page" value={pageIndex} onChange={(e) => { setCycling(false); setPageIndex(Number(e.target.value)); }}><option value={0}>Leaders</option><option value={1}>Player, for birdie</option><option value={2}>Player, finished</option></select></label>
      <button aria-pressed={cycling} onClick={() => setCycling((on) => !on)}>Change pages {cycling ? "on" : "off"}</button>
      <button aria-pressed={left} onClick={() => setLeft((on) => !on)}>Left panel {left ? "on" : "off"}</button>
      {left && <label>Left <select aria-label="Left sponsor" value={leftSponsor} onChange={(e) => setLeftSponsor(e.target.value)}>{SPONSOR_CHOICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>}
      <button aria-pressed={right} onClick={() => setRight((on) => !on)}>Right panel {right ? "on" : "off"}</button>
      {right && <label>Right <select aria-label="Right sponsor" value={rightSponsor} onChange={(e) => setRightSponsor(e.target.value)}>{SPONSOR_CHOICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>}
      <label>Size <input aria-label="Size" type="range" min={0.6} max={2.4} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label>
    </div>
    <p style={{ margin: "0 0 8px", fontSize: 13 }}>Sample data. The board stands behind the 18th green. Sponsor panels use two made-up sponsors.</p>
    <div style={{ position: "relative", height: "min(74vh, 720px)", minHeight: 460, borderRadius: 8, overflow: "hidden" }}>
      <SceneryStage folder="pete-dye" view={view} hole={HOLE} onTools={setTools} />
    </div>
  </main>;
}
