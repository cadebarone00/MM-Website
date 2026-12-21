"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { Position } from "@/lib/platform/golfGps/courseMap/features";
import { attachOffset, grandstandSpec, STAND_CREAM, STAND_LIMITS, STAND_MAROON, STAND_SANDSTONE, swingOnKnuckle, type GrandstandSpec, type StandType } from "@/lib/courseKit/grandstands";
import { pieceSponsor, sponsorOptions, type SponsorArt, type SponsorChoice } from "@/lib/courseKit/sponsors";
import type { TerrainTile } from "@/lib/courseKit/terrain";
import type { TournamentOptions } from "@/lib/courseKit/tournament";
import {
  EMPTY_SETUP, LOOK_ATS, outsideBoundary, PIECE_CHOICES, piecesNear, pieceStructure, SETUP_LIMITS, suggestView, tidyLift, tidyRotation, viewTargets,
  type LookAt, type SetupInput, type SetupPiece, type SetupTheme, type StandView, type TournamentSetup,
} from "@/lib/courseKit/tournamentSetup";
import type { OfficialModel } from "@/lib/courseKit/officialModel";
import { CROWD_DEFAULTS, CROWD_LIMITS, isCrowdKind, minPoints, PACKED_TIMES, partLengths, pathMiddle, perHundredYards, tidyCrossings } from "@/lib/courseKit/crowd";
import { VIDEO_BOARD_LIMITS, videoBoardSpec, type VideoBoardSpec } from "@/lib/courseKit/videoBoard";
import { SHAPE_LEGEND } from "@/lib/courseKit/drawnShapes";
import type { StageTools } from "@/components/dev/scenery/scene";
import { CourseScene } from "./CourseScene";
import { SceneryStage } from "./SceneryStage";
import type { CourseStage } from "./stageTools";
import s from "./tournamentStudio.module.css";

const BALATA_GREEN = "#163b2d";
const WALLS = [["Maroon", STAND_MAROON], ["Cream", STAND_CREAM], ["Green", BALATA_GREEN], ["Black", "#15171a"], ["Sandstone", STAND_SANDSTONE]] as const;
const KIND_NAMES: Record<SetupPiece["kind"], string> = { grandstand: "Grandstand", hospitality_tent: "Hospitality tent", leaderboard: "Leaderboard", video_board: "Video leaderboard", crowd_area: "Crowd area", walkway: "Walkway", tee_spot: "Tee", pin_spot: "Pin", tv_tower: "TV tower", flags: "Flag row", tee_backdrop: "Tee backdrop" };
/** How long a slider rests before the piece is rebuilt properly on the ground. */
const SETTLE_MS = 220;

const sameLayout = (a: TournamentSetup, b: TournamentSetup) =>
  a.name === b.name && a.theme === b.theme && a.official === b.official && a.show === b.show && JSON.stringify(a.pieces) === JSON.stringify(b.pieces);
/** Moves a map position by meters east and north. */
function shifted([lng, lat]: Position, east: number, north: number): Position {
  const meters = Math.PI * 6371008.8 / 180;
  return [lng + east / (meters * Math.cos(lat * Math.PI / 180)), lat + north / meters];
}
const liftWords = (lift: number) => lift === 0 ? "On the ground" : `${Math.abs(lift).toFixed(2)} m ${lift > 0 ? "up" : "down"}`;
const LOOK_NAMES: Record<LookAt, string> = { tee: "Tee", fairway: "Fairway", green: "Green" };
const BOUNDARY_NOTE = "This piece is outside the course boundary";
const viewWords = (v: StandView) => `Hole ${v.hole}, ${LOOK_NAMES[v.lookAt]}`;
const STAND_NAMES: Record<StandType, string> = { bleacher: "Bleacher", pavilion: "Pavilion", suite: "Suite", marquee: "Marquee stand", twoDeck: "Two-deck hospitality" };
/** A piece's name in the list of pieces: a grandstand says which kind it is. */
const pieceLabel = (p: SetupPiece) => p.kind === "grandstand" && p.stand ? STAND_NAMES[p.stand.type] ?? KIND_NAMES[p.kind] : p.hole !== undefined ? `${KIND_NAMES[p.kind]}, hole ${p.hole}` : KIND_NAMES[p.kind];
type DrawnShapes = ReturnType<typeof import("./drawnShapes").createDrawnShapes>;

export interface TournamentStudioProps {
  view: CourseView;
  hole: number;
  /** The course's one official 3D: the course kit, or the enhanced 3D in its folder. */
  model: OfficialModel;
  /** Enhanced 3D only: lay the shapes drawn in HQ on the ground as colored outlines, with a legend. */
  showShapes?: boolean;
  /**
   * Enhanced 3D only: handed a function that flies back up to the whole course once the scene is up, and null when
   * there is none (the course kit, or the scene is gone). Keep it in state as `setGo(() => go)`: a function handed
   * straight to a state setter is called, not stored.
   */
  onOverview?: (go: (() => void) | null) => void;
  terrain?: TerrainTile;
  puttTest?: boolean;
  puttReplay?: number;
  /** The course's last saved layout. Null = none yet. */
  saved: TournamentSetup | null;
  /** Unsaved edits to pick back up, when the page was left and come back to. */
  resume?: TournamentSetup | null;
  /** Told the unsaved layout after every change, or null once nothing is unsaved. */
  onDraft?: (draft: TournamentSetup | null) => void;
  /** Saves the layout and returns what was stored. Throws an Error whose message can be shown as is. */
  save: (input: SetupInput) => Promise<TournamentSetup>;
  /** The sponsor list (HQ → Sponsors), offered in each piece's Sponsor choice after None, Balata and Maroon Masters. */
  sponsors?: readonly SponsorArt[];
}
const NO_SPONSORS: readonly SponsorArt[] = [];

/**
 * The 3D course with the Tournament Builder: a switch that shows or hides the course's saved tournament layout, and a
 * Build panel for placing, moving, turning, raising, sinking and reshaping its pieces by hand
 * (spec: docs/superpowers/specs/2026-12-19-tournament-builder-design.md).
 *
 * It runs on the course's one official model: the course kit (CourseScene) or the enhanced 3D (SceneryStage). Both
 * hand up the same stage calls, so the panel works the same on either
 * (spec: docs/superpowers/specs/2026-12-20-one-official-3d-per-course-design.md).
 *
 * The pieces are only rebuilt whole when the look or the switch changes, and on the course kit when the hole changes.
 * Every edit goes to the one piece it touches, so a slider never waits on the whole course.
 */
export function TournamentStudio({ view, hole, model, showShapes = false, onOverview, terrain, puttTest = false, puttReplay = 0, saved, resume, onDraft, save, sponsors = NO_SPONSORS }: TournamentStudioProps) {
  const scenery = model.kind === "scenery";
  const [stored, setStored] = useState<TournamentSetup>(saved ?? EMPTY_SETUP);
  const [draft, setDraft] = useState<TournamentSetup>(resume ?? saved ?? EMPTY_SETUP);
  const [on, setOn] = useState(() => { const first = resume ?? saved; return !!first && first.show && first.pieces.length > 0; });
  const [building, setBuilding] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  /** The live 3D view, whichever model draws it. */
  const [engine, setEngine] = useState<CourseStage | null>(null);
  /** Enhanced 3D only: the scene's own tools (for the drawn shapes and the fly back up). */
  const [tools, setTools] = useState<StageTools | null>(null);
  /** What the 3D view was last built from whole. Edits since then went to single pieces and are not in it. */
  const [base, setBase] = useState({ hole, theme: draft.theme, pieces: draft.pieces });
  const [addHole, setAddHole] = useState<number | null>(null), [addLook, setAddLook] = useState<LookAt>("green");

  const dirty = !sameLayout(draft, stored), shown = on || building;
  const picked = draft.pieces.find((p) => p.id === pickedId) ?? null;
  const rebase = (pieces = draft.pieces, theme = draft.theme) => setBase({ hole, theme, pieces });
  // The course kit draws only the pieces near the hole: a new hole draws a different set, built from the layout as it
  // stands now. The enhanced 3D draws every piece whatever the hole, so a hole change leaves its pieces alone.
  if (!scenery && base.hole !== hole) { setBase({ hole, theme: draft.theme, pieces: draft.pieces }); setPickedId(null); }

  const kitTournament = useMemo<TournamentOptions | undefined>(
    () => shown && !scenery ? { theme: base.theme, structures: piecesNear(view, base.pieces, base.hole).map((p) => pieceStructure(p, base.theme)), sponsors } : undefined,
    [shown, scenery, base, view, sponsors]);
  const sceneryTournament = useMemo<TournamentOptions | undefined>(
    () => shown && scenery ? { theme: base.theme, structures: base.pieces.map((p) => pieceStructure(p, base.theme)), sponsors } : undefined,
    [shown, scenery, base.theme, base.pieces, sponsors]);
  const nearCount = useMemo(() => scenery ? 0 : piecesNear(view, draft.pieces, hole).length, [scenery, view, draft.pieces, hole]);
  const ends = useMemo(() => viewTargets(view), [view]);

  // ---- Talking to the 3D view.
  const draftRef = useRef(draft), timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => { draftRef.current = draft; }, [draft]);
  useEffect(() => { const pending = timers.current; return () => { pending.forEach(clearTimeout); pending.clear(); }; }, []);
  /** A fresh 3D view (first load, real ground switched, course redrawn) starts from the layout as it stands now. */
  const onStage = useCallback((stage: CourseStage | null) => {
    setEngine(stage);
    if (stage) setBase((now) => ({ ...now, theme: draftRef.current.theme, pieces: draftRef.current.pieces }));
  }, []);
  const failed = (error: unknown) => { console.error("Tournament piece failed", error); setNote({ text: "That piece could not be drawn. Try again.", bad: true }); };
  /** The crowd area or walkway whose gold outline is showing (the picked one, while building). */
  const outlined = useRef<string | null>(null);
  /** A piece as the 3D view takes it. A crowd area or walkway that is picked also gets its outline. */
  const buildingNow = useRef(false);
  const asStructure = (piece: SetupPiece) => ({ ...pieceStructure(piece, draftRef.current.theme), ...(isCrowdKind(piece.kind) && buildingNow.current && { outline: outlined.current === piece.id ? true as const : "dim" as const }) });
  /** Rebuilds one piece on the ground. If the 3D view has no tournament to put it in (it failed to load), the whole layout is built again. */
  function commit(piece: SetupPiece) {
    void engine?.tournamentEdit.commit(asStructure(piece)).then((done) => {
      if (!done) setBase((now) => ({ ...now, theme: draftRef.current.theme, pieces: draftRef.current.pieces }));
    }).catch(failed);
  }
  function rebuildNow(piece: SetupPiece) {
    const waiting = timers.current.get(piece.id); if (waiting) { clearTimeout(waiting); timers.current.delete(piece.id); }
    commit(piece);
  }
  /** Shows the change at once (slide, turn, lift) and rebuilds the piece on the ground once the slider rests. */
  function rebuildSoon(piece: SetupPiece) {
    engine?.tournamentEdit.preview(asStructure(piece));
    const waiting = timers.current.get(piece.id); if (waiting) clearTimeout(waiting);
    timers.current.set(piece.id, setTimeout(() => { timers.current.delete(piece.id); commit(piece); }, SETTLE_MS));
  }
  const putPiece = (piece: SetupPiece) => setDraft((d) => ({ ...d, pieces: d.pieces.some((p) => p.id === piece.id) ? d.pieces.map((p) => p.id === piece.id ? piece : p) : [...d.pieces, piece] }));

  function change(patch: Partial<Pick<SetupPiece, "position" | "rotationDeg" | "lift" | "size" | "lengthM" | "sponsor" | "board" | "people" | "widthM" | "crossings">>, stand?: Partial<GrandstandSpec>) {
    if (!picked) return;
    const next: SetupPiece = { ...picked, ...patch };
    next.rotationDeg = tidyRotation(next.rotationDeg); next.lift = tidyLift(next.lift);
    if (stand && picked.stand) next.stand = grandstandSpec({ ...picked.stand, ...stand });
    putPiece(next); rebuildSoon(next);
  }
  /** True when the piece went in (a course has room for it). */
  function add(piece: SetupPiece) {
    if (draft.pieces.length >= SETUP_LIMITS.pieces) { setNote({ text: `A course can hold ${SETUP_LIMITS.pieces} pieces at most. Remove one first.`, bad: true }); return false; }
    putPiece(piece); rebuildNow(piece); setPickedId(piece.id); setNote(null);
    return true;
  }
  /** A piece outside the course's drawn boundary is allowed; the note only says so. Back inside, that note goes. */
  function checkBoundary(position: Position) {
    if (outsideBoundary(view, position)) setNote({ text: BOUNDARY_NOTE, bad: false });
    else setNote((now) => now?.text === BOUNDARY_NOTE ? null : now);
  }
  // ---- Walking people: drawing a crowd area or a walkway, one click on the ground per point.
  // The Crowd slider: how much of the packed crowd is shown, to see a quiet moment (a tenth of it) or a big one. Never saved.
  const [crowd, setCrowd] = useState(10);
  useEffect(() => { engine?.tournamentEdit.crowdLevel(crowd / 100); }, [engine, crowd]);
  const [drawing, setDrawing] = useState<{ kind: "crowd_area" | "walkway"; id: string; path: Position[]; from?: SetupPiece; crossings?: number[] } | null>(null);
  const drawingRef = useRef(drawing);
  useEffect(() => { drawingRef.current = drawing; }, [drawing]);
  type Drawing = NonNullable<typeof drawing>;
  const drawnPiece = (d: Drawing): SetupPiece => ({
    id: d.id, kind: d.kind, position: pathMiddle(d.path), rotationDeg: 0, lift: 0, path: d.path,
    people: d.from?.people ?? (d.kind === "walkway" ? CROWD_DEFAULTS.walkwayPeople : CROWD_DEFAULTS.areaPeople),
    ...(d.kind === "walkway" && { widthM: d.from?.widthM ?? CROWD_DEFAULTS.widthM }),
    ...(d.crossings?.length && { crossings: tidyCrossings(d.crossings, d.path.length) }),
  });
  /** Shows the shape as it stands, with its outline and a dot on every point, from the very first click. */
  const showDrawing = (d: Drawing) => { void engine?.tournamentEdit.commit({ ...pieceStructure(drawnPiece(d), draftRef.current.theme), outline: true }).catch(failed); };
  function startDrawing(kind: "crowd_area" | "walkway") { setArmed(null); setPickedId(null); setNote(null); setDrawing({ kind, id: crypto.randomUUID(), path: [] }); }
  /** A click within 8 m of a point of another walkway lands exactly on it, so the two walkways join there. Ends win over middle points. */
  function snapToWalkway(position: Position, skipId: string): Position | null {
    const meters = Math.PI * 6371008.8 / 180, east = meters * Math.cos(position[1] * Math.PI / 180);
    let best: Position | null = null, bestScore = 8;
    for (const piece of draft.pieces) {
      if (piece.kind !== "walkway" || piece.id === skipId || !piece.path) continue;
      piece.path.forEach((p, i) => {
        const d = Math.hypot((p[0] - position[0]) * east, (p[1] - position[1]) * meters), isEnd = i === 0 || i === piece.path!.length - 1;
        const score = isEnd ? d * 0.5 : d;   // an end 8 m away beats a middle point 5 m away
        if (d <= 8 && score < bestScore) { bestScore = score; best = [p[0], p[1]]; }
      });
    }
    return best;
  }
  function addPoint(position: Position) {
    if (!drawing) return;
    if (drawing.path.length >= CROWD_LIMITS.points) { setNote({ text: `One shape can have ${CROWD_LIMITS.points} points at most. Press Finish.`, bad: true }); return; }
    const joined = drawing.kind === "walkway" ? snapToWalkway(position, drawing.id) : null;
    setNote(joined ? { text: "Joined to another walkway: people will walk from one onto the other.", bad: false } : null);
    const next = { ...drawing, path: [...drawing.path, joined ?? position] };
    setDrawing(next); showDrawing(next);
  }
  function undoPoint() {
    if (!drawing || drawing.path.length === 0) return;
    const next = { ...drawing, path: drawing.path.slice(0, -1) };
    setDrawing(next);
    if (next.path.length) showDrawing(next); else engine?.tournamentEdit.remove(next.id);
  }
  function finishDrawing() {
    if (!drawing || drawing.path.length < minPoints(drawing.kind)) return;
    const piece = drawnPiece(drawing);
    setDrawing(null);
    if (drawing.from) { putPiece(piece); setPickedId(piece.id); outlined.current = piece.id; rebuildNow(piece); }
    else if (draft.pieces.length >= SETUP_LIMITS.pieces) { engine?.tournamentEdit.remove(piece.id); setNote({ text: `A course can hold ${SETUP_LIMITS.pieces} pieces at most. Remove one first.`, bad: true }); }
    else { outlined.current = piece.id; add(piece); }
  }
  function cancelDrawing() {
    if (!drawing) return;
    // A shape that was being added to goes back to how it was saved in the layout; a new one is taken off.
    if (drawing.from) rebuildNow(drawing.from); else engine?.tournamentEdit.remove(drawing.id);
    setDrawing(null);
  }
  /** Adds points onto the end of the picked area or walkway, or (a walkway's other end) onto its start. */
  function resumeDrawing(atStart = false) {
    if (!picked || !isCrowdKind(picked.kind)) return;
    // To grow from the start the line is turned around: new points always go on the end.
    const path = atStart ? [...(picked.path ?? [])].reverse() : [...(picked.path ?? [])];
    // Turned around, part i becomes part (last - i), so the crossings stay on the same stretches of ground.
    const crossings = (picked.crossings ?? []).map((i) => atStart ? path.length - 2 - i : i);
    const d = { kind: picked.kind, id: picked.id, path, from: picked, crossings };
    setPickedId(null); setDrawing(d); showDrawing(d);
  }

  // ---- The tee and the pin of the hole being looked at: press the button, click the ground. One of each a hole.
  const [marking, setMarking] = useState<"tee_spot" | "pin_spot" | null>(null);
  const teeSet = draft.pieces.find((p) => p.kind === "tee_spot" && p.hole === hole), pinSet = draft.pieces.find((p) => p.kind === "pin_spot" && p.hole === hole);
  function placeMark(kind: "tee_spot" | "pin_spot", position: Position) {
    // A tee's two markers stand square to the way the hole plays: it faces this hole's pin (the set one, else the green).
    const toward = kind === "tee_spot" ? pinSet?.position ?? ends.find((e) => e.hole === hole)?.green : undefined;
    const meters = Math.PI * 6371008.8 / 180, east = meters * Math.cos(position[1] * Math.PI / 180);
    const rotationDeg = toward ? tidyRotation(Math.atan2((toward[0] - position[0]) * east, -(toward[1] - position[1]) * meters) * 180 / Math.PI) : 0;
    const had = kind === "tee_spot" ? teeSet : pinSet;
    const piece: SetupPiece = { id: had?.id ?? crypto.randomUUID(), kind, hole, position, rotationDeg, lift: 0 };
    if (had) { putPiece(piece); rebuildNow(piece); setPickedId(piece.id); } else add(piece);
    setMarking(null);
  }

  function place(position: Position, facingDeg: number) {
    if (drawing) { addPoint(position); return; }
    if (marking) { placeMark(marking, position); return; }
    const choice = PIECE_CHOICES.find((c) => c.key === armed);
    if (!choice) { setPickedId(null); return; }
    const made = choice.make();
    // A stand dropped on a Balata course starts in Balata's green. A cream suite stays cream. Every new piece starts
    // with no sponsor (PIECE_CHOICES); its old "brand" only matters if the sponsor is ever lost.
    if (made.stand && draft.theme === "balata") made.stand = grandstandSpec({ ...made.stand, brand: "balata", skirt: made.stand.type === "suite" || made.stand.type === "twoDeck" ? made.stand.skirt : BALATA_GREEN });
    // On the enhanced 3D a stand can sit anywhere on the course, so it starts watching the tee or green nearest it.
    if (scenery && made.kind === "grandstand") { const suggested = suggestView(ends, position); if (suggested) made.views = [suggested.view]; }
    if (add({ ...made, id: crypto.randomUUID(), position, rotationDeg: tidyRotation(facingDeg), lift: 0 })) checkBoundary(position);
    setArmed(null);
  }
  function copy() {
    if (!picked) return;
    add({ ...picked, ...(picked.stand && { stand: { ...picked.stand, seed: picked.stand.seed + 1 } }), id: crypto.randomUUID(), position: shifted(picked.position, 6, -6) });
  }
  /** An electronic leaderboard's own settings (size, panels, their sponsors, base). */
  function setBoard(patch: Partial<VideoBoardSpec>) {
    if (picked?.board) change({ board: videoBoardSpec({ ...picked.board, ...patch }) });
  }
  /** Two-deck buildings: joins another one to the picked one's right end, through a knuckle the new one can turn on. */
  function attach() {
    if (!picked?.stand || picked.stand.type !== "twoDeck") return;
    const next = grandstandSpec({ ...picked.stand, knuckle: true, seed: picked.stand.seed + 1 }), off = attachOffset(picked.stand, next, picked.rotationDeg);
    const { views: _views, ...rest } = picked; void _views;
    add({ ...rest, stand: next, id: crypto.randomUUID(), position: shifted(picked.position, off.east, off.north) });
  }
  /** Two-deck buildings with a knuckle: turns the picked one around its knuckle, so it stays joined. */
  function swing(byDeg: number) {
    if (!picked?.stand?.knuckle) return;
    const to = swingOnKnuckle(picked.stand, picked.rotationDeg, byDeg);
    change({ position: shifted(picked.position, to.east, to.north), rotationDeg: to.rotationDeg });
  }
  /** Takes one piece off the course. It is only gone for good once the layout is saved. */
  function removePiece(id: string) {
    const waiting = timers.current.get(id); if (waiting) { clearTimeout(waiting); timers.current.delete(id); }
    engine?.tournamentEdit.remove(id);
    setDraft((d) => ({ ...d, pieces: d.pieces.filter((p) => p.id !== id) }));
    setPickedId((now) => now === id ? null : now);
  }
  function remove() { if (picked) removePiece(picked.id); }
  // While building, the Delete key (or Backspace) deletes the picked piece, unless the typing is in a box or a slider.
  const removeNow = useRef(remove);
  useEffect(() => { removeNow.current = remove; });
  useEffect(() => {
    if (!building || !pickedId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const at = event.target as HTMLElement | null;
      if (at && (at.tagName === "INPUT" || at.tagName === "TEXTAREA" || at.tagName === "SELECT" || at.isContentEditable)) return;
      event.preventDefault(); removeNow.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [building, pickedId]);
  function moved(id: string, position: Position) {
    const piece = draft.pieces.find((p) => p.id === id); if (!piece) return;
    const next = { ...piece, position }; putPiece(next); rebuildNow(next); checkBoundary(position);
  }
  /** A stand's views are saved with the layout but are not drawn, so the 3D piece is left as it is. */
  function setViews(views: StandView[]) {
    if (!picked) return;
    const next: SetupPiece = { ...picked };
    if (views.length > 0) next.views = [...views].sort((a, b) => a.hole - b.hole); else delete next.views;
    putPiece(next);
  }

  // The 3D view calls these long after it was handed them, so they always go through the newest ones.
  const latest = useRef({ place, moved });
  useEffect(() => { latest.current = { place, moved }; });
  const handlers = useMemo(() => ({
    onPick: (id: string) => { if (drawingRef.current) return; setPickedId(id); setArmed(null); },
    onGround: (position: Position, facingDeg: number) => latest.current.place(position, facingDeg),
    onMove: (id: string, position: Position) => latest.current.moved(id, position),
  }), []);
  useEffect(() => { engine?.tournamentEdit.enable(building ? handlers : null); }, [engine, building, handlers]);
  // While building, fetch every sponsor's artwork once, so a piece shows its sponsor the moment it is picked.
  useEffect(() => {
    if (!building || !sponsors.length) return;
    void import("./sponsorArt").then(({ loadSponsorImage }) => { sponsors.forEach((sponsor) => void loadSponsorImage(sponsor.artUrl)); });
  }, [building, sponsors]);
  useEffect(() => { engine?.tournamentEdit.select(building ? pickedId : null); }, [engine, building, pickedId]);
  // The picked crowd area or walkway shows its gold outline; the one picked before loses it.
  const reoutline = useRef((_from: string | null, _to: string | null) => {});
  useEffect(() => {
    reoutline.current = (from, to) => {
      outlined.current = to;
      for (const id of new Set([from, to])) { const piece = id ? draftRef.current.pieces.find((p) => p.id === id) : undefined; if (piece && isCrowdKind(piece.kind)) rebuildNow(piece); }
    };
  });
  useEffect(() => {
    const to = building && !drawingRef.current ? pickedId : null, from = outlined.current;
    if (from !== to) reoutline.current(from, to);
  }, [building, pickedId]);
  // Going into Build shows every crowd area and walkway (and its crossings); leaving it hides them again.
  const showAll = useRef(() => {});
  useEffect(() => { showAll.current = () => { for (const piece of draftRef.current.pieces) if (isCrowdKind(piece.kind)) rebuildNow(piece); }; });
  useEffect(() => { buildingNow.current = building; if (engine) showAll.current(); }, [building, engine]);
  // "Shots being hit": people wait at this hole's crossings. A preview switch; the golf will drive it later.
  const [hitting, setHitting] = useState(false);
  useEffect(() => { engine?.tournamentEdit.inPlay(hitting ? [hole] : []); }, [engine, hitting, hole]);
  // Leaving Build with a shape half drawn drops it.
  const dropDrawing = useRef(cancelDrawing);
  useEffect(() => { dropDrawing.current = cancelDrawing; });
  useEffect(() => { if (!building) dropDrawing.current(); }, [building]);

  // ---- Enhanced 3D extras: the drawn shapes, and the fly back up to the whole course.
  const shapesOn = scenery && showShapes && !!tools;
  useEffect(() => {
    if (!scenery || !showShapes || !tools) return;
    let cancelled = false, shapes: DrawnShapes | null = null;
    // Loaded only when asked for, so the course kit's page does not carry it.
    void import("./drawnShapes").then(({ createDrawnShapes }) => {
      if (cancelled) return;
      shapes = createDrawnShapes(view, tools);
      tools.scene.add(shapes.group); tools.redraw();
    }).catch((error) => console.error("Drawn shapes failed", error));
    return () => {
      cancelled = true;
      if (shapes) { tools.scene.remove(shapes.group); shapes.dispose(); tools.redraw(); }
    };
  }, [scenery, showShapes, tools, view]);
  const handOverview = useRef(onOverview);
  useEffect(() => { handOverview.current = onOverview; }, [onOverview]);
  useEffect(() => {
    handOverview.current?.(scenery && tools ? () => tools.overview() : null);
    return () => handOverview.current?.(null);
  }, [scenery, tools]);

  // ---- Unsaved work.
  useEffect(() => { onDraft?.(dirty ? draft : null); }, [onDraft, dirty, draft]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function switchOn(next: boolean) {
    if (next) rebase(); else { setBuilding(false); setPickedId(null); setArmed(null); }
    setOn(next);
  }
  function build(next: boolean) {
    if (next && !shown) rebase();
    if (next) setOn(true); else { setPickedId(null); setArmed(null); }
    setBuilding(next);
  }
  function look(theme: SetupTheme) { setDraft((d) => ({ ...d, theme })); rebase(draft.pieces, theme); }
  function throwAway() {
    timers.current.forEach(clearTimeout); timers.current.clear();
    setDraft(stored); rebase(stored.pieces, stored.theme); setPickedId(null); setArmed(null); setNote(null);
  }
  async function saveNow() {
    // A layout with no name is saved under the course's name, so Save never stops to ask for one.
    const name = draft.name.trim() || view.name.trim().slice(0, SETUP_LIMITS.name) || "Tournament layout";
    setBusy(true); setNote(null);
    try {
      const result = await save({ name, theme: draft.theme, official: draft.official, show: draft.show, pieces: draft.pieces, expectedVersion: stored.version });
      setStored(result); setDraft(result); setNote({ text: `Saved. ${result.pieces.length === 1 ? "1 piece" : `${result.pieces.length} pieces`} on this course.`, bad: false });
    } catch (error) {
      setNote({ text: error instanceof Error ? error.message : "Could not save. Try again.", bad: true });
    } finally { setBusy(false); }
  }

  const stand = picked?.stand, limit = STAND_LIMITS;
  // The picked piece's Sponsor choice. A piece saved before sponsor spots shows what it shows today; a sponsor that has
  // been removed from the list shows as None, the way it is drawn.
  const sponsorChoices = picked ? sponsorOptions(picked.kind, sponsors) : [];
  const shownSponsor = picked ? pieceSponsor(picked, draft.theme) : "none";
  const sponsorNow = sponsorChoices.some((o) => o.value === shownSponsor) ? shownSponsor : "none";
  return <div className={s.studio} data-testid="tournament-studio" data-pieces={draft.pieces.length} data-dirty={dirty} data-version={stored.version}>
    <div className={s.bar}>
      <button role="switch" aria-checked={shown} onClick={() => switchOn(!shown)}>Tournament <span>{shown ? "On" : "Off"}</span></button>
      <button aria-pressed={building} onClick={() => build(!building)}>{building ? "Done building" : "Build"}</button>
      {shown && <button aria-pressed={hitting} onClick={() => setHitting((on) => !on)}>Shots being hit {hitting ? "on" : "off"}</button>}
      {shown && <label className={s.crowdLevel}>Crowd
        <input type="range" aria-label="Crowd level" min={0} max={100} step={5} value={crowd} onChange={(e) => setCrowd(Number(e.target.value))} />
        <b>{crowd === 0 ? "Empty" : crowd <= 15 ? "Quiet" : crowd <= 45 ? "Steady" : crowd <= 80 ? "Busy" : "Packed"}</b>
      </label>}
      {building && <button className={s.barSave} disabled={!dirty || busy} onClick={() => void saveNow()}>{busy ? "Saving" : dirty ? "Save layout" : "Saved"}</button>}
      {building && picked && <button className={s.barDelete} disabled={busy} onClick={remove}>Delete this piece</button>}
      {building && note && <span className={s.barNote} data-bad={note.bad} role={note.bad ? "alert" : "status"}>{note.text}</span>}
      <span className={s.status} data-dirty={dirty} role="status">{dirty ? "Unsaved changes" : stored.version > 0 ? `${stored.name}${stored.official ? ", official course" : ""}` : "No tournament layout saved yet"}</span>
    </div>
    <div className={s.body} data-building={building}>
      <div className={s.stage}>
        {model.kind === "scenery"
          ? <SceneryStage folder={model.folder} view={view} hole={hole} tournament={sceneryTournament} puttTest={puttTest && !building} puttReplay={puttReplay} onStage={onStage} onTools={setTools} />
          : <CourseScene view={view} hole={hole} tournament={kitTournament} terrain={terrain} puttTest={puttTest && !building} puttReplay={puttReplay} onRenderer={onStage} />}
        {shapesOn && <ul className={s.legend} aria-label="Drawn shapes">
          {SHAPE_LEGEND.map((row) => <li key={row.kind}><span style={{ background: row.color }} />{row.label}</li>)}
        </ul>}
      </div>
      {building && <aside className={s.panel} aria-label="Tournament build">
        <fieldset disabled={busy}>
          <section className={s.section}>
            <h3>Add a piece</h3>
            <p>{armed ? "Now click the ground where it should go." : "Pick a piece, then click the ground."}</p>
            <div className={s.choices}>{PIECE_CHOICES.map((c) => <button key={c.key} aria-pressed={armed === c.key} onClick={() => { setArmed(armed === c.key ? null : c.key); setPickedId(null); }}>{c.label}</button>)}</div>
          </section>

          <section className={s.section}>
            <h3>Tee and pin, hole {hole}</h3>
            <p>{marking ? `Now click the ground where hole ${hole}'s ${marking === "pin_spot" ? "pin" : "tee"} goes.` : "Where this hole is played from and where its hole is cut. The graphics use them. Drag one to move it."}</p>
            <div className={s.choices}>
              <button aria-pressed={marking === "tee_spot"} onClick={() => { setMarking(marking === "tee_spot" ? null : "tee_spot"); setArmed(null); }}>{teeSet ? "Move the tee" : "Set the tee"}</button>
              <button aria-pressed={marking === "pin_spot"} onClick={() => { setMarking(marking === "pin_spot" ? null : "pin_spot"); setArmed(null); }}>{pinSet ? "Move the pin" : "Set the pin"}</button>
            </div>
            <p>{teeSet ? "Tee set." : "Tee: where the hole's line starts."} {pinSet ? "Pin set." : "Pin: the middle of the green."}</p>
          </section>

          <section className={s.section}>
            <h3>People</h3>
            {!drawing ? <>
              <p>Draw where people may be. They stand inside a crowd area and stroll along a walkway, and never go anywhere else. Click on another walkway while drawing one and the two join.</p>
              <div className={s.choices}>
                <button onClick={() => startDrawing("crowd_area")}>Draw a crowd area</button>
                <button onClick={() => startDrawing("walkway")}>Draw a walkway</button>
              </div>
            </> : <>
              <p>{drawing.kind === "walkway" ? "Walkway" : "Crowd area"}: click the ground to add points, then press Finish. {drawing.path.length === 1 ? "1 point" : `${drawing.path.length} points`} so far{drawing.path.length < minPoints(drawing.kind) ? ` (it needs ${minPoints(drawing.kind)})` : ""}.</p>
              <div className={s.choices}>
                <button aria-pressed={drawing.path.length >= minPoints(drawing.kind)} disabled={drawing.path.length < minPoints(drawing.kind)} onClick={finishDrawing}>Finish</button>
                <button disabled={drawing.path.length === 0} onClick={undoPoint}>Undo last point</button>
                <button onClick={cancelDrawing}>Cancel</button>
              </div>
            </>}
          </section>

          <section className={s.section}>
            <h3>{picked ? KIND_NAMES[picked.kind] : "Picked piece"}</h3>
            {!picked && <p>Click a piece on the course to change it. Drag it to move it.</p>}
            {picked && <>
              {isCrowdKind(picked.kind) && <>
                {picked.kind === "walkway"
                  ? <Slider label="How busy" value={picked.people ?? 0} min={0} max={CROWD_LIMITS.people} step={5} show={`${perHundredYards(picked.people ?? 0)} per 100 yards quiet, ${Math.round(perHundredYards(picked.people ?? 0) * PACKED_TIMES)} packed`} set={(v) => change({ people: v })} />
                  : <Slider label="People" value={picked.people ?? 0} min={0} max={CROWD_LIMITS.people} step={5} show={`${picked.people ?? 0} quiet, ${(picked.people ?? 0) * PACKED_TIMES} packed`} set={(v) => change({ people: v })} />}
                {picked.kind === "walkway" && <Slider label="Width each side" value={picked.widthM ?? CROWD_DEFAULTS.widthM} min={CROWD_LIMITS.widthM[0]} max={CROWD_LIMITS.widthM[1]} step={.05} show={`${((picked.widthM ?? CROWD_DEFAULTS.widthM) / .9144).toFixed(1)} yards`} set={(v) => change({ widthM: v })} />}
                {picked.kind === "walkway"
                  ? <div className={s.turn}><button onClick={() => resumeDrawing(true)}>Extend from the start</button><button onClick={() => resumeDrawing(false)}>Extend from the end</button></div>
                  : <div className={s.turn}><button onClick={() => resumeDrawing(false)}>Add more points</button></div>}
                {picked.kind === "walkway" && (picked.path?.length ?? 0) >= 2 && <div className={s.watches}>
                  <h4>Crossings</h4>
                  <p>Tick the parts that cross a hole (shown in red). People use them to get across, but wait while shots are being hit there.</p>
                  <ul>{partLengths(picked.path ?? []).map((meters, i) => <li key={i}><label><input type="checkbox" checked={picked.crossings?.includes(i) ?? false}
                    onChange={(e) => change({ crossings: tidyCrossings(e.target.checked ? [...(picked.crossings ?? []), i] : (picked.crossings ?? []).filter((n) => n !== i), picked.path?.length ?? 0) })} />Part {i + 1}, {Math.round(meters / .9144)} yards</label></li>)}</ul>
                </div>}
                <p>{picked.path?.length ?? 0} points. People stay inside the gold outline.{picked.kind === "walkway" ? " The two big dots are its ends: extend from one and click on another walkway to join them. A walkway can run the whole property; on a hole, only the people near that hole are drawn." : ""} At most {CROWD_LIMITS.budget.toLocaleString("en-US")} people on the ground are drawn at once.</p>
              </>}
              {!isCrowdKind(picked.kind) && <>
              <Slider label="Turn" value={Math.round(picked.rotationDeg)} min={0} max={359} step={1} show={`${Math.round(picked.rotationDeg)} degrees`} set={(v) => change({ rotationDeg: v })} />
              <div className={s.turn}>
                <button onClick={() => change({ rotationDeg: picked.rotationDeg - 15 })}>Turn left 15</button>
                <button onClick={() => change({ rotationDeg: picked.rotationDeg + 15 })}>Turn right 15</button>
              </div>
              <Slider label="Up or down" value={picked.lift} min={SETUP_LIMITS.lift[0]} max={SETUP_LIMITS.lift[1]} step={.05} show={liftWords(picked.lift)} set={(v) => change({ lift: v })} />
              <div className={s.nudge} role="group" aria-label="Nudge half a meter. Up is north.">
                <button aria-label="Nudge north" onClick={() => change({ position: shifted(picked.position, 0, .5) })}>↑</button>
                <button aria-label="Nudge south" onClick={() => change({ position: shifted(picked.position, 0, -.5) })}>↓</button>
                <button aria-label="Nudge west" onClick={() => change({ position: shifted(picked.position, -.5, 0) })}>←</button>
                <button aria-label="Nudge east" onClick={() => change({ position: shifted(picked.position, .5, 0) })}>→</button>
              </div>
              </>}
              {sponsorChoices.length > 0 && <label className={s.row}><span>Sponsor</span><select aria-label="Sponsor" value={sponsorNow} onChange={(e) => change({ sponsor: e.target.value as SponsorChoice })}>
                {sponsorChoices.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}
              {picked.board && (() => {
                const board = picked.board, panelSponsors = sponsorOptions("leaderboard", sponsors), set = setBoard;
                return <>
                  <Slider label="Whole size" value={board.scale} min={VIDEO_BOARD_LIMITS.scale.min} max={VIDEO_BOARD_LIMITS.scale.max} step={.05} show={`${Math.round(board.scale * 100)}%`} set={(v) => set({ scale: v })} />
                  <div className={s.checks}>
                    <label><input type="checkbox" checked={board.leftPanel} onChange={(e) => set({ leftPanel: e.target.checked })} />Left panel</label>
                    <label><input type="checkbox" checked={board.rightPanel} onChange={(e) => set({ rightPanel: e.target.checked })} />Right panel</label>
                    <label><input type="checkbox" checked={board.base} onChange={(e) => set({ base: e.target.checked })} />Skirted base</label>
                  </div>
                  {board.leftPanel && <label className={s.row}><span>Left panel sponsor</span><select aria-label="Left panel sponsor" value={panelSponsors.some((o) => o.value === board.leftSponsor) ? board.leftSponsor : "none"} onChange={(e) => set({ leftSponsor: e.target.value })}>
                    {panelSponsors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}
                  {board.rightPanel && <label className={s.row}><span>Right panel sponsor</span><select aria-label="Right panel sponsor" value={panelSponsors.some((o) => o.value === board.rightSponsor) ? board.rightSponsor : "none"} onChange={(e) => set({ rightSponsor: e.target.value })}>
                    {panelSponsors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}
                </>;
              })()}
              {stand && <>
                <label className={s.row}><span>Kind</span><select aria-label="Kind" value={stand.type} onChange={(e) => change({}, grandstandSpec({ type: e.target.value as StandType, widthM: stand.widthM, rows: stand.rows, curveDeg: stand.curveDeg, brand: stand.brand, crowd: stand.crowd, scale: stand.scale, seed: stand.seed }))}>
                  <option value="bleacher">Bleacher</option><option value="pavilion">Pavilion</option><option value="suite">Suite</option><option value="marquee">Marquee</option><option value="twoDeck">Two-deck hospitality</option></select></label>
                <Slider label="Length" value={stand.widthM} min={limit.widthM[0]} max={limit.widthM[1]} step={1} show={`${Math.round(stand.widthM)} m`} set={(v) => change({}, { widthM: v })} />
                {stand.type === "twoDeck" && <>
                  <div className={s.turn}>
                    <button onClick={attach}>Add attachment</button>
                    <button aria-pressed={stand.knuckle} onClick={() => change({}, { knuckle: !stand.knuckle })}>Knuckle {stand.knuckle ? "on" : "off"}</button>
                  </div>
                  {stand.knuckle && <div className={s.turn}>
                    <button onClick={() => swing(-15)}>Swing left 15</button>
                    <button onClick={() => swing(15)}>Swing right 15</button>
                  </div>}
                </>}
                {stand.type !== "suite" && stand.type !== "twoDeck" && <Slider label="Rows of seats" value={stand.rows} min={limit.rows[0]} max={limit.rows[1]} step={1} show={String(stand.rows)} set={(v) => change({}, { rows: v })} />}
                <Slider label="Bend around the green" value={Math.round(stand.curveDeg)} min={0} max={limit.curveDeg[1]} step={5} show={stand.curveDeg ? `${Math.round(stand.curveDeg)} degrees` : "Straight"} set={(v) => change({}, { curveDeg: v })} />
                <Slider label="Whole size" value={stand.scale} min={limit.scale[0]} max={limit.scale[1]} step={.05} show={`${Math.round(stand.scale * 100)}%`} set={(v) => change({}, { scale: v })} />
                <Slider label="Crowd" value={stand.crowd} min={0} max={1} step={.05} show={`${Math.round(stand.crowd * 100)}% full`} set={(v) => change({}, { crowd: v })} />
                <label className={s.row}><span>Wall color</span><select aria-label="Wall color" value={stand.skirt.toLowerCase()} onChange={(e) => change({}, { skirt: e.target.value })}>
                  {WALLS.map(([name, hex]) => <option key={hex} value={hex}>{name}</option>)}</select></label>
                <div className={s.checks}>
                  {stand.type === "bleacher" && <label><input type="checkbox" checked={stand.roof} onChange={(e) => change({}, { roof: e.target.checked })} />Roof</label>}
                  <label><input type="checkbox" checked={stand.flags} onChange={(e) => change({}, { flags: e.target.checked })} />Flags</label>
                  <label><input type="checkbox" checked={stand.stairs} onChange={(e) => change({}, { stairs: e.target.checked })} />Stairs</label>
                </div>
                <Watches views={picked.views ?? []} holes={view.holes.map((h) => h.number)} hole={addHole} look={addLook} setHole={setAddHole} setLook={setAddLook} set={setViews} />
              </>}
              <div className={s.actions}>{!isCrowdKind(picked.kind) && <button onClick={copy}>Copy</button>}<button className={s.remove} onClick={remove}>Remove</button></div>
            </>}
          </section>

          <section className={s.section}>
            <h3>Pieces on this course</h3>
            {draft.pieces.length === 0 ? <p>Nothing placed yet.</p> : <ul className={s.pieces}>
              {draft.pieces.map((p, i) => <li key={p.id} data-picked={p.id === pickedId}>
                <button className={s.pieceName} aria-pressed={p.id === pickedId} onClick={() => { setPickedId(p.id); setArmed(null); }}>{i + 1}. {pieceLabel(p)}</button>
                <button className={s.remove} aria-label={`Delete ${pieceLabel(p)} ${i + 1}`} onClick={() => removePiece(p.id)}>Delete</button>
              </li>)}
            </ul>}
            <p>Click a name to pick that piece. Delete takes it off the course; press Save layout to keep the change, or Throw away changes to bring it back.</p>
          </section>

          <section className={s.section}>
            <h3>This layout</h3>
            <label className={s.row}><span>Name</span><input type="text" aria-label="Layout name" maxLength={SETUP_LIMITS.name} value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} /></label>
            <label className={s.row}><span>Look</span><select aria-label="Look" value={draft.theme} onChange={(e) => look(e.target.value as SetupTheme)}><option value="maroonMasters">Maroon Masters</option><option value="balata">Balata</option></select></label>
            <div className={s.checks}>
              <label><input type="checkbox" checked={draft.official} onChange={(e) => setDraft((d) => ({ ...d, official: e.target.checked }))} />Official course</label>
              <label><input type="checkbox" checked={draft.show} onChange={(e) => setDraft((d) => ({ ...d, show: e.target.checked }))} />Show by default</label>
            </div>
            <p>{draft.pieces.length === 1 ? "1 piece" : `${draft.pieces.length} pieces`} on this course{scenery ? "." : `, ${nearCount} near hole ${hole}.`}</p>
          </section>

          <section className={`${s.section} ${s.save}`}>
            {note && <div className={s.note} data-bad={note.bad} role={note.bad ? "alert" : "status"}>{note.text}</div>}
            <button className={s.saveButton} disabled={!dirty} onClick={() => void saveNow()}>{busy ? "Saving" : "Save layout"}</button>
            <button className={s.resetButton} disabled={!dirty} onClick={throwAway}>Throw away changes</button>
          </section>
        </fieldset>
      </aside>}
    </div>
  </div>;
}

/**
 * Which holes a grandstand watches, and what it looks at on each: one row per hole, then "Add a hole" for the holes
 * it does not watch yet. The hole and look picked for adding are kept by the panel, so they survive a re-render.
 */
function Watches({ views, holes, hole, look, setHole, setLook, set }: {
  views: StandView[]; holes: number[]; hole: number | null; look: LookAt;
  setHole: (hole: number) => void; setLook: (look: LookAt) => void; set: (views: StandView[]) => void;
}) {
  const free = holes.filter((n) => !views.some((v) => v.hole === n));
  // The hole picked for adding, or the first free one when that hole is now watched (or none was picked yet).
  const adding = hole !== null && free.includes(hole) ? hole : free[0];
  return <div className={s.watches}>
    <h4>Watches</h4>
    {views.length === 0 ? <p>Not watched from any hole yet.</p> : <ul>
      {views.map((v) => <li key={v.hole}><span>{viewWords(v)}</span><button aria-label={`Remove ${viewWords(v)}`} onClick={() => set(views.filter((w) => w.hole !== v.hole))}>Remove</button></li>)}
    </ul>}
    <div className={s.addView} role="group" aria-label="Add a hole">
      <span>Add a hole</span>
      <select aria-label="Hole to watch" value={adding ?? ""} disabled={adding === undefined} onChange={(e) => setHole(Number(e.target.value))}>
        {free.map((n) => <option key={n} value={n}>Hole {n}</option>)}
      </select>
      <select aria-label="Looks at" value={look} onChange={(e) => setLook(e.target.value as LookAt)}>
        {LOOK_ATS.map((l) => <option key={l} value={l}>{LOOK_NAMES[l]}</option>)}
      </select>
      <button disabled={adding === undefined} onClick={() => { if (adding !== undefined) set([...views, { hole: adding, lookAt: look }]); }}>Add</button>
    </div>
  </div>;
}

function Slider({ label, value, min, max, step, show, set }: { label: string; value: number; min: number; max: number; step: number; show: string; set: (value: number) => void }) {
  return <label className={s.row}>
    <span>{label}<b>{show}</b></span>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
  </label>;
}
