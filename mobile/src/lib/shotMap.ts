import { shotMarks } from "@/lib/platform/golfGps/shots/dots";
import { shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { gpsStrokes, pinDistance, shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { puttFeet } from "@/lib/platform/golfGps/shots/putting";
import type { RoundShots, SharedHole } from "@/lib/platform/golfGps/shots/share";
import { ballLabels, PLAYER_COLORS } from "@/lib/platform/playerMarks";
import { toLngLat, type ScoreState } from "./scoreView.ts";

/** A shared hole as the shot rules read it. */
const courseHole = ({ edited: _edited, ...hole }: SharedHole): HoleShots => hole;

/** Whose shots, on which round. "saved" = one of my saved rounds (its round key is looked up first). */
export type ShotSource =
  | { kind: "player"; profileId: string; key: string }
  | { kind: "saved"; roundId: string }
  | { kind: "watch"; code: string; player: string; round: number };

export const shotPath = (s: Exclude<ShotSource, { kind: "saved" }>): string => (s.kind === "player"
  ? `/api/app/live-rounds/${encodeURIComponent(s.profileId)}/shots?key=${encodeURIComponent(s.key)}`
  : `/api/watch/${encodeURIComponent(s.code)}/hole-shots?player=${encodeURIComponent(s.player)}&round=${s.round}`);

/** Holes to mark on a scorecard: they have shots, and a score on the card. */
export const shotHoles = (holes: { hole: number }[] | undefined, scores: readonly (number | null | undefined)[]): number[] =>
  (holes ?? []).map((h) => h.hole).filter((n) => typeof scores[n - 1] === "number");

/** The card's score doesn't come from these shots any more. */
export const scoreChanged = (hole: SharedHole, score: number | null): boolean => !!hole.edited || (score !== null && score !== gpsStrokes(courseHole(hole)));

export interface ShotLine { key: number; title: string; detail: string; penalty: boolean }
/** The shots in words: "Driver" "264 yd", "Putt" "24 ft". */
export function shotLines(shared: SharedHole): ShotLine[] {
  const hole = courseHole(shared);
  return hole.shots.map((shot, key) => {
    const start = shotStart(hole, key), putt = start.lie === "green";
    const extra = [shot.holed ? "In" : null, shot.penalty ? `+${shot.penalty}` : null].filter(Boolean);
    const far = !shot.end ? "Lost ball" : putt ? `${puttFeet(start.point, hole.pin)} ft` : `${pinDistance(start.point, shot.end, false).value} yd`;
    return { key, title: putt ? "Putt" : shot.club ?? `Shot ${key + 1}`, detail: [far, ...extra].join("  "), penalty: !!shot.penalty };
  });
}

/** How many of the hole's shots have a spot on the map (a lost ball has none): the steps of a replay. */
export const replaySteps = (hole: SharedHole): number => shotMarks(courseHole(hole)).length;

/** The map page's state for looking at a hole: `played` = shots shown so far in a replay, null = all of them. */
export function reviewState(shared: SharedHole, look: { played: number | null; tilt: boolean; view: "hole" | "green"; viewReset: number; inset: ScoreState["inset"] }): ScoreState {
  const hole = courseHole(shared), marks = shotMarks(hole);
  return {
    tee: toLngLat(hole.tee), flag: toLngLat(hole.pin),
    dots: marks.slice(0, look.played ?? marks.length).map(({ point, drop, ...dot }) => {
      const flight = shotFlightInput(hole, dot.key), shot = hole.shots[dot.key];
      return { ...dot, lng: point.lng, lat: point.lat, ...(drop ? { drop: toLngLat(drop) } : {}),
        ...(flight ? { flight: { apexFeet: flight.apexFeet, curve: flight.curve, roll: flight.roll } } : {}), ...(shot.lie === "green" || shot.holed ? { onGreen: true as const } : {}) };
    }),
    pin: { show: false, kind: "shot", reset: 0, at: null, label: null },
    view: look.view, viewReset: look.viewReset, canMoveDots: false, me: null, tilt: look.tilt, guide: false, inset: look.inset,
    review: look.played === null ? "all" : "play",
  };
}

/** One player's hole when several are shown at once. `player` = their place in the round's list, which sets their colour. */
export interface CrowdPlayer { player: number; name: string; label: string; color: string; hole: SharedHole }
export { ballLabels, PLAYER_COLORS };

/** Whose shots to show on a hole: the player's group, or everyone. Colours and initials are the same in both. */
export function crowdOf(round: RoundShots, scope: "group" | "trip", hole: number): CrowdPlayer[] {
  const labels = ballLabels(round.players.map((p) => p.name));
  return round.players.flatMap((p, player) => {
    const found = scope === "trip" || p.group ? p.holes.find((h) => h.hole === hole) : undefined;
    return found ? [{ player, name: p.name, label: labels[player], color: PLAYER_COLORS[player % PLAYER_COLORS.length], hole: found }] : [];
  });
}
/** The toggle: Group and Trip only when they add someone. */
export function shotScopes(round: RoundShots | null): ("player" | "group" | "trip")[] {
  const group = round?.players.filter((p) => p.group).length ?? 0;
  return ["player", ...(group > 1 ? ["group" as const] : []), ...(round?.trip && round.players.length > Math.max(1, group) ? ["trip" as const] : [])];
}

/** Which shots: everyone's first (0), second (1) ... or all of them. */
export type CrowdPick = number | "all";
export const crowdShots = (crowd: CrowdPlayer[]): number => Math.max(0, ...crowd.map((p) => p.hole.shots.length));
export const shotName = (shot: CrowdPick): string => (shot === "all" ? "All" : shot === 0 ? "Tee Shots" : `${shot + 1}${shot === 1 ? "nd" : shot === 2 ? "rd" : "th"}`);
const starts = (crowd: CrowdPlayer[], shot: number) => crowd.flatMap((p) => (p.hole.shots[shot] ? [shotStart(courseHole(p.hole), shot)] : []));
/** Everyone is putting: look at the green. */
export const crowdView = (crowd: CrowdPlayer[], shot: CrowdPick): "hole" | "green" => {
  const from = shot === "all" ? [] : starts(crowd, shot);
  return from.length && from.every((s) => s.lie === "green") ? "green" : "hole";
};

/** The map page's state for several players. `fly` = the shot now flying (null = just looking). */
export function crowdState(crowd: CrowdPlayer[], look: { shot: CrowdPick; fly: number | null; pick: number | null; tilt: boolean; view: "hole" | "green"; viewReset: number; inset: ScoreState["inset"] }): ScoreState {
  const first = crowd[0].hole, only = look.fly ?? (look.shot === "all" ? null : look.shot);
  const from = only === null ? [] : starts(crowd, only).map((s) => s.point);
  const middle = (of: "lat" | "lng") => from.reduce((sum, p) => sum + p[of], 0) / from.length;
  return {
    tee: toLngLat(first.tee), flag: toLngLat(first.pin), dots: [], review: "all",
    pin: { show: false, kind: "shot", reset: 0, at: null, label: null },
    view: look.view, viewReset: look.viewReset, canMoveDots: false, me: null, tilt: look.tilt, guide: false, inset: look.inset,
    crowd: {
      stand: toLngLat(from.length ? { lat: middle("lat"), lng: middle("lng") } : first.tee), fly: look.fly, pick: look.pick,
      shots: crowd.flatMap((p) => {
        const hole = courseHole(p.hole);
        return hole.shots.flatMap((shot, i) => {
          const flight = shotFlightInput(hole, i);
          if (!shot.end || !flight || (only !== null && i !== only)) return [];
          // On All, a holed ball is left out: they would all sit on the flag.
          return [{ player: p.player, from: toLngLat(shotStart(hole, i).point), to: toLngLat(shot.end), label: p.label, color: p.color, ...(shot.penalty ? { penalty: true as const } : {}),
            ball: only !== null || !shot.holed, flight: { apexFeet: flight.apexFeet, curve: flight.curve, roll: flight.roll } }];
        });
      }),
    },
  };
}

/** The tapped player in words: "Driver 264 yd" (All: every shot). null = they had no such shot. */
export function crowdWords(player: CrowdPlayer, shot: CrowdPick): string | null {
  const lines = shotLines(player.hole).filter((l) => shot === "all" || l.key === shot);
  return lines.length ? lines.map((l) => `${l.title} ${l.detail}`).join(",  ") : null;
}
