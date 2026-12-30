/**
 * Match Selection boxes (docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md): the organizer groups rounds
 * into boxes. Each box has one method (Manual / Match Selection), one pick type for Match Selection, and the
 * rounds it covers. Saved as setup.matchSelectionBoxes. Every screen and the server read a round's choice through
 * roundMatchChoice, which falls back to the old allRoundsMatch / matchPerRound / matchSelections keys when there are no
 * boxes, so old trips behave exactly as before. Pure: no React, no database.
 *
 * Round Robin was removed as a method on 2026-12-06 (docs/superpowers/specs/2026-12-06-mock-selection-design.md). Saved
 * Round Robin boxes / old choices still validate (nothing in the database breaks) but are read as "no method", so their
 * rounds show as Not assigned yet.
 */

export type BoxMethod = "Manual" | "Match Draft";
export type BoxDraftType = "Response" | "Ranks" | "Randomized";
export type MatchSelectionBox = {
  id: string;
  method: BoxMethod;
  /** Match Draft only. */
  draftType: BoxDraftType | null;
  /** Response only: who puts forward first in the box's first match (default 0 = Team A). */
  firstTeam?: 0 | 1;
  /** Round keys ("day-slot"); each key belongs to at most one box. */
  rounds: string[];
  date: string; time: string;
  rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number;
  /** Owner 2026-12-09: false = no timer at all (turns wait; Ranks reveal when both lock). Missing = on (older boxes). */
  timer?: boolean;
};
/** Boxes that have started (written by the server when a box's selection is first saved): box id → its rounds and type then. */
export type StartedBoxes = Record<string, { rounds: string[]; type: string }>;

const METHODS: readonly string[] = ["Manual", "Match Draft"];
/** What may be stored (old trips can still hold Round Robin). */
const STORED_METHODS: readonly string[] = [...METHODS, "Round Robin"];
/** A saved method as the app uses it: Round Robin (removed) reads as none. */
const liveMethod = (method: unknown): string | null => typeof method === "string" && METHODS.includes(method) ? method : null;
const TYPES: readonly string[] = ["Response", "Ranks", "Randomized"];
const ROUND_KEY = /^[0-9]{1,2}-[0-9]$/;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const minutes = (value: unknown) => value === undefined || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 120);

/** One saved box, checked. */
function validBox(value: unknown): value is MatchSelectionBox {
  if (!object(value)) return false;
  const { id, method, draftType, firstTeam, rounds, date, time } = value;
  return typeof id === "string" && id.length >= 1 && id.length <= 40 && /^[A-Za-z0-9_-]+$/.test(id)
    && STORED_METHODS.includes(method as string)
    && (method === "Match Draft" ? TYPES.includes(draftType as string) : draftType === null || draftType === undefined)
    && (firstTeam === undefined || firstTeam === 0 || firstTeam === 1)
    && Array.isArray(rounds) && rounds.length >= 1 && rounds.length <= 64 && rounds.every(key => typeof key === "string" && ROUND_KEY.test(key)) && new Set(rounds).size === rounds.length
    && typeof date === "string" && (date === "" || /^\d{4}-\d{2}-\d{2}$/.test(date))
    && typeof time === "string" && (time === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    && minutes(value.rankMinutes) && minutes(value.putForwardMinutes) && minutes(value.responseMinutes)
    && (value.timer === undefined || typeof value.timer === "boolean");
}

/** setup.matchSelectionBoxes: at most 32 boxes, unique ids, and no round in two boxes. */
export function validBoxes(value: unknown): value is MatchSelectionBox[] {
  if (!Array.isArray(value) || value.length > 32 || !value.every(validBox)) return false;
  const ids = new Set(value.map(box => box.id));
  const keys = value.flatMap(box => box.rounds);
  return ids.size === value.length && new Set(keys).size === keys.length;
}

/** setup.startedMatchBoxes (server-written), checked. */
export function validStartedBoxes(value: unknown): value is StartedBoxes {
  return object(value) && Object.keys(value).length <= 64 && Object.values(value).every(entry => object(entry) && Array.isArray(entry.rounds)
    && entry.rounds.every(key => typeof key === "string" && ROUND_KEY.test(key)) && typeof entry.type === "string" && entry.type.length <= 20);
}

/** The trip's boxes, or null when it still uses the old settings. */
export function savedBoxes(setup: Record<string, unknown>): MatchSelectionBox[] | null {
  return validBoxes(setup.matchSelectionBoxes) ? setup.matchSelectionBoxes.filter(box => liveMethod(box.method)) : null;
}
export function startedBoxes(setup: Record<string, unknown>): StartedBoxes {
  return validStartedBoxes(setup.startedMatchBoxes) ? setup.startedMatchBoxes : {};
}

export type RoundChoice = {
  method: string | null; draftType: string | null; date: string; time: string;
  rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number;
  /** The box this round belongs to (null on old settings). */
  box: string | null;
  firstTeam: 0 | 1;
  /** False = the box runs with no timer (old settings always have one). */
  timer: boolean;
};
type LegacyChoice = { method?: string | null; draftType?: string | null; date?: string; time?: string; rankMinutes?: number; putForwardMinutes?: number; responseMinutes?: number };

/** A round's Match Selection choice: from its box, or (no boxes saved) from the old keys with the old precedence. */
export function roundMatchChoice(setup: Record<string, unknown>, key: string): RoundChoice {
  const boxes = savedBoxes(setup);
  if (boxes) {
    const box = boxes.find(item => item.rounds.includes(key));
    if (!box) return { method: null, draftType: null, date: "", time: "", box: null, firstTeam: 0, timer: true };
    return { method: box.method, draftType: box.draftType, date: box.date, time: box.time, rankMinutes: box.rankMinutes, putForwardMinutes: box.putForwardMinutes,
      responseMinutes: box.responseMinutes, box: box.id, firstTeam: box.firstTeam ?? 0, timer: box.timer !== false };
  }
  const own = (setup.matchSelections as Record<string, LegacyChoice> | undefined)?.[key];
  const choice = setup.matchPerRound ? own : setup.allRoundsMatch as LegacyChoice | undefined;
  return { method: liveMethod(choice?.method), draftType: choice?.draftType ?? null, date: own?.date || choice?.date || "", time: own?.time || choice?.time || "",
    rankMinutes: choice?.rankMinutes, putForwardMinutes: choice?.putForwardMinutes, responseMinutes: choice?.responseMinutes, box: null, firstTeam: 0, timer: true };
}

/** Whether any Match Selection method has been chosen yet (boxes or old settings). */
export function anyMatchChoice(setup: Record<string, unknown>): boolean {
  const boxes = savedBoxes(setup);
  if (boxes) return boxes.length > 0;
  return setup.matchPerRound
    ? Object.values((setup.matchSelections as Record<string, LegacyChoice>) ?? {}).some(choice => !!liveMethod(choice?.method))
    : !!liveMethod((setup.allRoundsMatch as LegacyChoice | undefined)?.method);
}

/** The old settings shown as boxes (nothing is saved until the organizer saves): all-rounds = one box, per-round = one each. */
export function boxesFromLegacy(setup: Record<string, unknown>, keys: string[]): MatchSelectionBox[] {
  const box = (id: string, rounds: string[], choice: LegacyChoice): MatchSelectionBox => {
    const method = (METHODS.includes(choice.method as string) ? choice.method : "Match Draft") as BoxMethod;
    return { id, method, draftType: method === "Match Draft" ? (TYPES.includes(choice.draftType as string) ? choice.draftType as BoxDraftType : "Response") : null,
      rounds, date: choice.date ?? "", time: choice.time ?? "",
      ...(choice.rankMinutes ? { rankMinutes: choice.rankMinutes } : {}), ...(choice.putForwardMinutes ? { putForwardMinutes: choice.putForwardMinutes } : {}),
      ...(choice.responseMinutes ? { responseMinutes: choice.responseMinutes } : {}) };
  };
  if (!setup.matchPerRound) {
    const all = setup.allRoundsMatch as LegacyChoice | undefined;
    if (!liveMethod(all?.method) || !keys.length) return [];
    const merged = keys.map(key => roundMatchChoice(setup, key));
    const sameTime = merged.every(choice => choice.date === merged[0].date && choice.time === merged[0].time);
    return sameTime ? [box("b1", keys, { ...all, date: merged[0].date, time: merged[0].time })]
      : keys.map((key, index) => box(`b${index + 1}`, [key], { ...all, date: merged[index].date, time: merged[index].time }));
  }
  const choices = (setup.matchSelections as Record<string, LegacyChoice>) ?? {};
  return keys.filter(key => !!liveMethod(choices[key]?.method)).map((key, index) => box(`b${index + 1}`, [key], choices[key]));
}

/** Started boxes that aren't confirmed yet (some of their rounds aren't in completedMatchDrafts): the selection is running. */
export function runningBoxIds(setup: Record<string, unknown>): string[] {
  const completed = Array.isArray(setup.completedMatchDrafts) ? setup.completedMatchDrafts as unknown[] : [];
  return Object.entries(startedBoxes(setup)).filter(([, entry]) => entry.rounds.some(key => !completed.includes(key))).map(([id]) => id);
}

const sameRounds = (x: string[], y: string[]) => [...x].sort().join(",") === [...y].sort().join(",");

/**
 * What a Settings save may not change about Match Selection (2026-12-09 hardening), checked by the server against the
 * setup as it is saved now (`before`), never the copy the phone sent:
 *   - a started box keeps its rounds, method, pick type and who puts forward first, and can't be deleted (Reset unlocks it);
 *   - while a box is running, the teams are locked (a changed team would leave placed players on the wrong team).
 */
export function matchSelectionLockError(before: Record<string, unknown>, after: Record<string, unknown>): string | null {
  const beforeBoxes = savedBoxes(before) ?? [];
  const afterBoxes = savedBoxes(after) ?? [];
  for (const id of Object.keys(startedBoxes(before))) {
    const was = beforeBoxes.find(box => box.id === id);
    if (!was) continue;
    const now = afterBoxes.find(box => box.id === id);
    if (!now) return "That match selection has started, so it can't be deleted. Reset it in the Selection Room first.";
    if (!sameRounds(was.rounds, now.rounds) || was.method !== now.method || was.draftType !== now.draftType || (was.firstTeam ?? 0) !== (now.firstTeam ?? 0))
      return "That match selection has started, so its rounds, method and pick type are locked. Reset it in the Selection Room to change them.";
  }
  if (runningBoxIds(before).length && (["submittedTeams", "teamNames", "teamColors"].some((key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)) || (before.teamsSaved === true && after.teamsSaved !== true)))
    return "A match selection is running, so the teams are locked. Reset it in the Selection Room to change the teams.";
  return null;
}

/** A new box id that isn't used yet. */
export function newBoxId(boxes: MatchSelectionBox[]): string {
  for (let n = boxes.length + 1; ; n++) if (!boxes.some(box => box.id === `b${n}`)) return `b${n}`;
}

/**
 * "Pick Matches" (owner 2026-12-15): how the open rounds are grouped into match selections. `open` = round keys in play
 * order that can still move (not played, matches not set, not in a started box).
 */
export type BoxGrouping = "all" | "one" | "two" | "custom";

export function groupingOf(boxes: MatchSelectionBox[], open: string[]): BoxGrouping {
  if (open.length <= 1) return "one";
  const groupOf = (key: string) => boxes.find(b => b.rounds.includes(key))?.id ?? `round:${key}`;
  const runs: { id: string; size: number }[] = [];
  for (const key of open) {
    const id = groupOf(key);
    if (runs.length && runs[runs.length - 1].id === id) runs[runs.length - 1].size++;
    else runs.push({ id, size: 1 });
  }
  if (new Set(runs.map(r => r.id)).size !== runs.length) return "custom";
  if (runs.length === 1) return "all";
  if (runs.every(r => r.size === 1)) return "one";
  if (runs.every((r, i) => r.size === 2 || (i === runs.length - 1 && r.size === 1))) return "two";
  return "custom";
}

/**
 * Regroup the open rounds: all in one box, one per box, or two per box. Each new box keeps the settings of a box its
 * rounds were already in (else `defaults`); started boxes and rounds not in `open` are left alone.
 */
export function regroupBoxes(boxes: MatchSelectionBox[], open: string[], mode: Exclude<BoxGrouping, "custom">, defaults: Omit<MatchSelectionBox, "id" | "rounds">): MatchSelectionBox[] {
  const size = mode === "all" ? Math.max(open.length, 1) : mode === "two" ? 2 : 1;
  const groups: string[][] = [];
  for (let i = 0; i < open.length; i += size) groups.push(open.slice(i, i + size));
  return setGroups(boxes, groups, defaults);
}

/** Custom grouping: each list of round keys becomes one box (settings kept from a box its rounds were in). */
export function setGroups(boxes: MatchSelectionBox[], groups: string[][], defaults: Omit<MatchSelectionBox, "id" | "rounds">): MatchSelectionBox[] {
  const moving = new Set(groups.flat());
  const out = boxes.map(b => ({ ...b, rounds: b.rounds.filter(r => !moving.has(r)) })).filter(b => b.rounds.length);
  for (const rounds of groups.filter(g => g.length)) {
    const base = boxes.find(b => b.rounds.some(r => rounds.includes(r)));
    const { id: _id, rounds: _rounds, ...settings } = base ?? { id: "", rounds: [], ...defaults };
    out.push({ ...settings, id: newBoxId(out), rounds });
  }
  return out;
}

/** Save one box: its rounds leave any other box (a box left empty is dropped); a new box is added. */
export function putBox(boxes: MatchSelectionBox[], box: MatchSelectionBox): MatchSelectionBox[] {
  const others = boxes.filter(b => b.id !== box.id).map(b => ({ ...b, rounds: b.rounds.filter(r => !box.rounds.includes(r)) })).filter(b => b.rounds.length);
  const exists = boxes.some(b => b.id === box.id);
  return exists ? boxes.flatMap(b => b.id === box.id ? [box] : others.filter(o => o.id === b.id)) : [...others, box];
}

/** A round with no match selection settings runs in its own session with this id (owner 2026-12-16). */
export const defaultBoxId = (roundKey: string) => `r${roundKey}`;
