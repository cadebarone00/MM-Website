import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CourseMapFeature } from "@/lib/platform/golfGps/courseMap/features";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { holeCardFromShots, type HoleCard } from "@/lib/platform/golfGps/shots/card";
import { holeStep, liveDistance, moveAllowed, PENALTY_CHOICES, penaltyAllowed, startHole, type HoleAction, type HoleFlow, type PenaltyChoice } from "@/lib/platform/golfGps/shots/flow";
import { defaultMarkerSpots, markersForHole } from "@/lib/platform/golfGps/shots/markers";
import { gpsStrokes, isWholeScore, pinDistance, shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { HoleMap } from "~/components/gps/HoleMap.tsx";
import { HoleRundown } from "~/components/gps/HoleRundown.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { movedShotDistance } from "~/lib/gpsCard.ts";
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

  /** Show a hole's flow without keeping it as a draft (nothing dropped yet, or straight from the saved shots). */
  const show = (next: HoleFlow | null) => { flowRef.current = next; setFlowState(next); };
  /** A change the player made: its hole is kept on the phone as a draft (never sent) until Submit Hole. */
  const setFlow = (next: HoleFlow) => {
    const before = flowRef.current?.hole;
    show(next);
    if (next.hole !== before) saveDraft(next.hole);
  };
  const act = (action: HoleAction) => { if (flowRef.current) setFlow(holeStep(flowRef.current, action, features)); };

  // A new hole (or the round becoming ready): its draft, else its saved shots, else its markers, else set them.
  const isReady = ready !== null;
  useEffect(() => {
    if (!isReady) return;
    setNote(null);
    setDrag(null);
    setSaving(false);
    // Draft first (played since the last Submit Hole, even before an app restart), then saved shots, then markers.
    const draft = draftFor(hole);
    if (draft) { show(startHole(hole, draft.tee, draft.pin, draft)); setSetting(null); return; }
    if (saved) { show(startHole(hole, saved.tee, saved.pin, saved)); setSetting(null); return; }
    if (markers.tee && markers.pin) { show(startHole(hole, markers.tee.point, markers.pin.point)); setSetting(null); return; }
    show(null);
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
        <Text style={styles.live} accessibilityLiveRegion="polite">{liveLine}</Text>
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
              drag={setting ? null : shownDrag} marker={setting && markerPoint ? { kind: setting.kind, point: markerPoint } : null} showMe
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
  live: { height: 30, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  row: { flexDirection: "row", gap: 10 },
  button: { flex: 1, height: 46, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  primary: { backgroundColor: colors.gold },
  secondary: { borderWidth: 1, borderColor: colors.tripBorder },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
});
