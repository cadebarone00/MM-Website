/**
 * Maroon Masters curtain load-in / load-out (project_specs.md, owner 2026-12-14): the pure state machine behind
 * components/TripCurtain.tsx. Entry: green curtains close → "Welcome to / The Maroon Masters / 2027" on maroon (owner 2026-12-29) → fade into the trip.
 * Exit: maroon curtain already shut → opens on "Welcome back" → fade to the main screen.
 */
export const CLOSE_MS = 500, OPEN_MS = 500, HOLD_MS = 1200, FADE_MS = 300, SWAP_MS = 400, MAX_WAIT_MS = 8000;

export type CurtainDir = "in" | "out";
export type CurtainWords = { top: string | null; title: string | null; /** The edition under the title, e.g. "2027". */ sub?: string | null } | null;
export type CurtainState =
  | { phase: "idle" }
  /** `go` = allowed to open once the curtains are shut. */
  | { phase: "closing" | "closed" | "opening" | "holding" | "fading"; dir: CurtainDir; words: CurtainWords; go: boolean };
export type CurtainEvent =
  | { type: "closeIn" } | { type: "ready"; name: string; edition?: string | null } | { type: "cancel" } | { type: "coverOut" } | { type: "release" }
  | { type: "closedDone" } | { type: "openedDone" } | { type: "holdDone" } | { type: "fadeDone" };

export const IDLE: CurtainState = { phase: "idle" };

/**
 * The words after the entry curtain (owner 2026-12-29): "Welcome to" above the trip's name, "The Maroon Masters", big in
 * our font, with the edition (curtainEdition) below. A year on the end of the name is dropped from the title.
 */
export function curtainTitle(name: string, _startDate?: string | null): string {
  return name.trim().replace(/\s+(19|20)\d{2}$/, "");
}

/** The edition under the title: the year on the end of the trip's name, else the year the trip starts. null = no line. */
export function curtainEdition(name: string, startDate?: string | null): string | null {
  return name.trim().match(/\s((19|20)\d{2})$/)?.[1] ?? startDate?.match(/^((19|20)\d{2})-/)?.[1] ?? null;
}

/** True when this trip is already open lower in the stack (e.g. a notification tap inside the trip): no curtain then. */
export function isRepeatTripVisit(routes: readonly { name: string; params?: object }[] | undefined, id: string): boolean {
  return (routes ?? []).filter((r) => r.name === "trips/[id]" && (r.params as { id?: string } | undefined)?.id === id).length > 1;
}

export function curtainReducer(state: CurtainState, event: CurtainEvent): CurtainState {
  if (event.type === "coverOut") return { phase: "closed", dir: "out", words: { top: "Welcome back", title: null }, go: false };
  if (state.phase === "idle") return event.type === "closeIn" ? { phase: "closing", dir: "in", words: null, go: false } : state;
  // Let the curtains open: straight away if already shut, otherwise as soon as they finish closing.
  const allow = (words: CurtainWords): CurtainState =>
    state.phase === "closed" ? { ...state, phase: "opening", words, go: true } : { ...state, words, go: true };
  switch (event.type) {
    case "ready": return state.dir === "in" && (state.phase === "closing" || state.phase === "closed") ? allow({ top: "Welcome to", title: event.name, sub: event.edition ?? null }) : state;
    case "cancel": return state.dir === "in" && (state.phase === "closing" || state.phase === "closed") ? allow(null) : state;
    case "release": return state.phase === "closed" ? allow(state.words) : state;
    case "closedDone": return state.phase === "closing" ? { ...state, phase: state.go ? "opening" : "closed" } : state;
    case "openedDone": return state.phase === "opening" ? (state.words ? { ...state, phase: "holding" } : IDLE) : state;
    case "holdDone": return state.phase === "holding" ? { ...state, phase: "fading" } : state;
    case "fadeDone": return state.phase === "fading" ? IDLE : state;
    default: return state;
  }
}
