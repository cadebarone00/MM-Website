import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import type { HoleMarker } from "@/lib/platform/golfGps/shots/markers";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { parseHoleShots } from "@/lib/platform/golfGps/shots/parse";
import { apiRaw } from "./api.ts";
import {
  courseAfterFetch, gpsRequestPlan, mergeHoles, parseCourse, parseMarker, queueSave, readCourse, readDrafts, readRoundShots, rememberNotReady, saveCourse, saveDrafts, saveRoundShots,
  withDraft, withoutDraft, type HoleDrafts, type PendingSave,
} from "./gpsScoringStore.ts";

export type GpsRoundState =
  | { status: "loading" } | { status: "off" } // course not GPS-ready, or shapes unavailable and none saved
  | { status: "ready"; course: GpsScoringCourse; markers: HoleMarker[]; holes: HoleShots[]; unsent: number; problem: string | null };

type MarkerResult = { ok: true; marker: HoleMarker } | { ok: false; message: string };
type Reply = { status: number; body: { ok?: unknown; error?: unknown; [field: string]: unknown } | null };

const SAVE_FAILED = "Couldn't save that. Try again.";
const MARKER_STALE = "That marker was just changed. Check it and try again.";
const SHOTS_DROPPED = "Couldn't save those shots.";
/** Course refs that answered "not GPS-ready" (409) this app session: never asked again until the app restarts. */
const notReadyThisSession = new Set<string>();
/** Dev only (GPS Scoring simulator → Course): forget a "not GPS-ready" answer so the course can be switched back on. */
export function forgetGpsNotReady(courseRef: string): void { notReadyThisSession.delete(courseRef); }

// apiRaw, not apiJson: these routes answer { ok: false, error } with no code, so only the HTTP status tells a
// course that isn't GPS-ready (409) from no connection (status 0).
const call = (path: string, init: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {}) => apiRaw<Reply["body"]>(path, init) as Promise<Reply>;
const okBody = (reply: Reply) => (reply.status >= 200 && reply.status < 300 && reply.body?.ok === true ? reply.body : null);
const errorText = (reply: Reply, fallback: string) => (typeof reply.body?.error === "string" && reply.body.error.trim() ? reply.body.error : fallback);
const markersFrom = (raw: unknown): HoleMarker[] => (Array.isArray(raw) ? raw.map(parseMarker).filter((m): m is HoleMarker => m !== null) : []);
const holesFrom = (raw: unknown): HoleShots[] => (Array.isArray(raw) ? raw.map(parseHoleShots).filter((h): h is HoleShots => h !== null) : []);
/** A marker saved or changed, in place of the one it replaces. */
const withMarker = (markers: HoleMarker[], marker: HoleMarker) =>
  [...markers.filter((m) => m.id !== marker.id && !(m.hole === marker.hole && m.kind === marker.kind && m.shared === marker.shared)), marker];

/**
 * GPS scoring in a Play round: the course's shapes (downloaded once and kept on the phone), my tees and pins, and my
 * shots. Shots are kept on the phone first and sent one hole at a time, oldest first; what doesn't send waits for the
 * next save or for the app to come back to the front, so weak signal never blocks play. No timers.
 * `localKey` names what this phone keeps for the round (default: the round id).
 */
export function useGpsRound(roundId: string, courseRef: string | null, localKey?: string) {
  const roundKey = localKey ?? roundId;
  const [state, setState] = useState<GpsRoundState>(courseRef ? { status: "loading" } : { status: "off" });

  // The live values, so sends started earlier always see the newest. `run` changes on every (re)load and on unmount.
  const run = useRef(0);
  const course = useRef<GpsScoringCourse | null>(null);
  const markers = useRef<HoleMarker[]>([]);
  const holes = useRef<HoleShots[]>([]);
  const pending = useRef<PendingSave[]>([]);
  const problem = useRef<string | null>(null);
  // The send loop running now, if any: a second flush waits on it instead of starting another.
  const sending = useRef<Promise<void> | null>(null);
  // Holes being played but not submitted: on the phone only, never sent.
  const drafts = useRef<HoleDrafts>({});

  const show = useCallback(() => {
    if (!course.current) return;
    setState({ status: "ready", course: course.current, markers: markers.current, holes: holes.current, unsent: pending.current.length, problem: problem.current });
  }, []);

  const keep = useCallback(() => saveRoundShots(roundKey, { holes: holes.current, pending: pending.current }), [roundKey]);

  /** Sends the waiting hole saves one at a time, oldest first, stopping at the first that doesn't go through. */
  const sendLoop = useCallback(async () => {
    const mine = run.current;
    while (pending.current.length > 0 && course.current) {
      const next = pending.current[0];
      const reply = await call(`/api/rounds/shared/${encodeURIComponent(roundId)}/shots`, { method: "PUT", body: { hole: next.shots } });
      if (run.current !== mine) return;
      const sent = okBody(reply) !== null;
      // 400 / 403: the server will never take it, so drop it and say so. Anything else: keep it for the next try.
      if (!sent && reply.status !== 400 && reply.status !== 403) break;
      if (!sent) problem.current = errorText(reply, SHOTS_DROPPED);
      // A newer save for the same hole made while this one was sending stays queued.
      pending.current = pending.current.filter((p) => p !== next);
      void keep();
      show();
    }
  }, [roundId, keep, show]);

  /**
   * Sends the waiting saves now, or waits for the send already going, and answers how many are still unsent.
   * Submit & Save awaits it so the last holes reach the server before the round is saved.
   */
  const flush = useCallback(async (): Promise<number> => {
    if (!sending.current && course.current && pending.current.length > 0) {
      const loop: Promise<void> = sendLoop().catch(() => {}).finally(() => { if (sending.current === loop) sending.current = null; });
      sending.current = loop;
    }
    await sending.current;
    return pending.current.length;
  }, [sendLoop]);

  useEffect(() => {
    const mine = ++run.current;
    course.current = null;
    markers.current = [];
    holes.current = [];
    pending.current = [];
    problem.current = null;
    sending.current = null;
    drafts.current = {};
    if (!courseRef || notReadyThisSession.has(courseRef)) { setState({ status: "off" }); return; }
    setState({ status: "loading" });
    const base = `/api/rounds/shared/${encodeURIComponent(roundId)}`;
    void (async () => {
      const [saved, phone, phoneDrafts] = await Promise.all([readCourse(courseRef), readRoundShots(roundKey), readDrafts(roundKey)]);
      if (run.current !== mine) return;
      const plan = gpsRequestPlan({ hasSavedCourse: saved !== null, knownNotReady: notReadyThisSession.has(courseRef) });
      if (!plan.fetchCourse) { setState({ status: "off" }); return; }
      drafts.current = phoneDrafts;
      // phone null = the read failed: start empty, but never write that over the phone's copy (it may hold unsent saves).
      pending.current = phone?.pending ?? [];
      holes.current = mergeHoles([], phone?.holes ?? [], pending.current);

      // The round's markers and shots: asked for once, and only for a course known to be GPS-ready.
      let roundAsked = false;
      const askRound = () => {
        if (roundAsked) return;
        roundAsked = true;
        void call(`${base}/markers`).then((reply) => {
          const body = okBody(reply);
          if (run.current !== mine || !body) return;
          markers.current = markersFrom(body.markers);
          show();
        });
        void call(`${base}/shots`).then((reply) => {
          const body = okBody(reply);
          if (run.current !== mine || !body) return;
          // What is on the phone now (including holes saved since the screen opened) against the server's.
          holes.current = mergeHoles(holesFrom(body.holes), holes.current, pending.current);
          if (phone) void keep();
          show();
        });
      };

      // Weak signal is the normal case on a course: with saved shapes, the map is ready now and the downloads update it.
      if (saved) { course.current = saved; show(); void flush(); }
      if (plan.fetchRoundNow) askRound();

      void call(`/api/courses/${encodeURIComponent(courseRef)}/gps-scoring`).then((reply) => {
        if (run.current !== mine) return;
        // Not GPS-ready (or unknown to the library, with nothing saved): remembered for this app session, so later rounds on this course don't ask again.
        if (rememberNotReady(reply.status, saved !== null)) notReadyThisSession.add(courseRef);
        const next = courseAfterFetch(saved, { status: reply.status, course: parseCourse(okBody(reply)?.course) });
        if (next.save && next.use) void saveCourse(next.use);
        if (next.off || !next.use) { course.current = null; setState({ status: "off" }); return; }
        const wasReady = course.current !== null;
        course.current = next.use;
        show();
        askRound();
        if (!wasReady) void flush();
      });
    })();
    return () => { run.current++; };
  }, [roundId, courseRef, roundKey, keep, show, flush]);

  // Back in the front: try the waiting saves again.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => { if (next === "active") void flush(); });
    return () => sub.remove();
  }, [flush]);

  const submitHole = useCallback((hole: HoleShots) => {
    if (!course.current) return;
    const mine = run.current;
    holes.current = [...holes.current.filter((h) => h.hole !== hole.hole), hole].sort((a, b) => a.hole - b.hole);
    if (hole.hole in drafts.current) { drafts.current = withoutDraft(drafts.current, hole.hole); void saveDrafts(roundKey, drafts.current); }
    pending.current = queueSave(pending.current, { hole: hole.hole, shots: hole });
    problem.current = null;
    show();
    void keep().then(() => { if (run.current === mine) void flush(); });
  }, [keep, show, flush, roundKey]);

  /** A hole being played, kept on this phone only (never sent) until Submit Hole. */
  const saveDraft = useCallback((hole: HoleShots) => {
    if (!course.current) return;
    drafts.current = withDraft(drafts.current, hole);
    void saveDrafts(roundKey, drafts.current);
  }, [roundKey]);
  /** The phone's unsubmitted copy of a hole, if any. Loaded with the round's other phone data, before it is ready. */
  const draftFor = useCallback((hole: number): HoleShots | null => drafts.current[hole] ?? null, []);

  /** Forget this round's shots, unsent saves and drafts on the phone (after a submit with nothing left to send). */
  const clear = useCallback(() => {
    holes.current = [];
    pending.current = [];
    drafts.current = {};
    problem.current = null;
    void saveRoundShots(roundKey, null);
    show();
  }, [roundKey, show]);

  const markManual = useCallback((hole: number) => {
    const saved = holes.current.find((h) => h.hole === hole);
    if (saved) submitHole({ ...saved, manual: true });
  }, [submitHole]);

  const refetchMarkers = useCallback(async (mine: number) => {
    const reply = await call(`/api/rounds/shared/${encodeURIComponent(roundId)}/markers`);
    const body = okBody(reply);
    if (run.current !== mine || !body) return;
    markers.current = markersFrom(body.markers);
    show();
  }, [roundId, show]);

  const saveMarker = useCallback(async (hole: number, kind: "tee" | "pin", point: GolfCoordinate): Promise<MarkerResult> => {
    if (!course.current) return { ok: false, message: SAVE_FAILED };
    const mine = run.current;
    const base = `/api/rounds/shared/${encodeURIComponent(roundId)}/markers`;
    // In a Play round markers are always my own: change mine when I have one, else set one.
    const existing = markers.current.find((m) => m.hole === hole && m.kind === kind && !m.shared);
    const reply = existing
      ? await call(`${base}/${encodeURIComponent(existing.id)}`, { method: "PUT", body: { lat: point.lat, lng: point.lng, expectedRevision: existing.revision } })
      : await call(base, { method: "POST", body: { hole, kind, lat: point.lat, lng: point.lng, shared: false } });
    if (run.current !== mine) return { ok: false, message: SAVE_FAILED };
    const body = okBody(reply);
    const marker = parseMarker(body?.marker);
    if (!body || !marker) return { ok: false, message: errorText(reply, SAVE_FAILED) };
    if (body.status === "stale") {
      await refetchMarkers(mine);
      return { ok: false, message: MARKER_STALE };
    }
    // "saved", "changed", or "already_set" (the server's marker stands).
    markers.current = withMarker(markers.current, marker);
    show();
    return { ok: true, marker };
  }, [roundId, show, refetchMarkers]);

  return { state, saveMarker, submitHole, markManual, flush, saveDraft, draftFor, clear };
}
