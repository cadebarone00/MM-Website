import type { GolfCoordinate } from "@/lib/platform/golfGps/domain";
import { shotMarks } from "@/lib/platform/golfGps/shots/dots";
import type { HoleFlow } from "@/lib/platform/golfGps/shots/flow";

/**
 * The wire between the GPS hole screen and the top-down 3D scoring page (/course-3d/score.html, design
 * .superpowers/sdd/gps-3d-scoring/design.md). The page speaks [lng, lat] arrays; the app speaks { lat, lng }:
 * `toLngLat` / `fromLngLat` are the only places that turn one into the other.
 */
export type LngLat = [number, number];

export interface ScoreState {
  tee: LngLat | null;
  flag: LngLat | null;
  /** Dropped shots, drawn as numbered dots joined by lines in order. `key` = the shot's index in the hole's shots. */
  dots: { key: number; lng: number; lat: number; label: string; /** Drawn red. */ penalty?: true; /** Where the next shot was dropped. */ drop?: LngLat; /** The next shot starts where this one did. */ replay?: true;
    /** Looking back at a hole: how it flew (bent, and in the air in 3D), and that it finished on the green. */ flight?: { apexFeet: number | null; curve: number | null; roll: boolean }; onGreen?: true }[];
  pin: {
    show: boolean;
    kind: "shot" | "drop" | "tee" | "flag";
    /** A new number puts the pin back: at `at` when given, else at its home spot on the screen. */
    reset: number;
    at: LngLat | null;
    label: string | null;
  };
  view: "hole" | "green";
  viewReset: number;
  canMoveDots: boolean;
  me: LngLat | null;
  /** true = the tilted 3D view; false = straight down. */
  tilt: boolean;
  /** The yardage line: tee to me (or a spot I can drag, when I am not on the hole) to the pin. */
  guide: boolean;
  /** Looking back at a finished hole (lib/shotMap.ts): every shot, or a replay that traces each dot as it is added. */
  review?: "all" | "play";
  /** Several players' shots at once (lib/shotMap.ts crowdState): then `dots` is empty. `fly`: a new number sends them all flying. */
  crowd?: { stand: LngLat; fly: number | null; pick: number | null;
    shots: { player: number; from: LngLat; to: LngLat; label: string; color: string; penalty?: true; ball: boolean; flight: { apexFeet: number | null; curve: number | null; roll: boolean } }[] };
  /** CSS px of the page covered by the app's overlays at the top and bottom. */
  inset: { top: number; bottom: number };
}

export const toLngLat = (point: GolfCoordinate): LngLat => [point.lng, point.lat];
export const fromLngLat = ([lng, lat]: LngLat): GolfCoordinate => ({ lat, lng });

export const scorePagePath = (folder: string, hole: number) => `/course-3d/score.html?course=${folder}&hole=${hole}`;

export type ScoreMessage =
  | { t: "state"; state: "loading" | "ready" | "failed"; hole: number }
  | { t: "pin"; point: GolfCoordinate; moving: boolean }
  | { t: "dot"; key: number; point: GolfCoordinate; moving: boolean }
  | { t: "flag" }
  /** A ball was tapped while looking at several players (null = the grass). */
  | { t: "pick"; player: number | null };

const isLng = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= -180 && v <= 180;
const isLat = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= -90 && v <= 90;

/** What the page said, or null for anything that isn't one of its messages. */
export function scoreMessage(text: string): ScoreMessage | null {
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const m = value as Record<string, unknown>;
  if (m.t === "flag") return { t: "flag" };
  if (m.t === "pick") return m.player === null || (Number.isInteger(m.player) && (m.player as number) >= 0) ? { t: "pick", player: m.player as number | null } : null;
  if (m.t === "state") {
    const ok = (m.state === "loading" || m.state === "ready" || m.state === "failed") && typeof m.hole === "number" && Number.isFinite(m.hole);
    return ok ? { t: "state", state: m.state as "loading" | "ready" | "failed", hole: m.hole as number } : null;
  }
  if (m.t !== "pin" && m.t !== "dot") return null;
  if (!isLng(m.lng) || !isLat(m.lat)) return null;
  const point = fromLngLat([m.lng, m.lat]);
  if (typeof m.moving !== "boolean") return null;
  if (m.t === "pin") return { t: "pin", point, moving: m.moving };
  return typeof m.key === "number" && Number.isInteger(m.key) && m.key >= 0 ? { t: "dot", key: m.key, point, moving: m.moving } : null;
}

/** The script that hands the page its whole state. The JSON can't end the script tag or a JS line. */
export function scoreSetScript(state: ScoreState): string {
  const json = JSON.stringify(state).replace(/<\//g, "<\\/").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `window.scoreSet?.(${json}); true;`;
}

export interface ScoreInput {
  flow: HoleFlow | null;
  /**
   * A tee or pin marker being set (`at` = the saved or default spot the marker pin starts on). With a question about a
   * spot open, `pin.at` is that spot: the screen bumps `pinReset` when the question opens so the pin sits on it.
   */
  setting: { kind: "tee" | "pin"; at: GolfCoordinate | null } | null;
  /** The hole's tee and pin as the map is framed on them (the flow's, or the saved or default spots while setting). */
  tee: GolfCoordinate | null;
  pin: GolfCoordinate | null;
  /** Where the shot pin was last let go since its last reset (null = not placed yet). */
  placedAt: GolfCoordinate | null;
  label: string | null;
  view: "hole" | "green";
  viewReset: number;
  pinReset: number;
  inset: { top: number; bottom: number };
  me: GolfCoordinate | null;
  tilt?: boolean;
}

/** The page's state for what the hole screen shows now. */
export function buildScoreState(input: ScoreInput): ScoreState {
  const { flow, setting } = input;
  const playing = !!flow && !setting && !flow.prompt && !flow.done;
  const dots = setting || !flow ? [] : shotMarks(flow.hole)
    .map(({ point, drop, ...dot }) => ({ ...dot, lng: point.lng, lat: point.lat, ...(drop ? { drop: toLngLat(drop) } : {}) }));
  const kind: ScoreState["pin"]["kind"] = setting ? (setting.kind === "tee" ? "tee" : "flag") : flow?.placingDrop ? "drop" : "shot";
  // A question about the spot just submitted (Penalty Area, Out of Bounds): the pin stays on that spot.
  // Holed Out? and the Penalty button's question are not about a spot.
  const asked = !setting && flow && !flow.done && flow.prompt && "point" in flow.prompt ? flow.prompt.point : null;
  // Otherwise the pin's last let-go spot: the page only uses `at` on a reset or its first state, so a restarted page
  // shows the pin where Submit Shot would save it.
  const at = setting ? setting.at : asked ?? input.placedAt;
  return {
    // While a marker is set, the pin is that marker: its old drawing is left out.
    tee: input.tee && setting?.kind !== "tee" ? toLngLat(input.tee) : null,
    flag: input.pin && setting?.kind !== "pin" ? toLngLat(input.pin) : null,
    dots,
    pin: { show: !!setting || playing || !!asked, kind, reset: input.pinReset, at: at ? toLngLat(at) : null, label: input.label },
    view: input.view,
    viewReset: input.viewReset,
    canMoveDots: playing,
    me: input.me ? toLngLat(input.me) : null,
    tilt: input.tilt === true,
    // A guide for the shot being placed: never over a question, a marker being set, a drop spot or a putt.
    guide: playing && !flow.placingDrop && !flow.onGreen,
    inset: input.inset,
  };
}
