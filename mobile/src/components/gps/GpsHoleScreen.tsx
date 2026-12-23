import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { holeCardFromShots, type HoleCard } from "@/lib/platform/golfGps/shots/card";
import { guessApexFeet, type Club } from "@/lib/platform/golfGps/shots/flight";
import { detailsAllowed, holeStep, liveDistance, moveAllowed, needsDetails, PENALTY_CHOICES, penaltyAllowed, startHole, type HoleAction, type HoleFlow, type PenaltyChoice } from "@/lib/platform/golfGps/shots/flow";
import { defaultMarkerSpots, markersForHole } from "@/lib/platform/golfGps/shots/markers";
import { gpsStrokes, isWholeScore, pinDistance, shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { GpsHole3dLayout, type Panel3d } from "~/components/gps/GpsHole3dLayout.tsx";
import { course3dFolderNow, Hole3dView, useMyPoint } from "~/components/gps/Hole3dView.tsx";
import { HoleMap } from "~/components/gps/HoleMap.tsx";
import { HoleRundown } from "~/components/gps/HoleRundown.tsx";
import { ShotDetailsSheet, type ShotDetails } from "~/components/gps/ShotDetailsSheet.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { isClub, loadClubMemory, saveClubMemory, settingsForClub, withClubSettings, type ClubSettings } from "~/lib/clubSettings.ts";
import { movedShotDistance } from "~/lib/gpsCard.ts";
import { buildScoreState, type ScoreMessage } from "~/lib/scoreView.ts";
import type { useGpsRound } from "~/lib/useGpsRound.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

const NO_FEATURES: CourseMapFeature[] = [];
const MAP_NOT_READY = "This hole's map isn't ready. Use Manual Score.";
const MOVE_REFUSED = "To change a penalty, tap Undo and drop the shot again.";
const MOVE_UNDER_RUNDOWN = "Tap Keep Editing to move a shot.";
/** The panel under the map never changes height, so the map keeps one size in every state. */
const PANEL_BODY = 236;
const HEADER = 64;

const QUESTION = { putting: "Putting?", holed_out: "Holed Out?", penalty_area: "Penalty Area", out_of_bounds: "Out of Bounds", penalty: "Penalty" } as const;
const CHOICE_LABEL: Record<PenaltyChoice, string> = { drop: "Drop", stroke_and_distance: "Stroke and Distance", play: "Play Shot", cancel: "Cancel" };

type Setting = { kind: "tee" | "pin"; point: GolfCoordinate | null; moving: boolean };
const distanceText = (d: { value: number; unit: "yd" | "ft" }) => `${d.value} ${d.unit}`;
/** The same spot as the same object, so the map never re-fits just because a new copy of a point came in. */
function useSamePoint(point: GolfCoordinate | null): GolfCoordinate | null {
  const lat = point?.lat, lng = point?.lng;
  return useMemo(() => (lat === undefined || lng === undefined ? null : { lat, lng }), [lat, lng]);
}

/**
 * GPS scoring for one hole of a Play round (spec 5.2 to 5.6), full screen over the scorecard: set tee, set pin, drag
 * each shot onto the map, answer the questions, confirm the rundown. `hole` is the hole number (1 to 18). Every shot
 * decision is the hole flow's (`flow.ts`); this screen only sends it actions and draws the result. Shots dropped on a
 * hole that isn't submitted stay in memory while the round screen is open (closing keeps them).
 */
export function GpsHoleScreen({ visible, hole, par, gps, partnerName, partnerStrokes, onPartnerStrokes, onSubmitHole, onManualScore, onClose }: {
  visible: boolean; hole: number; par: number; gps: ReturnType<typeof useGpsRound>;
  partnerName?: string; partnerStrokes?: number | null; onPartnerStrokes?(strokes: number | null): void;
  onSubmitHole(hole: HoleShots, card: HoleCard): void; onManualScore(): void; onClose(): void;
}) {
  const { state, saveMarker, saveDraft, draftFor } = gps;
  const insets = useSafeAreaInsets();
  const ready = state.status === "ready" ? state : null;
  const courseHole = ready?.course.holes.find((h) => h.number === hole) ?? null;
  // The course's own array: the same object on every render, so the map keeps its frame.
  const features = courseHole?.features ?? NO_FEATURES;
  const saved = ready?.holes.find((h) => h.hole === hole) ?? null;
  const markers = ready ? markersForHole(ready.markers, hole) : { tee: null, pin: null };
  const defaults = useMemo(() => defaultMarkerSpots(features), [features]);

  const [flow, setFlowState] = useState<HoleFlow | null>(null);
  const flowRef = useRef<HoleFlow | null>(null);
  const holeRef = useRef(hole);
  holeRef.current = hole;
  const [setting, setSetting] = useState<Setting | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [drag, setDrag] = useState<{ point: GolfCoordinate; label: string } | null>(null);
  const movingIndex = useRef<number | null>(null);
  // Shot details (design .superpowers/sdd/gps-replay/design.md): the sheet is open for this shot index (null = closed).
  // `offered` = the shots the sheet has opened for by itself on this hole, so Skip never brings it back; Undo of a shot
  // forgets it. Shots already there when a hole opens count as offered (a restored draft never pops the sheet).
  const [detailsFor, setDetailsFor] = useState<number | null>(null);
  const offered = useRef(new Set<number>());
  const [clubMemory, setClubMemory] = useState<ClubSettings>({});
  const lastClub = useRef<Club | null>(null);
  useEffect(() => {
    let live = true;
    void loadClubMemory().then((m) => { if (!live) return; setClubMemory(m.settings); lastClub.current = m.lastClub; });
    return () => { live = false; };
  }, []);

  // The 3D hole from above (design 2026-12-19), when the course has 3D holes and this hole's page hasn't failed.
  // Decided once when a hole opens (the list of 3D courses not known yet = the flat map), never switched mid-hole except
  // to fall back. Everything below is only read by the 3D layout; the flat map never sees it.
  const decision = useRef<{ hole: number; folder: string | null } | null>(null);
  if (!visible || !ready) decision.current = null;
  else if (decision.current?.hole !== hole) decision.current = { hole, folder: course3dFolderNow(ready.course.ref) };
  const folder = decision.current?.folder ?? null;
  const [failed3d, setFailed3d] = useState<number[]>([]);
  const pinPoint = useRef<GolfCoordinate | null>(null); // the pin's last reported spot since its last reset
  // Where the pin was last let go since its last reset (null = not placed). Sent as `pin.at`, so a page that restarts
  // shows the pin where Submit Shot would save it.
  const [placedAt, setPlacedAt] = useState<GolfCoordinate | null>(null);
  const placed = placedAt !== null;
  const [pinReset, setPinReset] = useState(0);
  const [pinLabel, setPinLabel] = useState<string | null>(null);
  const [dotLabel, setDotLabel] = useState<string | null>(null);
  const [view, setView] = useState<"hole" | "green">("hole");
  const [viewReset, setViewReset] = useState(0);
  const [inset, setInset] = useState({ top: 0, bottom: 0 });
  const [resend, setResend] = useState(0);
  const resetPin = () => { pinPoint.current = null; setPlacedAt(null); setPinLabel(null); setPinReset((n) => n + 1); };
  const showView = (next: "hole" | "green") => { setView(next); setViewReset((n) => n + 1); };
  const on3dHole = !!folder && !failed3d.includes(hole);
  const me = useMyPoint(visible && on3dHole);

  /** Show a hole's flow without keeping it as a draft (nothing dropped yet, or straight from the saved shots). */
  const show = (next: HoleFlow | null) => { flowRef.current = next; setFlowState(next); };
  /** A hole opening: its shots so far never open the shot details sheet by themselves. */
  const showOpened = (next: HoleFlow | null) => { show(next); offered.current = new Set((next?.hole.shots ?? []).map((_, i) => i)); };
  /** A change the player made: its hole is kept on the phone as a draft (never sent) until Submit Hole. */
  const setFlow = (next: HoleFlow) => {
    const before = flowRef.current?.hole;
    show(next);
    if (next.hole !== before) saveDraft(next.hole);
  };
  const act = (action: HoleAction) => {
    const before = flowRef.current;
    if (!before) return;
    const after = holeStep(before, action, features);
    setFlow(after);
    offerDetails(after);
    // The 3D pin: putting zooms to the green; a question keeps the pin where it is (Cancel leaves it placed);
    // a shot added or a drop spot placed puts a fresh pin at home.
    if (after === before) return;
    if (!before.onGreen && after.onGreen) showView("green");
    if (after.prompt) {
      // A question about the submitted spot: the pin sits on that spot (still placed, so Cancel keeps Submit Shot on).
      if (!before.prompt && "point" in after.prompt) { pinPoint.current = after.prompt.point; setPlacedAt(after.prompt.point); setPinReset((n) => n + 1); }
      return;
    }
    if (after.hole.shots.length > before.hole.shots.length || (action.type === "drop" && before.placingDrop)) resetPin();
  };

  /**
   * After a change with no question open, the newest shot opens the shot details sheet once (a putt or a lost ball never
   * does). A penalty shot waits until its drop spot is placed.
   */
  function offerDetails(after: HoleFlow) {
    const count = after.hole.shots.length;
    for (const i of [...offered.current]) if (i >= count) offered.current.delete(i);
    const newest = count - 1;
    if (after.prompt || after.placingDrop || newest < 0 || offered.current.has(newest) || !needsDetails(after.hole, newest)) return;
    offered.current.add(newest);
    setDetailsFor(newest);
  }
  function saveDetails(details: ShotDetails) {
    const index = detailsFor;
    setDetailsFor(null);
    if (index === null) return;
    act({ type: "details", index, club: details.club, apexFeet: details.apexFeet, curve: details.curve });
    const next = withClubSettings(clubMemory, details.club, { apexFeet: details.apexFeet, curve: details.curve });
    setClubMemory(next);
    lastClub.current = details.club;
    void saveClubMemory(next, details.club);
  }

  // A new hole (or the round becoming ready): its draft, else its saved shots, else its markers, else set them.
  const isReady = ready !== null;
  useEffect(() => {
    if (!isReady) return;
    setNote(null);
    setDrag(null);
    setSaving(false);
    resetPin();
    setDotLabel(null);
    setDetailsFor(null);
    showView("hole");
    // Draft first (played since the last Submit Hole, even before an app restart), then saved shots, then markers.
    const draft = draftFor(hole);
    if (draft) { showOpened(startHole(hole, draft.tee, draft.pin, draft)); setSetting(null); return; }
    if (saved) { showOpened(startHole(hole, saved.tee, saved.pin, saved)); setSetting(null); return; }
    if (markers.tee && markers.pin) { showOpened(startHole(hole, markers.tee.point, markers.pin.point)); setSetting(null); return; }
    showOpened(null);
    setSetting({ kind: markers.tee ? "pin" : "tee", point: null, moving: false });
    // Only when the hole changes: later updates to the round must not restart a hole being played.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hole, isReady]);

  // Markers that arrive from the download while setting them for the first time: skip what is already saved.
  const teeId = markers.tee?.id ?? null, pinId = markers.pin?.id ?? null;
  useEffect(() => {
    if (flowRef.current || !setting || setting.moving || saving) return;
    if (markers.tee && markers.pin) { show(startHole(hole, markers.tee.point, markers.pin.point)); setSetting(null); }
    else if (markers.tee && setting.kind === "tee" && !setting.point) setSetting({ kind: "pin", point: null, moving: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teeId, pinId]);

  // The 3D pin starts over whenever a marker starts or stops being set (at the marker's spot, or at home for shots).
  const settingKey = setting ? `${setting.kind}:${setting.moving}` : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { resetPin(); }, [settingKey]);

  // What the map is framed on. While setting a marker: the saved marker, else the default spot (a moved marker keeps
  // the hole's own spots). The marker being dragged only changes `marker.point`, never these.
  const baseTee = setting?.moving && flow ? flow.hole.tee : flow && !setting ? flow.hole.tee : markers.tee?.point ?? defaults.tee;
  const basePin = setting?.moving && flow ? flow.hole.pin : flow && !setting ? flow.hole.pin : markers.pin?.point ?? defaults.pin;
  const frameTee = useSamePoint(baseTee);
  const framePin = useSamePoint(basePin);
  const markerPoint = setting ? setting.point ?? (setting.kind === "tee" ? frameTee : framePin) : null;

  async function saveSpot() {
    if (!setting || !markerPoint || saving) return;
    const forHole = hole, { kind, moving } = setting;
    setSaving(true);
    setNote(null);
    const result = await saveMarker(forHole, kind, markerPoint);
    if (holeRef.current !== forHole) return;
    setSaving(false);
    if (!result.ok) { setNote(result.message); return; }
    setNote(kind === "tee" ? "Tee Saved" : "Pin Saved");
    const current = flowRef.current;
    if (moving && current) {
      // The dots stay where they are; only the distances change (spec 5.2).
      setFlow({ ...current, hole: { ...current.hole, [kind]: result.marker.point } });
      setSetting(null);
    } else if (kind === "tee") {
      setSetting({ kind: "pin", point: null, moving: false });
    } else if (frameTee) {
      show(startHole(forHole, markers.tee?.point ?? frameTee, result.marker.point));
      setSetting(null);
    }
  }

  const confirmMove = (kind: "tee" | "pin") => Alert.alert("Are you sure?", undefined, [
    { text: "Cancel", style: "cancel" },
    { text: kind === "tee" ? "Move tee" : "Move pin", onPress: () => { setNote(null); setSetting({ kind, point: null, moving: true }); } },
  ]);

  function onDragStart(_point: GolfCoordinate, nearDotKey: string | null) {
    movingIndex.current = nearDotKey ? Number(nearDotKey.slice("shot-".length)) : null;
    setNote(null);
  }
  function onDrag(point: GolfCoordinate) {
    const current = flowRef.current;
    if (setting || !current) return;
    // Moving a dot: that shot's own distance (feet only for a putt); otherwise the next shot's.
    const index = movingIndex.current;
    const distance = index !== null ? movedShotDistance(current.hole, index, point) : liveDistance(current, point, features);
    setDrag({ point, label: distanceText(distance) });
  }
  function onDrop(point: GolfCoordinate) {
    setDrag(null);
    if (setting) { setSetting({ ...setting, point }); return; }
    const current = flowRef.current;
    const index = movingIndex.current;
    movingIndex.current = null;
    if (!current) return;
    if (index === null) { act({ type: "drop", point }); return; }
    const shot = current.hole.shots[index];
    if (!moveAllowed(current, index, point, features)) {
      if (shot?.end && !shot.holed && !current.prompt) setNote(current.done ? MOVE_UNDER_RUNDOWN : MOVE_REFUSED);
      return;
    }
    act({ type: "move", index, point });
  }

  /** What the 3D page reported: the pin's spot, a dropped dot moved, or the flag tapped. */
  function on3dMessage(m: ScoreMessage) {
    const current = flowRef.current;
    if (m.t === "pin") {
      // While a question is open the pin can't move: on letting go it goes back to the asked-about spot.
      if (current?.prompt) { if (!m.moving) setPinReset((n) => n + 1); return; }
      pinPoint.current = m.point;
      if (!m.moving) setPlacedAt(m.point);
      if (setting) { if (!m.moving) setSetting({ ...setting, point: m.point }); return; }
      if (current) setPinLabel(distanceText(liveDistance(current, m.point, features)));
      return;
    }
    if (setting || !current) return;
    if (m.t === "flag") { setNote(null); act({ type: "tap_pin" }); return; }
    if (m.t !== "dot") return;
    if (m.moving) { setNote(null); setDotLabel(distanceText(movedShotDistance(current.hole, m.key, m.point))); return; }
    setDotLabel(null);
    if (moveAllowed(current, m.key, m.point, features)) { act({ type: "move", index: m.key, point: m.point }); return; }
    const shot = current.hole.shots[m.key];
    if (shot?.end && !shot.holed && !current.prompt) setNote(current.done ? MOVE_UNDER_RUNDOWN : MOVE_REFUSED);
    setResend((n) => n + 1); // the dot snaps back
  }
  function submitShot() {
    const point = pinPoint.current;
    if (!placed || !point) return;
    setNote(null);
    act({ type: "drop", point });
  }

  function submit(card: HoleCard, partner: number | null) {
    const current = flowRef.current;
    if (!current) return;
    let shots = current.hole;
    if (shots.ending === "picked_up") shots = holeStep(current, { type: "typed_strokes", strokes: card.strokes }, features).hole;
    const final: HoleShots = { ...shots };
    delete final.manual;
    // A score corrected away from the dots: the dots are kept, but the hole counts as typed (spec 5.7).
    if (final.ending !== "picked_up" && card.strokes !== gpsStrokes(final)) final.manual = true;
    if (partnerName && onPartnerStrokes && partner !== (partnerStrokes ?? null)) onPartnerStrokes(partner);
    onSubmitHole(final, card);
  }

  if (!ready) return null;

  const prompt = flow?.prompt ?? null;
  const promptPoint = prompt && "point" in prompt ? prompt.point : null;
  const mapReady = courseHole !== null && frameTee !== null && framePin !== null;
  const playing = !!flow && !setting && !prompt && !flow.done;
  const header = ready.problem ?? (ready.unsent > 0 ? `${ready.unsent} unsent` : "");
  // Dots numbered in the order they show (a lost ball has no spot, so no dot).
  const dots = (flow?.hole.shots ?? []).flatMap((shot, i) => (shot.end ? [{ key: `shot-${i}`, point: shot.end }] : []))
    .map((dot, n) => ({ ...dot, label: String(n + 1) }));
  const shownDrag = drag ?? (flow && promptPoint ? { point: promptPoint, label: distanceText(liveDistance(flow, promptPoint, features)) } : null);
  const from = flow ? shotStart(flow.hole, flow.hole.shots.length) : null;
  const liveLine = drag ? drag.label
    : flow?.placingDrop ? "Drop where you played your next shot from."
    : flow && from ? `${distanceText(pinDistance(from.point, flow.hole.pin, flow.onGreen))} to the pin` : "";

  // The shot details sheet, over either layout. Edit Shot reopens it for the most recent shot that can have details.
  const detailsShot = flow && detailsFor !== null && !setting && !prompt && detailsAllowed(flow.hole, detailsFor) ? detailsFor : null;
  let detailsSheet: ReactNode = null;
  if (flow && detailsShot !== null) {
    const shot = flow.hole.shots[detailsShot];
    const yards = shot.end ? pinDistance(shotStart(flow.hole, detailsShot).point, shot.end, false).value : null;
    const own = isClub(shot.club) ? shot.club : null;
    const club = own ?? lastClub.current;
    const base = club ? settingsForClub(clubMemory, club) : { apexFeet: Math.round(guessApexFeet((yards ?? 0) * 0.9144)), curve: 0 };
    const initial = { club, apexFeet: own ? shot.apexFeet ?? base.apexFeet : base.apexFeet, curve: own ? shot.curve ?? 0 : base.curve };
    const shotNumber = flow.hole.shots.slice(0, detailsShot + 1).filter((s) => s.end).length;
    detailsSheet = (
      <ShotDetailsSheet key={`${hole}:${detailsShot}`} shotNumber={shotNumber} yards={yards} initial={initial} memory={clubMemory}
        onSave={saveDetails} onSkip={() => setDetailsFor(null)} />
    );
  }
  let editTarget = -1;
  if (flow) for (let i = flow.hole.shots.length - 1; i >= 0 && editTarget < 0; i--) if (detailsAllowed(flow.hole, i)) editTarget = i;
  const editShot = { label: "Edit Shot", disabled: !flow || flow.placingDrop || editTarget < 0, onPress: () => setDetailsFor(editTarget) };

  // The full-screen 3D layout. Same flow, same buttons.
  if (mapReady && frameTee && framePin && folder && on3dHole) {
    const manual = { label: "Manual Score", onPress: onManualScore };
    let panel: Panel3d | null = null;
    let rundownSheet: ReactNode = null;
    if (setting) {
      panel = {
        title: setting.kind === "tee" ? "Set tee" : "Set pin",
        hint: setting.kind === "tee" ? "Drag the tee marker to where you're teeing off." : "Drag the pin marker to where the pin is.",
        rows: [[...(setting.moving ? [{ label: "Cancel", onPress: () => { setNote(null); setSetting(null); } }] : []),
          { label: saving ? "Saving..." : "Save", primary: true, disabled: saving || !markerPoint, onPress: () => void saveSpot() }], [manual]],
      };
    } else if (flow && prompt) {
      const yesNo = prompt.kind === "putting" || prompt.kind === "holed_out";
      const choices = yesNo ? [] : PENALTY_CHOICES[prompt.kind];
      const buttons = yesNo
        ? [[{ label: "Yes", primary: true, onPress: () => act({ type: "answer", yes: true }) }, { label: "No", onPress: () => act({ type: "answer", yes: false }) }]]
        : [choices.slice(0, 2), choices.slice(2)].filter((row) => row.length > 0)
          .map((row) => row.map((choice) => ({ label: CHOICE_LABEL[choice], primary: choice === choices[0], onPress: () => act({ type: "choose", choice }) })));
      panel = { title: QUESTION[prompt.kind], question: true, rows: [...buttons, [manual]] };
    } else if (flow && flow.done) {
      const needsScore = flow.hole.ending === "picked_up" && !isWholeScore(flow.hole.typedStrokes);
      rundownSheet = (
        <HoleRundown key={`${hole}:${flow.hole.ending}:${flow.hole.shots.length}`} par={par} card={holeCardFromShots(flow.hole, par, features)} needsScore={needsScore}
          partnerName={partnerName} partnerStrokes={partnerStrokes} onKeepEditing={() => act({ type: "keep_editing" })} onSubmit={submit} />
      );
    } else {
      panel = { rows: [
        [{ label: flow?.placingDrop ? "Submit Drop" : "Submit Shot", primary: true, disabled: !flow || !placed, onPress: submitShot },
          { label: view === "green" ? "Whole Hole" : "Green", onPress: () => showView(view === "green" ? "hole" : "green") }],
        [{ label: "Undo", disabled: !flow || flow.hole.shots.length === 0, onPress: () => act({ type: "undo" }) },
          { label: "Penalty", disabled: !flow || !penaltyAllowed(flow), onPress: () => act({ type: "penalty" }) }],
        [{ label: "Picked up / Conceded", onPress: () => act({ type: "pick_up" }) }, manual],
      ], link: editShot };
    }
    const scoreState = buildScoreState({
      // While setting a marker the pin's spot is the marker's (where it was let go, else the saved or default spot).
      flow, setting: setting ? { kind: setting.kind, at: markerPoint } : null, tee: frameTee, pin: framePin, placedAt,
      label: pinLabel, view, viewReset, pinReset, inset, me,
    });
    // Under the shot details sheet the pin is hidden and the dots can't be dragged.
    const shownState = detailsSheet ? { ...scoreState, pin: { ...scoreState.pin, show: false }, canMoveDots: false } : scoreState;
    const map = (
      <Hole3dView folder={folder} hole={hole} state={shownState} resend={resend} onMessage={on3dMessage}
        onFailed={() => setFailed3d((holes) => (holes.includes(hole) ? holes : [...holes, hole]))} />
    );
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
        <GpsHole3dLayout map={map} heading={`Hole ${hole}, Par ${par}`} status={header} live={setting ? "" : dotLabel ?? pinLabel ?? liveLine} note={note}
          moves={playing ? { onMoveTee: () => confirmMove("tee"), onMovePin: () => confirmMove("pin") } : null}
          panel={panel} rundown={rundownSheet} onBack={onClose} onInset={setInset} />
        {detailsSheet}
      </Modal>
    );
  }

  let body: ReactNode;
  if (!mapReady) {
    body = <View style={styles.bodyFill}><Text style={styles.message}>{MAP_NOT_READY}</Text></View>;
  } else if (setting) {
    body = (
      <View style={styles.bodyFill}>
        <Text style={styles.title}>{setting.kind === "tee" ? "Set tee" : "Set pin"}</Text>
        <Text style={styles.hint}>{setting.kind === "tee" ? "Drag the tee marker to where you're teeing off." : "Drag the pin marker to where the pin is."}</Text>
        <View style={styles.row}>
          {setting.moving && <PanelButton label="Cancel" onPress={() => { setNote(null); setSetting(null); }} />}
          <PanelButton label={saving ? "Saving..." : "Save"} primary disabled={saving || !markerPoint} onPress={() => void saveSpot()} />
        </View>
      </View>
    );
  } else if (flow && prompt) {
    const yesNo = prompt.kind === "putting" || prompt.kind === "holed_out";
    // Penalty questions: their buttons in order, two to a row (the first is the primary one), inside the same fixed area.
    const choices = yesNo ? [] : PENALTY_CHOICES[prompt.kind];
    const rows = [choices.slice(0, 2), choices.slice(2)].filter((row) => row.length > 0);
    body = (
      <View style={styles.bodyFill}>
        <Text style={styles.question} accessibilityRole="header">{QUESTION[prompt.kind]}</Text>
        {yesNo ? (
          <View style={styles.row}>
            <PanelButton label="Yes" primary onPress={() => act({ type: "answer", yes: true })} />
            <PanelButton label="No" onPress={() => act({ type: "answer", yes: false })} />
          </View>
        ) : rows.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((choice) => (
              <PanelButton key={choice} label={CHOICE_LABEL[choice]} primary={choice === choices[0]} onPress={() => act({ type: "choose", choice })} />
            ))}
          </View>
        ))}
      </View>
    );
  } else if (flow && flow.done) {
    const needsScore = flow.hole.ending === "picked_up" && !isWholeScore(flow.hole.typedStrokes);
    body = (
      <HoleRundown key={`${hole}:${flow.hole.ending}:${flow.hole.shots.length}`} par={par} card={holeCardFromShots(flow.hole, par, features)} needsScore={needsScore}
        partnerName={partnerName} partnerStrokes={partnerStrokes} onKeepEditing={() => act({ type: "keep_editing" })} onSubmit={submit} />
    );
  } else {
    body = (
      <View style={styles.bodyFill}>
        <View style={styles.liveRow}>
          <Text style={styles.live} numberOfLines={1} accessibilityLiveRegion="polite">{liveLine}</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: editShot.disabled }} disabled={editShot.disabled} hitSlop={8}
            onPress={editShot.onPress} style={({ pressed }) => [styles.link, editShot.disabled && styles.disabled, pressed && styles.pressed]}>
            <Text style={styles.linkText}>{editShot.label}</Text>
          </Pressable>
        </View>
        <View style={styles.row}>
          <PanelButton label="Penalty" disabled={!flow || !penaltyAllowed(flow)} onPress={() => act({ type: "penalty" })} />
          <PanelButton label="Picked up / Conceded" onPress={() => act({ type: "pick_up" })} />
        </View>
        <View style={styles.row}>
          <PanelButton label="Undo" disabled={!flow || flow.hole.shots.length === 0} onPress={() => act({ type: "undo" })} />
        </View>
      </View>
    );
  }
  // The rundown has its own two buttons there; every other state keeps Manual Score in reach.
  const rundown = !!flow && flow.done && !setting && !prompt && mapReady;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.heading} accessibilityRole="header">{`Hole ${hole}, Par ${par}`}</Text>
            <Text style={styles.status} numberOfLines={1}>{header}</Text>
          </View>
          {playing && (
            <View style={styles.moves}>
              <Pressable accessibilityRole="button" onPress={() => confirmMove("tee")} style={styles.move}><Text style={styles.moveText}>Move tee</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => confirmMove("pin")} style={styles.move}><Text style={styles.moveText}>Move pin</Text></Pressable>
            </View>
          )}
        </View>
        <View style={styles.map}>
          {mapReady && frameTee && framePin ? (
            <HoleMap features={features} tee={frameTee} pin={framePin} zoom={flow?.onGreen && !setting ? "green" : "hole"} dots={setting ? [] : dots}
              drag={setting || detailsSheet ? null : shownDrag} marker={setting && markerPoint ? { kind: setting.kind, point: markerPoint } : null} showMe
              onDragStart={onDragStart} onDrag={onDrag} onDrop={onDrop} onTapPin={() => act({ type: "tap_pin" })} />
          ) : <View style={styles.mapEmpty} />}
        </View>
        <View style={styles.panel}>
          <Text style={styles.note} numberOfLines={1} accessibilityLiveRegion="polite">{note ?? ""}</Text>
          <View style={[styles.body, rundown && styles.bodyTall]}>{body}</View>
          {!rundown && <View style={styles.footer}><PanelButton label="Manual Score" onPress={onManualScore} /></View>}
        </View>
      </View>
      <SheetClose corner onPress={onClose} />
      {detailsSheet}
    </Modal>
  );
}

function PanelButton({ label, onPress, primary = false, disabled = false }: { label: string; onPress(): void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={primary ? styles.primaryText : styles.secondaryText} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const FOOTER = 50;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { height: HEADER, flexDirection: "row", alignItems: "center", paddingHorizontal: gutter, gap: 8 },
  headerText: { flex: 1, minWidth: 0 },
  heading: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream },
  status: { height: 18, fontFamily: fonts.regular, fontSize: 13, color: colors.tripGold },
  moves: { flexDirection: "row", gap: 6 },
  move: { height: 36, paddingHorizontal: 10, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tripPillLine, backgroundColor: colors.tripPillFill },
  moveText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  map: { flex: 1, marginHorizontal: gutter, borderRadius: radius.card, overflow: "hidden" },
  mapEmpty: { flex: 1, backgroundColor: colors.fairway800 },
  panel: { paddingHorizontal: gutter, paddingTop: 6 },
  note: { height: 20, fontFamily: fonts.regular, fontSize: 14, color: colors.goldBright },
  // The body plus the footer is one fixed height in every state (the rundown uses the footer's room for its buttons).
  body: { height: PANEL_BODY },
  bodyTall: { height: PANEL_BODY + FOOTER },
  bodyFill: { flex: 1, gap: 10 },
  footer: { height: FOOTER, justifyContent: "center", paddingRight: 56 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  hint: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.cream },
  message: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.cream },
  question: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream, textAlign: "center", marginTop: 12 },
  live: { flex: 1, height: 30, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  liveRow: { height: 30, flexDirection: "row", alignItems: "center", gap: 8 },
  link: { height: 30, paddingHorizontal: 4, justifyContent: "center" },
  linkText: { fontFamily: fonts.bold, fontSize: 15, color: colors.tripGold, textDecorationLine: "underline" },
  row: { flexDirection: "row", gap: 10 },
  button: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  primary: { backgroundColor: colors.gold },
  secondary: { borderWidth: 1, borderColor: colors.tripBorder },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
