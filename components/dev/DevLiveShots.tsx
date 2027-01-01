"use client";

import { useMemo } from "react";
import { LiveTvPage } from "@/components/tap-in/LiveTvPage";
import type { ShotsSample } from "@/components/tap-in/LiveShotsLayer";
import { lineOf } from "@/components/courseKit/roundSeats";
import fixture from "@/lib/dev/peteDyeCourseView.json";
import { pastLiveTrip } from "@/lib/dev/pastLiveTrip";
import { GRANDSTAND_PRESETS } from "@/lib/courseKit/grandstands";
import { suggestTournamentLayout } from "@/lib/courseKit/tournament";
import { EMPTY_SETUP, type SetupPiece, type TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import { sampleRound } from "@/lib/courseKit/playRound";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { TvRound } from "@/lib/platform/tvRound";
import { closeMatch } from "@/lib/platform/liveShots";
import { gpsStrokes } from "@/lib/platform/golfGps/shots/model";
import { ranked, tvFromWatch } from "@/lib/platform/liveTvFromWatch";

/** A made-up grandstand by each green (the real page uses the layout saved in HQ). */
function sampleStands(course: CourseView): TournamentSetup {
  const kinds = ["horseshoe", "bleacher-medium", "pavilion"];
  const pieces = course.holes.flatMap((h) => suggestTournamentLayout(course, h.number).filter((p) => p.type === "grandstand").map((p, i): SetupPiece => ({
    id: `sample-stand-${h.number}-${i}`, kind: "grandstand", position: p.position, rotationDeg: p.rotationDeg, lift: 0,
    stand: GRANDSTAND_PRESETS.find((g) => g.key === kinds[h.number % 3])!.spec, views: [{ hole: h.number, lookAt: "green" }] })));
  return { ...EMPTY_SETUP, pieces };
}

/** When in the day: before the first tee, during play (new shots, then replays and stats), or after the round. */
export type DevStage = "before" | "live" | "after";
/** Four made-up rounds on the course: the same holes, each player's shots landing somewhere else. */
function sampleRounds(course: CourseView, names: string[]): TvRound["holes"] {
  const lines = course.holes.map((h) => ({ number: h.number, par: h.par, line: lineOf(h) }));
  return names.slice(0, 4).flatMap((name, n) => sampleRound([...lines.slice(n * 2), ...lines.slice(0, n * 2)]).map((h) => {
    const off = (i: number, k: number) => Math.sin((h.hole * 7 + i * 13 + n * 31 + k * 5) * 12.9898), size = (i: number) => (i === 0 && h.shots.length > 3 ? 0.00016 : 0.00003);
    return { player: `p${n + 1}`, name, hole: h.hole, par: lines.find((l) => l.number === h.hole)!.par, tee: h.tee, pin: h.pin,
      shots: h.shots.map((s, i) => (s.holed || !s.end ? s : { ...s, end: { lat: s.end.lat + off(i, 1) * size(i), lng: s.end.lng + off(i, 2) * size(i) } })) };
  }));
}

/** DEV ONLY: real players and scores from 2026 with a sample round's shots on Pete Dye (project_specs.md "3D shots on Balata Live"). */
export function DevLiveShots({ only, stage = "live", stat }: { only: number | null; stage?: DevStage; stat?: number }) {
  const { view, sample } = useMemo(() => {
    const today = new Date().toLocaleDateString("en-CA"), course = fixture as unknown as CourseView;
    const { view: trip } = pastLiveTrip({ year: 2026, day: 1, minute: stage === "before" ? 430 : stage === "after" ? 1140 : 610 }, today);
    const board = tvFromWatch(trip, today), names = board.individual?.map((r) => r.name) ?? [];
    // The birdie that plays first is by someone in a close match, so its match scoreboard shows; the rest show the leaderboard.
    const inClose = names.find((n) => closeMatch(board, n));
    const round = sampleRound(course.holes.map((h) => ({ number: h.number, par: h.par, line: lineOf(h) })));
    const holes = (only ? round.filter((h) => h.hole === only) : round.slice(0, 6)).map((h, i) => ({ player: `p${i + 1}`, name: (i === 3 && inClose) || (names[(i * 3) % Math.max(1, names.length)] ?? "Sample"), hole: h.hole, par: course.holes.find((c) => c.number === h.hole)!.par,
      tee: h.tee, pin: h.pin, shots: h.shots, fresh: h.shots.map((_, n) => n), order: i }));
    // The scores before these holes, so each finished one changes the board as it is seen.
    const before = stage !== "live" ? undefined : { ...board, individual: board.individual && ranked(board.individual.map((r) => {
      const own = holes.filter((h) => h.name === r.name), diff = own.reduce((sum, h) => sum + gpsStrokes({ hole: h.hole, tee: h.tee, pin: h.pin, shots: h.shots, ending: "holed" }) - h.par, 0);
      return own.length ? { ...r, total: (r.total ?? 0) - diff, today: (r.today ?? 0) - diff, thru: /^\d+$/.test(r.thru) ? String(Math.max(0, Number(r.thru) - own.length)) : r.thru } : r;
    }), false) };
    const shots: ShotsSample = { firstStat: stat, before, shots: { course: "pete-dye", holding: false, holes: stage === "live" ? holes : [] }, round: { course: "pete-dye", stage: stage === "before" ? "before" : "on", holes: stage === "before" ? [] : sampleRounds(course, names) }, course: { folder: "pete-dye", view: course, layout: sampleStands(course) } };
    return { view: trip, sample: shots };
  }, [only, stage, stat]);
  return <LiveTvPage key={`${stage}-${only}`} code="SAMPLE" show="both" sample={view} sampleShots={sample} />;
}
