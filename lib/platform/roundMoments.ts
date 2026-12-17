/**
 * Round Moments (project_specs.md "Round Moments", owner approved 2026-12-16): where each PERSON is in a trip right now —
 * Pre-Trip, Pre-Round, Starting Round, Live Round, Post Round, Between Rounds, Post Trip — plus each round's Round Final.
 * Pure, so the server (pushes, Live Activity) and the app (golf box, Golf tab) always agree.
 *
 * The core rules (owner 2026-12-16):
 * - Tee times are the NOTIFICATION schedule; the app never moves them. The organizer turns a round on by hand (one
 *   moment for everyone); each player then presses Start whenever they like; my round ends when I submit.
 * - Things end on facts (a press, a submit), never a hard timer. A round I'm playing stays Live until I submit.
 * - I can't start a new round until I've submitted the one I was playing; the organizer can't turn on Round 2 until
 *   Round 1 has been turned on (or deleted).
 * - Everything is in the trip's time zone: every time here is a trip-local "YYYY-MM-DDTHH:mm".
 */

/** A trip-local time, "YYYY-MM-DDTHH:mm". */
export type Stamp = string;
export type MomentKind = "preTrip" | "preRound" | "starting" | "live" | "postRound" | "between" | "postTrip";
export type DelayKind = "rain" | "frost" | "other";
export type RoundDelay = { kind: DelayKind; reason?: string; since: Stamp };

/** One round of the trip, as one person sees it. */
export interface MomentRound {
  number: number;
  /** "YYYY-MM-DD" (null = no day set yet). */
  date: string | null;
  /** Deleted in Golf Schedule / Delete completely: skipped by everything. */
  deleted?: boolean;
  /** When the organizer turned the round on (null = not yet). */
  turnedOnAt: Stamp | null;
  /** A Live Round settings delay that's on now (null = none). */
  delay?: RoundDelay | null;
  /** When the LAST person in the round submitted (Round Final); null = still outstanding. */
  finalAt: Stamp | null;
  /** My part in the round; null = I'm not in it (sitting out). */
  me: { teeAt: Stamp | null; startedAt: Stamp | null; submittedAt: Stamp | null; groupDoneAt: Stamp | null;
    /** When everyone ELSE in my group had submitted (my submit reminders count from it). */ othersDoneAt?: Stamp | null } | null;
  /** Every delay this round had (Live Round settings), for the delay / resume pushes; `until` null = still on. */
  delayLog?: { kind: DelayKind; reason?: string; since: Stamp; until: Stamp | null }[];
  /** The course, for the night-before push. */
  course?: string | null;
}

export interface MomentsInput {
  now: Stamp;
  rounds: MomentRound[];
  /** The trip's last day "YYYY-MM-DD": after it the trip is over even if a card is still out. */
  tripEndDate?: string | null;
  /** Marked Withdrawn (WD): rounds I hadn't started by then are not mine; the one I was playing ends then. */
  withdrawnAt?: Stamp | null;
}

export interface RoundMoment {
  kind: MomentKind;
  /** The round the moment is about (live / starting / pre / post: that round; between: the next one). */
  round: number | null;
  /** My next round after `round` (or after the last one I played). */
  next: number | null;
  /** My tee time for `round` (the countdown / reminders); null = TBD. */
  teeAt: Stamp | null;
  /** The round is on hold (Live Round settings delay). */
  suspended: RoundDelay | null;
  /** A later round the organizer already turned on that opens only after I submit `round` (C2). */
  waiting: number | null;
  /** Rounds that are Round Final (everyone submitted). */
  finals: number[];
}

/** Starting Round opens this long before MY tee time (or when the organizer turns the round on). */
export const STARTING_MINUTES = 30;
/** Post Round shows my result this long after I submit. */
export const POST_ROUND_MINUTES = 60;

/** Minutes from `a` to `b` (both trip-local stamps; negative = b is earlier). */
export function minutesBetween(a: Stamp, b: Stamp): number {
  const at = (s: Stamp) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +(s.slice(11, 13) || 0), +(s.slice(14, 16) || 0));
  return (at(b) - at(a)) / 60000;
}
const dayOf = (s: Stamp) => s.slice(0, 10);

/** My rounds in play order: not deleted, and (after a WD) only those I had started by then. */
function myRounds(input: MomentsInput): (MomentRound & { me: NonNullable<MomentRound["me"]> })[] {
  const wd = input.withdrawnAt ?? null;
  return input.rounds
    .filter((r) => !r.deleted && r.me && !(wd && (!r.me.startedAt || r.me.startedAt > wd)))
    .map((r) => {
      const me = r.me!;
      // WD mid-round: that round ends for me when I withdrew.
      return wd && me.startedAt && !me.submittedAt ? { ...r, me: { ...me, submittedAt: wd } } : { ...r, me };
    })
    .sort((a, b) => a.number - b.number);
}

/** Where I am in the trip right now. */
export function roundMoment(input: MomentsInput): RoundMoment {
  const { now } = input;
  const finals = input.rounds.filter((r) => !r.deleted && r.finalAt).map((r) => r.number).sort((a, b) => a - b);
  const mine = myRounds(input);
  const base = { finals, waiting: null as number | null, suspended: null as RoundDelay | null };
  const nextAfter = (n: number) => mine.find((r) => r.number > n && !r.me.startedAt && !r.me.submittedAt)?.number ?? null;
  const later = (n: number) => input.rounds.find((r) => !r.deleted && r.number > n && r.turnedOnAt && r.me && !r.me.startedAt);

  // 1. Live: a round I started and haven't submitted (facts first; it stays Live however long it runs).
  const live = mine.find((r) => r.me.startedAt && !r.me.submittedAt);
  if (live) return { ...base, kind: "live", round: live.number, next: nextAfter(live.number), teeAt: live.me.teeAt, suspended: live.delay ?? null, waiting: later(live.number)?.number ?? null };

  // 2. My next round: the first one I haven't started.
  const upcoming = mine.find((r) => !r.me.startedAt && !r.me.submittedAt) ?? null;
  const played = mine.filter((r) => r.me.submittedAt).sort((a, b) => (a.me.submittedAt! < b.me.submittedAt! ? -1 : 1));
  const last = played[played.length - 1] ?? null;

  // 3. Starting Round: the organizer turned it on, or it's within 30 min of (or past) my tee time on its day.
  if (upcoming) {
    const tee = upcoming.me.teeAt;
    const near = tee !== null && minutesBetween(now, tee) <= STARTING_MINUTES;
    const roundDay = upcoming.date !== null && upcoming.date <= dayOf(now);
    if ((upcoming.turnedOnAt && upcoming.turnedOnAt <= now) || (near && roundDay)) {
      return { ...base, kind: "starting", round: upcoming.number, next: nextAfter(upcoming.number), teeAt: tee, suspended: upcoming.delay ?? null };
    }
  }

  // 4. Post Round: my result shows for 60 min after I submit (the next round's Starting Round takes over sooner).
  if (last && minutesBetween(last.me.submittedAt!, now) < POST_ROUND_MINUTES) {
    return { ...base, kind: "postRound", round: last.number, next: upcoming?.number ?? null, teeAt: last.me.teeAt };
  }

  // 5. A next round ahead: Pre-Round on its day (before I've played today), else Between Rounds / Pre-Trip.
  if (upcoming) {
    const today = upcoming.date !== null && upcoming.date === dayOf(now);
    const playedToday = played.some((r) => dayOf(r.me.submittedAt!) === dayOf(now));
    const kind: MomentKind = today && !playedToday ? "preRound" : played.length ? "between" : "preTrip";
    return { ...base, kind, round: upcoming.number, next: nextAfter(upcoming.number), teeAt: upcoming.me.teeAt };
  }

  // 6. Nothing left for me: Post Trip once every round is final (or the trip's last day is over); until then I'm
  //    between rounds, waiting for the last groups.
  const open = input.rounds.filter((r) => !r.deleted && !r.finalAt);
  const over = !open.length || (!!input.tripEndDate && dayOf(now) > input.tripEndDate);
  if (!mine.length && !over) return { ...base, kind: "preTrip", round: null, next: null, teeAt: null };
  return { ...base, kind: over ? "postTrip" : "between", round: null, next: null, teeAt: null };
}

/** The organizer turning on round `n` (rounds go in order, owner 2026-12-16): blocked while an earlier round is still off. */
export function canTurnOnRound(rounds: Pick<MomentRound, "number" | "deleted" | "turnedOnAt">[], n: number): { ok: true } | { ok: false; blockedBy: number } {
  const earlier = rounds.filter((r) => !r.deleted && r.number < n && !r.turnedOnAt).sort((a, b) => a.number - b.number)[0];
  return earlier ? { ok: false, blockedBy: earlier.number } : { ok: true };
}
/** What the organizer sees when a round is blocked. */
export const turnOnBlockedText = (blockedBy: number, n: number) =>
  `It looks like Round ${blockedBy} hasn't been started yet. You can't start Round ${n} until Round ${blockedBy} has been started.`;

export type StartCheck = { ok: true } | { ok: false; why: "notOn" | "sittingOut" | "submitPrevious" | "done" | "withdrawn"; round?: number };
/** Can I press Start on round `n`? It must be turned on, mine, and every round I started before it submitted. */
export function canStartMyRound(input: MomentsInput, n: number): StartCheck {
  const round = input.rounds.find((r) => r.number === n && !r.deleted);
  if (!round?.turnedOnAt) return { ok: false, why: "notOn" };
  if (!round.me) return { ok: false, why: "sittingOut" };
  if (input.withdrawnAt) return { ok: false, why: "withdrawn" };
  if (round.me.startedAt || round.me.submittedAt) return { ok: false, why: "done" };
  const open = input.rounds.find((r) => !r.deleted && r.number !== n && r.me?.startedAt && !r.me.submittedAt);
  return open ? { ok: false, why: "submitPrevious", round: open.number } : { ok: true };
}

/** A group counts as started on the leaderboards when all but one of its players have pressed Start (3 of 4, 1 of 2). */
export const groupCountsStarted = (pressed: number, groupSize: number) => groupSize > 0 && pressed >= Math.max(1, groupSize - 1);

/** A hole is complete only when EVERY player in the group has entered a score on it. */
export const holeComplete = (groupPlayers: string[], scoredOnHole: Iterable<string>) => {
  const scored = new Set(scoredOnHole);
  return groupPlayers.length > 0 && groupPlayers.every((p) => scored.has(p));
};

/** A competition locks when its first counting round is turned on (each comp on its own, owner 2026-12-16). */
export const compLocked = (rounds: Pick<MomentRound, "number" | "deleted" | "turnedOnAt">[], countingRounds: number[]) =>
  rounds.some((r) => !r.deleted && countingRounds.includes(r.number) && !!r.turnedOnAt);

/**
 * The lock screen shows one thing (E5 / E6): a round I'm playing, else the one starting soonest, else Post Round
 * results, else the next thing today. Returns the index of the most relevant, or null when none should show.
 */
export function mostRelevant(items: { moment: RoundMoment; date?: string | null }[], now: Stamp): number | null {
  const rank = (m: RoundMoment, date: string | null | undefined): number | null =>
    m.kind === "live" ? 0 : m.kind === "starting" ? 1 : m.kind === "postRound" ? 2 : (m.kind === "preRound" || m.kind === "between") && date === dayOf(now) ? 3 : null;
  let best: number | null = null;
  let bestKey: [number, string] | null = null;
  for (let i = 0; i < items.length; i++) {
    const r = rank(items[i].moment, items[i].date);
    if (r === null) continue;
    const key: [number, string] = [r, items[i].moment.teeAt ?? "9999"];
    if (!bestKey || key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) { best = i; bestKey = key; }
  }
  return best;
}

const MOMENT_NAMES: Record<MomentKind, string> = { preTrip: "Pre-Trip", preRound: "Pre-Round", starting: "Starting Round", live: "Live Round", postRound: "Post Round", between: "Between Rounds", postTrip: "Post Trip" };
/** Plain words for the simulator and logs: "Between Rounds, Round 3 tees off 13:40". */
export function momentLabel(m: RoundMoment): string {
  const tee = m.teeAt ? ` tees off ${m.teeAt.slice(11, 16)}` : "";
  const parts = [MOMENT_NAMES[m.kind]];
  if (m.kind === "live") parts.push(`Round ${m.round}${m.suspended ? `, play suspended (${m.suspended.kind === "other" ? m.suspended.reason || "delay" : `${m.suspended.kind} delay`})` : ""}${m.waiting ? `, Round ${m.waiting} opens after you submit` : ""}`);
  else if (m.kind === "postRound") parts.push(`Round ${m.round} done${m.next ? `, Round ${m.next} next` : ""}`);
  else if (m.round !== null) parts.push(`Round ${m.round}${tee || ", tee time TBD"}`);
  return parts.join(", ");
}

/** "7:30 AM" from a stamp. */
export function clockText(stamp: Stamp): string {
  const h = +stamp.slice(11, 13), m = stamp.slice(14, 16);
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}
function addMinutes(stamp: Stamp, minutes: number): Stamp {
  const at = Date.UTC(+stamp.slice(0, 4), +stamp.slice(5, 7) - 1, +stamp.slice(8, 10), +(stamp.slice(11, 13) || 0), +(stamp.slice(14, 16) || 0));
  return new Date(at + minutes * 60000).toISOString().slice(0, 16);
}
/** A steady "random" minute 0-59 for one person + day (the night-before push lands at a random time 6-7 pm). */
function minuteFor(seed: string): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 60;
}

export type MomentPush = { at: Stamp; kind: "nightBefore" | "teeSoon" | "roundLive" | "delay" | "resume" | "submitReminder" | "groupDone" | "roundFinal" | "tripFinal"; round: number | null; text: string };
export const NIGHT_BEFORE_LINES = [
  "Charge those phones tonight 🔋",
  "Phones on the charger, clubs in the car 🔋⛳",
  "Big day tomorrow. Charge up tonight 🔋",
];

/**
 * The pushes one person gets from the moments, up to now (project_specs.md "Round Moments" notifications), newest first.
 * Each fires once: night before (random 6-7 pm, phone-charging line + the round), tee time in 30 min (only if I hadn't
 * started), round is live (organizer turned it on, everyone at once), delay / resume, submit reminders 15 + 30 min after
 * the rest of my group submitted, my group is done, round final, trip final.
 */
export function momentPushes(input: MomentsInput & { seed: string }): MomentPush[] {
  const { now } = input;
  const out: MomentPush[] = [];
  const rounds = input.rounds.filter((r) => !r.deleted).sort((a, b) => a.number - b.number);
  const firstOfDay = new Set<number>();
  const seenDays = new Set<string>();
  for (const r of rounds) if (r.me && r.date && !seenDays.has(r.date)) { seenDays.add(r.date); firstOfDay.add(r.number); }
  for (const r of rounds) {
    const me = r.me;
    if (me && r.date && firstOfDay.has(r.number)) {
      const at = addMinutes(`${addMinutes(`${r.date}T00:00`, -24 * 60).slice(0, 10)}T18:00`, minuteFor(`${input.seed}:${r.date}`));
      const line = NIGHT_BEFORE_LINES[minuteFor(`${input.seed}:${r.date}:line`) % NIGHT_BEFORE_LINES.length];
      out.push({ at, kind: "nightBefore", round: r.number, text: `${line} Round ${r.number} tees off ${me.teeAt ? clockText(me.teeAt) : "tomorrow"}${r.course ? ` at ${r.course}` : ""}.` });
    }
    if (me?.teeAt) {
      const at = addMinutes(me.teeAt, -STARTING_MINUTES);
      if (!me.startedAt || me.startedAt > at) out.push({ at, kind: "teeSoon", round: r.number, text: `Round ${r.number} tees off in 30 min (${clockText(me.teeAt)}).` });
    }
    if (r.turnedOnAt) out.push({ at: r.turnedOnAt, kind: "roundLive", round: r.number, text: `Round ${r.number} is live. Press Start when you tee off.` });
    for (const d of r.delayLog ?? []) {
      const what = d.kind === "other" ? (d.reason || "a delay") : `${d.kind} delay`;
      out.push({ at: d.since, kind: "delay", round: r.number, text: `Round ${r.number}: ${what}. We'll let you know when play resumes.` });
      if (d.until) out.push({ at: d.until, kind: "resume", round: r.number, text: `Play has resumed in Round ${r.number}.` });
    }
    if (me?.othersDoneAt && me.startedAt) for (const wait of [15, 30]) {
      const at = addMinutes(me.othersDoneAt, wait);
      if (!me.submittedAt || me.submittedAt > at) out.push({ at, kind: "submitReminder", round: r.number, text: `Your group is waiting on you. Submit your Round ${r.number} card.` });
    }
    if (me?.groupDoneAt) out.push({ at: me.groupDoneAt, kind: "groupDone", round: r.number, text: `Your group is done with Round ${r.number}.` });
    if (r.finalAt) out.push({ at: r.finalAt, kind: "roundFinal", round: r.number, text: `Round ${r.number} is final. See the results.` });
  }
  if (rounds.length && rounds.every((r) => r.finalAt)) {
    const at = rounds.map((r) => r.finalAt!).sort().pop()!;
    out.push({ at, kind: "tripFinal", round: null, text: "The trip is final. See who won." });
  }
  return out.filter((p) => p.at <= now).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

/**
 * Which round a withdrawal belongs to (Round Moments Step 5c), from what the app knows: the player is in today's
 * turned-on round and hasn't submitted it → that round (and their match there gets Forfeit / Nullify); otherwise the
 * next round they haven't played (today's if not started yet, else the first later one). `rounds` = the schedule.
 */
export function withdrawalRound(input: { today: string; rounds: { number: number; date: string | null }[];
  todayRound: { number: number; turnedOn: boolean; inIt: boolean; submitted: boolean } | null }): { round: number; inMatch: boolean } {
  const t = input.todayRound;
  if (t && t.turnedOn && t.inIt && !t.submitted) return { round: t.number, inMatch: true };
  const ordered = [...input.rounds].sort((a, b) => a.number - b.number);
  // Today's rounds before today's scoring round are played; that round counts only if it hasn't been turned on.
  const next = ordered.find((r) => (r.date ?? "") > input.today
    || (r.date === input.today && (!t || r.number > t.number || (r.number === t.number && !t.submitted && !t.turnedOn))));
  return { round: Math.min(62, next?.number ?? (ordered.at(-1)?.number ?? 0) + 1), inMatch: false };
}
