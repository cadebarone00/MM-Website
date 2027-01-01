/**
 * Timed phone notifications (project_specs.md "Expo app Step 6", part 6c). Pure and unit-tested: what is due right now
 * for one trip. The 5-minute timer (app/api/internal/push-reminders) calls these and sends each one once.
 * Every time here is TRIP-LOCAL ("2027-04-22T08:10", no zone), read in the trip's time zone (golf_trips.time_zone).
 */
import { defaultRoundComp, fillOpenPlaces, groupOfMatch, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import { teamWinOf } from "@/lib/platform/teamWin";
import { minutesUntil, teeClock } from "./format.ts";

export const DEFAULT_TRIP_TIME_ZONE = "America/Chicago";
/** Tee time: sent when it's 20–35 minutes away ("Tee time in 30 minutes"); the timer runs every 5 minutes. */
export const TEE_WINDOW: [number, number] = [20, 35];
/** Start round (spec "Start round"): sent 0–5 minutes before a group's tee time, to a group that hasn't started. */
export const START_WINDOW: [number, number] = [0, 5];
/** Draft: sent when it's 8–20 minutes away ("The draft starts in 15 minutes"). */
export const DRAFT_WINDOW: [number, number] = [8, 20];

/** A real IANA time zone this server knows. */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || !/^[A-Za-z]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(value)) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }); return true; } catch { return false; }
}

/** The wall clock in a time zone, as "YYYY-MM-DDTHH:mm". */
export function localNow(timeZone: string, now: Date): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Strictly in the future and inside the window (minutesUntil never goes below 0, so check the order of the times too). */
const inWindow = (at: string, nowLocal: string, [low, high]: [number, number]) => at > nowLocal && minutesUntil(at, nowLocal) > low && minutesUntil(at, nowLocal) <= high;

export type TeeReminder = { key: string; players: string[]; round: number; course: string; time: string };

/**
 * Tee times due now. Each round slot's groups (setup `teeTimes[slot][group]` "HH:MM") go to that group's players: the
 * players placed in it (`teePlayers`) and the players of the matches it holds (`teeMatches`: match m plays in tee time
 * ⌊m ÷ matches per tee time⌋). Player numbers are places in `memberIds` (the trip's members in join order, the order the
 * setup editors use); a place with no account (null) is skipped.
 */
export function dueTeeTimes(tripId: string, values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], nowLocal: string): TeeReminder[] {
  return dueTeeGroups("tee", TEE_WINDOW, tripId, values, basis, memberIds, nowLocal);
}

/** "Start your round" notifications due now (START_WINDOW); the timer then drops players whose group already started. */
export function dueStartPrompts(tripId: string, values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], nowLocal: string): TeeReminder[] {
  return dueTeeGroups("start", START_WINDOW, tripId, values, basis, memberIds, nowLocal);
}

function dueTeeGroups(prefix: string, window: [number, number], tripId: string, values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], nowLocal: string): TeeReminder[] {
  const out: TeeReminder[] = [];
  for (const slot of tripSchedule(values, basis).slots) {
    slot.teeTimes.forEach((time, group) => {
      if (!time) return;
      const at = `${slot.date}T${time}`;
      if (!inWindow(at, nowLocal, window)) return;
      const players = teeGroupPlayers(values, slot.key, group, memberIds);
      if (players.length) out.push({ key: `${prefix}:${tripId}:${slot.key}:${group}:${at}`, players, round: slot.number, course: slot.course, time: teeClock(at) });
    });
  }
  return out;
}

/** The accounts in one tee time group (see dueTeeTimes): its placed players plus the players of the matches it holds. */
function teeGroupPlayers(values: Record<string, unknown>, slotKey: string, group: number, memberIds: (string | null)[]): string[] {
  return accountsIn(teeGroupPlaces(values, slotKey, memberIds)[group] ?? [], memberIds);
}
const accountsIn = (places: number[], memberIds: (string | null)[]) => [...new Set(places.flatMap((p) => (Number.isInteger(p) && memberIds[p] ? [memberIds[p] as string] : [])))];

/**
 * The player places in each of a round's groups: its placed players plus the players of the matches it holds. Which
 * group a match plays in follows the groups' sizes (owner 2026-12-31: 2-somes, 3-somes, 4-somes; see groupOfMatch), and
 * a group's open places go to players in no group (a 3-some's extra player: fillOpenPlaces). As many groups as the
 * round's tee times, placed players and matches need.
 */
function teeGroupPlaces(values: Record<string, unknown>, slotKey: string, memberIds: (string | null)[]): number[][] {
  const placed = (values.teePlayers as Record<string, Record<string, number[]>> | undefined)?.[slotKey] ?? {};
  const matches = (values.teeMatches as Record<string, Record<string, { a?: number[]; b?: number[] }>> | undefined)?.[slotKey] ?? {};
  const sizes = (values.groupSizes as Record<string, number[]> | undefined)?.[slotKey];
  const format = ((values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slotKey] ?? defaultRoundComp(0)).format;
  const times = (values.teeTimes as Record<string, string[]> | undefined)?.[slotKey] ?? [];
  const count = Math.max(0, times.length, ...Object.keys(placed).map((g) => Number(g) + 1).filter(Number.isInteger),
    ...Object.keys(matches).map((m) => groupOfMatch(format, Number(m), sizes) + 1).filter(Number.isInteger));
  const groups = Array.from({ length: count }, (_, group) => new Set<number>(placed[group] ?? []));
  for (const [match, sides] of Object.entries(matches)) {
    const group = groupOfMatch(format, Number(match), sizes);
    if (groups[group]) [...(sides?.a ?? []), ...(sides?.b ?? [])].forEach((p) => groups[group].add(p));
  }
  return fillOpenPlaces(groups.map((group) => [...group]), sizes, memberIds.flatMap((id, place) => (id ? [place] : [])));
}

/** One round's tee time groups, in tee time order (Start round): each slot's time ("YYYY-MM-DDTHH:mm", null = no time yet)
 *  and its players' profile ids. Empty when the round isn't on the schedule. */
export function roundTeeGroups(values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], roundNumber: number): { at: string | null; players: string[] }[] {
  const slot = tripSchedule(values, basis).slots.find((s) => s.number === roundNumber);
  if (!slot) return [];
  // Confirmed Match Selection groups count too (owner 2026-12-16), so a round with no tee times still scores in its groups.
  return teeGroupPlaces(values, slot.key, memberIds).map((places, group) => ({ at: slot.teeTimes[group] ? `${slot.date}T${slot.teeTimes[group]}` : null, players: accountsIn(places, memberIds) }));
}

/** One trip round for one player (Live Activity S3): when it is, where, and my group's tee time (null = not set / not placed). */
export type MyTripRound = { number: number; date: string; course: string; teeAt: string | null };

/** Every round on the trip's schedule, with `profileId`'s own tee time from the group they're in. */
export function myTripRounds(values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], profileId: string): MyTripRound[] {
  return tripSchedule(values, basis).slots.map((slot) => {
    const group = slot.teeTimes.findIndex((time, index) => !!time && teeGroupPlayers(values, slot.key, index, memberIds).includes(profileId));
    return { number: slot.number, date: slot.date, course: slot.course, teeAt: group >= 0 ? `${slot.date}T${slot.teeTimes[group]}` : null };
  });
}

/** The trip's members as setup player places (join order); only the organizer and accepted members have an account there. */
export function tripPlaceIds(members: { profile_id: string | null; invitation_status: string; role: string }[]): (string | null)[] {
  return members.map((m) => (m.role === "organizer" || m.invitation_status === "accepted" ? m.profile_id : null));
}

/** The draft, when one is scheduled (`draftDate` + `draftTime`) and it's due now. */
export function dueDraft(tripId: string, values: Record<string, unknown>, nowLocal: string): { key: string; time: string } | null {
  const date = values.draftDate, time = values.draftTime;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  if (values.teamSelection !== undefined && values.teamSelection !== "Draft") return null;
  const at = `${date}T${time}`;
  return inWindow(at, nowLocal, DRAFT_WINDOW) ? { key: `draft:${tripId}:${at}`, time: teeClock(at) } : null;
}

export type MatchReminder = { key: string; round: number; course: string; when: "tomorrow" | "today" };
const dayBefore = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const hoursBefore = (at: string, hours: number) => { const d = new Date(`${at}:00Z`); d.setUTCHours(d.getUTCHours() - hours); return d.toISOString().slice(0, 16); };

/**
 * "Pick your matches" (owner 2026-12-16): a 2 Teams trip's match-play round whose matches aren't confirmed yet. Sent
 * 6:00 PM the evening before the round, and 3 hours before its first tee time (8:00 AM that day with no tee time). Due
 * from that time until the round starts; the job sends each key once. When both are due (the job caught up late), only
 * the "today" one goes out.
 */
export function dueMatchReminders(tripId: string, values: Record<string, unknown>, basis: SetupBasis, nowLocal: string): MatchReminder[] {
  if ((values.localCompetitionType as { team?: unknown } | undefined)?.team !== "2 Teams") return [];
  // Won on strokes: no matches to pick (owner 2026-12-16).
  if (teamWinOf(values).by !== "points") return [];
  const included = (values.compRounds as Record<string, boolean> | undefined) ?? {};
  const formats = (values.compFormats as Record<string, RoundCompSettings> | undefined) ?? {};
  const done = Array.isArray(values.completedMatchDrafts) ? values.completedMatchDrafts as string[] : [];
  const out: MatchReminder[] = [];
  for (const slot of tripSchedule(values, basis).slots) {
    if (!slot.date || included[slot.key] === false || done.includes(slot.key)) continue;
    if ((formats[slot.key] ?? defaultRoundComp(0)).matchType !== "Match Play") continue;
    const first = slot.teeTimes.filter((t): t is string => !!t).sort()[0];
    const start = first ? `${slot.date}T${first}` : `${slot.date}T23:59`;
    if (nowLocal >= start) continue;
    const soon = first ? hoursBefore(start, 3) : `${slot.date}T08:00`;
    const eve = `${dayBefore(slot.date)}T18:00`;
    const when = nowLocal >= soon ? "today" : nowLocal >= eve ? "tomorrow" : null;
    if (when) out.push({ key: `matches:${tripId}:${slot.key}:${when}`, round: slot.number, course: slot.course, when });
  }
  return out;
}

/**
 * Night before (Round Moments Step 4, owner 2026-12-16 "D7"): everyone playing tomorrow gets ONE push at a random minute
 * between 6 and 7 pm trip time (the same minute all evening for one trip + day, so the 5-minute timer finds it), with
 * their first round tomorrow. Due from that minute until 8 pm, so a late timer still catches it. Each player once a day.
 */
export type NightBefore = { key: string; players: string[]; round: number; course: string; time: string };
export function nightBeforeMinute(tripId: string, date: string): number {
  let hash = 0;
  for (const char of `${tripId}:${date}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 60;
}
export function dueNightBefore(tripId: string, values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], nowLocal: string): NightBefore[] {
  const hour = Number(nowLocal.slice(11, 13)), minute = Number(nowLocal.slice(14, 16));
  const tomorrow = (() => { const d = new Date(`${nowLocal.slice(0, 10)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
  if (hour < 18 || hour >= 20 || (hour === 18 && minute < nightBeforeMinute(tripId, tomorrow))) return [];
  const slots = tripSchedule(values, basis).slots.filter((s) => s.date === tomorrow).sort((a, b) => a.number - b.number);
  const told = new Set<string>();
  const everyone = memberIds.filter((id): id is string => !!id);
  const out: NightBefore[] = [];
  for (const slot of slots) {
    const groups = roundTeeGroups(values, basis, memberIds, slot.number).filter((g) => g.players.length);
    // No groups placed yet: everyone on the trip, with the round's first tee time.
    const list = groups.length ? groups : [{ at: slot.teeTimes[0] ? `${slot.date}T${slot.teeTimes[0]}` : null, players: everyone }];
    list.forEach((group, index) => {
      const players = group.players.filter((id) => !told.has(id));
      players.forEach((id) => told.add(id));
      if (players.length) out.push({ key: `night:${tripId}:${tomorrow}:${slot.number}:${index}`, players, round: slot.number, course: slot.course, time: group.at ? teeClock(group.at) : "time TBD" });
    });
  }
  return out;
}

/**
 * "Your group is waiting on you" (Round Moments Step 4, owner B4): 15 and 30 minutes after everyone ELSE in my group
 * submitted, if my card still isn't in. Windows are 10 minutes wide for the 5-minute timer; each key sends once.
 */
export type GroupWaiting = { key: string; profileId: string; round: number; minutes: 15 | 30 };
export function dueGroupWaiting(groups: { id: string; round: number; players: { profileId: string; submittedAt: string | null }[] }[], now: Date): GroupWaiting[] {
  const out: GroupWaiting[] = [];
  for (const group of groups) {
    for (const me of group.players) {
      if (me.submittedAt) continue;
      const others = group.players.filter((p) => p.profileId !== me.profileId);
      if (!others.length || others.some((p) => !p.submittedAt)) continue;
      const done = Math.max(...others.map((p) => Date.parse(p.submittedAt as string)));
      const waited = (now.getTime() - done) / 60_000;
      const minutes = waited >= 15 && waited < 25 ? 15 : waited >= 30 && waited < 40 ? 30 : null;
      if (minutes) out.push({ key: `waiting:${group.id}:${me.profileId}:${minutes}`, profileId: me.profileId, round: group.round, minutes });
    }
  }
  return out;
}

/**
 * Gone quiet (Round Moments Step 5a, owner B1): a turned-on round, no delay on, cards still out, and no new score from
 * anyone for 30 minutes → the organizers hear it, again after each further 30 quiet minutes. While the round is NOT
 * quiet, one group quiet for 30 minutes (since its last score or its start) → that group's players who haven't
 * submitted get a gentle "Don't forget your scores" (once per quiet stretch). ISO times.
 */
export const QUIET_MINUTES = 30;
export type QuietRound = {
  tripId: string; round: number; turnedOnAt: string | null; delayOn: boolean; lastResumeAt: string | null;
  groups: { id: string; startedAt: string | null; lastScoreAt: string | null; players: { profileId: string; submittedAt: string | null }[] }[];
};
export type QuietDue = { round: { key: string } | null; groups: { key: string; players: string[] }[] };
export function dueQuiet(input: QuietRound, now: Date): QuietDue {
  const none: QuietDue = { round: null, groups: [] };
  const open = input.groups.filter((g) => g.players.some((p) => !p.submittedAt));
  if (!input.turnedOnAt || input.delayOn || !open.length) return none;
  const latest = (...times: (string | null)[]) => times.filter((t): t is string => !!t).sort().pop() ?? null;
  const minutesSince = (at: string) => (now.getTime() - Date.parse(at)) / 60_000;
  const last = latest(input.turnedOnAt, input.lastResumeAt, ...input.groups.map((g) => g.lastScoreAt)) as string;
  const quiet = minutesSince(last);
  if (quiet >= QUIET_MINUTES) return { round: { key: `quiet:${input.tripId}:${input.round}:${last}:${Math.floor(quiet / QUIET_MINUTES)}` }, groups: [] };
  // The round is scoring: any started group of its own gone quiet.
  const groups = open.flatMap((g) => {
    const since = latest(g.startedAt, g.lastScoreAt, input.lastResumeAt);
    if (!g.startedAt || !since || minutesSince(since) < QUIET_MINUTES) return [];
    return [{ key: `group-quiet:${g.id}:${since}`, players: g.players.filter((p) => !p.submittedAt).map((p) => p.profileId) }];
  });
  return { round: null, groups };
}


/**
 * "Tee time changed" (Round Moments A4 / A5, owner 2026-12-16). What a settings save changed: each tee time group whose
 * time changed, for rounds today or tomorrow (trip-local; later edits wait for the night-before push, which reads the
 * new time anyway). The server keeps the first old time and the newest time per group (golf_trip_tee_changes).
 */
export type TeeChange = { slotKey: string; group: number; round: number; date: string; old: string | null; next: string | null };
export function teeTimeChanges(before: Record<string, unknown>, after: Record<string, unknown>, basis: SetupBasis, todayLocal: string): TeeChange[] {
  const tomorrow = (() => { const d = new Date(`${todayLocal}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
  const old = (before.teeTimes ?? {}) as Record<string, string[]>;
  const out: TeeChange[] = [];
  for (const slot of tripSchedule(after, basis).slots) {
    if (slot.date !== todayLocal && slot.date !== tomorrow) continue;
    const was = old[slot.key] ?? [], now = slot.teeTimes;
    for (let group = 0; group < Math.max(was.length, now.length); group++) {
      const a = was[group] || null, b = now[group] || null;
      if (a !== b && a && b) out.push({ slotKey: slot.key, group, round: slot.number, date: slot.date, old: a, next: b });
    }
  }
  return out;
}

/** A waiting tee-time change: "wait" while the organizer may still be editing (5 min), "drop" when there's nothing worth
 *  saying (back to the old time, or under 10 minutes on round day), else "send". */
export const TEE_CHANGE_QUIET_MS = 5 * 60_000;
export function teeChangeDue(row: { round_date: string; old_time: string | null; new_time: string | null; changed_at: string }, now: Date, todayLocal: string): "wait" | "drop" | "send" {
  if (now.getTime() - Date.parse(row.changed_at) < TEE_CHANGE_QUIET_MS) return "wait";
  if (!row.old_time || !row.new_time || row.old_time === row.new_time) return "drop";
  if (row.round_date < todayLocal) return "drop";
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  if (row.round_date === todayLocal && Math.abs(minutes(row.new_time) - minutes(row.old_time)) < 10) return "drop";
  return "send";
}

/**
 * Open spots and not-yet-joined invites (Round Moments E7 / E8, owner 2026-12-16): once at 9 AM (trip time, due until
 * 9 PM) the day before the first round and on each round day. The key is per trip + day; the caller decides who.
 */
export function dueTripDayReminder(kind: "open" | "invite", tripId: string, values: Record<string, unknown>, basis: SetupBasis, nowLocal: string): { key: string } | null {
  const hour = Number(nowLocal.slice(11, 13));
  if (hour < 9 || hour >= 21) return null;
  const today = nowLocal.slice(0, 10);
  const dates = tripSchedule(values, basis).slots.map((s) => s.date).filter(Boolean).sort();
  if (!dates.length) return null;
  const dayBefore = (() => { const d = new Date(`${dates[0]}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })();
  return today === dayBefore || dates.includes(today) ? { key: `${kind}:${tripId}:${today}` } : null;
}

/**
 * "Not set up right" (owner 2026-12-21): what's still missing for one round, in plain words (empty = all set).
 * Matches, open spots and unanswered invites already have their own reminders, so they're not repeated here.
 */
export function roundSetupGaps(values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], roundNumber: number): string[] {
  const slot = tripSchedule(values, basis).slots.find((s) => s.number === roundNumber);
  if (!slot) return [];
  const gaps: string[] = [];
  if (slot.course === "Course TBD") gaps.push("no course picked");
  const times = slot.teeTimes.filter(Boolean);
  if (!times.length) gaps.push("tee times missing");
  const playing = memberIds.filter((id): id is string => !!id);
  const placed = new Set(roundTeeGroups(values, basis, memberIds, roundNumber).flatMap((g) => g.players));
  const notPlaced = playing.filter((id) => !placed.has(id)).length;
  if (playing.length > 1 && notPlaced === playing.length) gaps.push("no one is in a group yet");
  else if (notPlaced) gaps.push(`${notPlaced} ${notPlaced === 1 ? "player isn't" : "players aren't"} in a group`);
  const team = (values.localCompetitionType as { team?: unknown } | undefined)?.team;
  const included = (values.compRounds as Record<string, boolean> | undefined)?.[slot.key] !== false;
  const teams = Array.isArray(values.submittedTeams) ? (values.submittedTeams as unknown[]).filter((t) => Array.isArray(t) && t.length) : [];
  if (team && included && teams.length < 2) gaps.push("teams not set");
  return gaps;
}

export type SetupCheck = { key: string; round: number; course: string; gaps: string[]; when: "tomorrow" | "soon" };
/** The hour before the first tee time (the 5-minute timer finds it 45–65 minutes out); 7:00 AM that day with no tee time. */
export const SETUP_CHECK_WINDOW: [number, number] = [45, 65];

/**
 * When the organizers hear about a round's gaps: with the night-before reminder (6–8 PM trip time the evening before),
 * and again about an hour before the first tee time (7:00–9:00 AM that day when there's no tee time). Only rounds with
 * something missing; the job sends each key once.
 */
/** `extra`: more gaps per round number, found by the server (a net round's handicap and course gaps, `netRoundsToCheck`). */
export function dueSetupChecks(tripId: string, values: Record<string, unknown>, basis: SetupBasis, memberIds: (string | null)[], nowLocal: string, extra: Record<number, string[]> = {}): SetupCheck[] {
  const out: SetupCheck[] = [];
  for (const slot of tripSchedule(values, basis).slots) {
    const when = setupCheckWhen(slot, nowLocal);
    if (!when) continue;
    const gaps = [...roundSetupGaps(values, basis, memberIds, slot.number), ...(extra[slot.number] ?? [])];
    if (gaps.length) out.push({ key: `setup:${tripId}:${slot.key}:${when}`, round: slot.number, course: slot.course, gaps, when });
  }
  return out;
}

/** Is a round in one of its two setup-check windows right now? */
function setupCheckWhen(slot: { date: string | null; teeTimes: (string | null | undefined)[] }, nowLocal: string): SetupCheck["when"] | null {
  if (!slot.date) return null;
  const hour = Number(nowLocal.slice(11, 13));
  const first = slot.teeTimes.filter((t): t is string => !!t).sort()[0];
  if (nowLocal.slice(0, 10) === dayBefore(slot.date) && hour >= 18 && hour < 20) return "tomorrow";
  if (first ? inWindow(`${slot.date}T${first}`, nowLocal, SETUP_CHECK_WINDOW) : nowLocal.slice(0, 10) === slot.date && hour >= 7 && hour < 9) return "soon";
  return null;
}

/**
 * The rounds whose NET setup should be looked at right now (owner 2026-12-30, strokes + pars truth): a round in a
 * setup-check window that plays net, meaning a competition round scored Net or Both, or a round with net skins. Gross
 * rounds never appear, so an all-gross trip costs nothing. The night before, only the first 15 minutes of the window
 * (the check is sent once, on the first run), so the handicap lookup isn't repeated every 5 minutes for two hours.
 */
export function netRoundsToCheck(values: Record<string, unknown>, basis: SetupBasis, nowLocal: string): number[] {
  const formats = (values.compFormats ?? {}) as Record<string, { scoring?: unknown } | undefined>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const skinsRounds = (values.skinsRounds ?? {}) as Record<string, boolean>;
  const netSkins = values.skinsOn === true && values.skinsScoring === "Net";
  return tripSchedule(values, basis).slots.flatMap((slot) => {
    const when = setupCheckWhen(slot, nowLocal);
    if (!when || (when === "tomorrow" && !(nowLocal.slice(11, 13) === "18" && Number(nowLocal.slice(14, 16)) < 15))) return [];
    const scoring = formats[slot.key]?.scoring;
    const netComp = included[slot.key] !== false && (scoring === "Net" || scoring === "Both");
    return netComp || (netSkins && skinsRounds[slot.key] !== false) ? [slot.number] : [];
  });
}

/** "Tee times missing, 2 players aren't in a group and teams not set" (capital first letter). */
export function setupGapsText(gaps: string[]): string {
  const list = gaps.length > 1 ? `${gaps.slice(0, -1).join(", ")} and ${gaps[gaps.length - 1]}` : gaps[0] ?? "";
  return list.charAt(0).toUpperCase() + list.slice(1);
}
