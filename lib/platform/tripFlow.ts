/**
 * The trip's flow: who may press what, in order (owner 2027-01-01,
 * docs/superpowers/specs/2027-01-01-trip-day-start-end-design.md).
 *
 * Golf context: the ORGANIZER (or a co-organizer) runs a trip by hand, top to bottom, like a timeline:
 *   Start Trip Comp → Start Day 1 → Turn On each of the day's rounds → End each round → End Day 1 → Start Day 2 → …
 *   → End Trip Comp.
 * It ladders: each step waits for the one above it, so a trip can never get out of order.
 * - A day starts only after the trip comp is started and the day before is ended.
 * - A round is turned on only inside a day that is started and not ended. Rounds in the same day do NOT wait for each
 *   other: Round 2 can be on while Round 1 is still being played.
 * - A round ends only when every player in it has submitted their card. (A player who stopped playing is marked
 *   withdrawn, and a round never waits for a withdrawn player.)
 * - A day ends only when every one of its rounds is ended.
 * - The trip comp ends only when every day is ended. It can be reopened afterwards, so a mistake is never final.
 * Nothing here moves by the clock or the calendar. Starting and ending a day is the organizer's own saved flip
 * (`daysStarted` / `daysEnded` in Trip Settings, by golf day), never worked out from its rounds.
 *
 * A trip with no competition has no Start / End Trip Comp; its days and rounds ladder the same way.
 *
 * Pure. The server checks every step with this (so an old app, or two organizers pressing at once, gets the same
 * refusal), and the app draws what it answers. `why` is what to tell the organizer when a step is not allowed yet;
 * `why: null` with `allowed: false` means the step is not there to press (already done, or not applicable).
 */
export type Step = { allowed: boolean; why: string | null };

/** One player in a round: submitted (with their round score), live (with the holes they are through), or not started. */
export type FlowPlayer = { id: string; name: string; state: "submitted" | "live" | "notStarted"; thru: number | null; score: number | null };

export type FlowRoundFacts = { number: number; slotKey: string; course: string; turnedOn: boolean; /** The organizer ended it (official). */ ended: boolean; players: FlowPlayer[] };
export type FlowDayFacts = { /** The golf day's key in Trip Settings (its day index, as text). */ key: string; date: string; started: boolean; ended: boolean; rounds: FlowRoundFacts[] };
export type FlowFacts = { comp: { has: boolean; started: boolean; ended: boolean }; days: FlowDayFacts[] };

export type FlowRound = FlowRoundFacts & { turnOn: Step; end: Step; reopen: Step };
export type FlowDay = Omit<FlowDayFacts, "rounds"> & { /** Day 1, Day 2… among the days that have a round. */ number: number; start: Step; end: Step; reopen: Step; rounds: FlowRound[] };
export type TripFlow = { comp: FlowFacts["comp"] & { start: Step; end: Step; reopen: Step }; days: FlowDay[] };

const yes: Step = { allowed: true, why: null };
const gone: Step = { allowed: false, why: null };
const wait = (why: string): Step => ({ allowed: false, why });

/** "Cade", "Cade and Cam", "Cade, Cam and 2 more". */
function names(list: string[]): string {
  if (list.length <= 2) return list.join(" and ");
  return `${list[0]}, ${list[1]} and ${list.length - 2} more`;
}

/** Every step of the trip with whether it can be pressed now, and if not, what has to happen first. */
export function tripFlow(facts: FlowFacts): TripFlow {
  const { comp } = facts;
  // Only days with a round are steps. A travel day has nothing to start or end.
  const dayFacts = facts.days.filter((d) => d.rounds.length > 0);
  const inOrder = dayFacts.flatMap((d) => d.rounds).sort((a, b) => a.number - b.number);
  const compWhy = comp.has && !comp.started ? "Start the Trip Comp first." : comp.has && comp.ended ? "The trip comp has ended. Reopen it first." : null;

  const days = dayFacts.map((day, index): FlowDay => {
    const number = index + 1;
    const before = dayFacts[index - 1], after = dayFacts[index + 1];
    const rounds = day.rounds.map((round): FlowRound => {
      const out = round.players.filter((p) => p.state !== "submitted");
      const turnOn: Step = round.turnedOn ? gone
        : compWhy ? wait(compWhy)
        : !day.started ? wait(`Start Day ${number} first.`)
        : day.ended ? wait(`Day ${number} has ended. Reopen it first.`)
        // Rounds are turned on in order (the database's own rule, golf_trip_round_moments.sql): the one before must be on.
        : inOrder[inOrder.indexOf(round) - 1]?.turnedOn === false ? wait(`Turn on Round ${inOrder[inOrder.indexOf(round) - 1].number} first.`)
        : yes;
      const end: Step = round.ended || !round.turnedOn ? gone
        : !round.players.length ? wait(`No one is in Round ${round.number} yet.`)
        : out.length ? wait(`Still out: ${names(out.map((p) => p.name))}. Every card has to be in before Round ${round.number} can end.`)
        : yes;
      const reopen: Step = !round.ended ? gone
        : comp.has && comp.ended ? wait("Reopen the Trip Comp first.")
        : day.ended ? wait(`Reopen Day ${number} first.`)
        : yes;
      return { ...round, turnOn, end, reopen };
    });
    const open = day.rounds.filter((r) => !r.ended);
    const start: Step = day.started ? gone
      : compWhy ? wait(compWhy)
      : before && !before.ended ? wait(`End Day ${number - 1} first.`)
      : yes;
    const end: Step = day.ended || !day.started ? gone
      : open.length ? wait(open.some((r) => !r.turnedOn)
        ? `Round ${open.find((r) => !r.turnedOn)!.number} has not been played. Turn it on, or take it off the Golf Schedule.`
        : `End Round ${open[0].number} first.`)
      : yes;
    const reopen: Step = !day.ended ? gone
      : comp.has && comp.ended ? wait("Reopen the Trip Comp first.")
      : after?.started ? wait(`Day ${number + 1} has started.`)
      : yes;
    const { rounds: _rounds, ...rest } = day;
    return { ...rest, number, start, end, reopen, rounds };
  });

  const openDay = days.find((d) => !d.ended);
  const anythingOn = dayFacts.some((d) => d.started || d.rounds.some((r) => r.turnedOn));
  return {
    comp: {
      ...comp,
      start: comp.has && !comp.started ? yes : gone,
      end: !comp.has || !comp.started || comp.ended ? gone
        : !days.length ? wait("Add a round to the Golf Schedule first.")
        : openDay ? wait(openDay.started ? `End Day ${openDay.number} first.` : `Day ${openDay.number} has not been played. Start it, or take its rounds off the Golf Schedule.`)
        : yes,
      // An ended comp can be reopened. One started by mistake can be undone while nothing under it has begun.
      reopen: !comp.has ? gone : comp.ended ? yes : comp.started && !anythingOn ? yes : gone,
    },
    days,
  };
}

/** The day a round is in, and the round, by round number. Null = no such round. */
export function flowRound(flow: TripFlow, roundNumber: number): { day: FlowDay; round: FlowRound } | null {
  for (const day of flow.days) { const round = day.rounds.find((r) => r.number === roundNumber); if (round) return { day, round }; }
  return null;
}

/** A day by its Trip Settings key. */
export const flowDay = (flow: TripFlow, key: string): FlowDay | null => flow.days.find((d) => d.key === key) ?? null;

/** The organizer's saved day flips, by golf day key. */
export function dayMarks(values: Record<string, unknown>): { started: Record<string, boolean>; ended: Record<string, boolean> } {
  const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, boolean> : {});
  return { started: record(values.daysStarted), ended: record(values.daysEnded) };
}

/**
 * The flow's own marks in Trip Settings. They change only through the flow's server steps, never through an ordinary
 * settings save: `settingsKeepFlow` is what the settings save checks.
 */
export const FLOW_FLAGS = ["compStarted", "compEnded"] as const;
export const FLOW_DAY_RECORDS = ["daysStarted", "daysEnded"] as const;
export const FLOW_ROUND_RECORDS = ["roundsFinal", "endedEarly"] as const;

const onCount = (value: unknown) => (value && typeof value === "object" ? Object.values(value as Record<string, unknown>).filter((v) => v === true).length : 0);
const onKeys = (value: unknown) => (value && typeof value === "object" ? Object.entries(value as Record<string, unknown>).filter(([, v]) => v === true).map(([k]) => k).sort().join(",") : "");

/**
 * Does an ordinary settings save leave the flow's marks alone? The trip and day flips must be exactly as saved. The
 * per-round marks are kept by round slot, and removing an earlier round that day moves a later round's slot, so for
 * those only the NUMBER of rounds marked must be the same: none may be added or dropped.
 */
export function settingsKeepFlow(saved: Record<string, unknown>, next: Record<string, unknown>): boolean {
  for (const flag of FLOW_FLAGS) if ((saved[flag] === true) !== (next[flag] === true)) return false;
  for (const record of FLOW_DAY_RECORDS) if (onKeys(saved[record]) !== onKeys(next[record])) return false;
  for (const record of FLOW_ROUND_RECORDS) if (onCount(saved[record]) !== onCount(next[record])) return false;
  return true;
}
