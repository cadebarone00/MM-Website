/**
 * Trip Home → the golf box at the top (project_specs.md "Trip Home — the golf box at the top", owner 2026-12-16): my round
 * (today's, else my next one), its course and tee time, and one section per competition I'm in that round (a match, the
 * team comp, the individual comp). Pure; built from data Home already has. Never "·" between pieces (owner rule).
 */
import type { MomRound } from "./momNotifications.ts";
import { mySnapshot, type MySnapshot, type MySnapshotInput } from "./mySnapshot.ts";
import { matchScoring, normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { matchBoxView, type MatchBoxView } from "./matchBoxView.ts";
import { matchDraftStatus } from "./matchDraftStatus.ts";
import { competitionMatchOffset } from "./competitionMatchNumber.ts";
import { withHoleStandings } from "./matchCenter.ts";
import { roundCompParts } from "./tripTeeSheet.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import type { SetupBasis } from "./savedTripSetup.ts";

/**
 * owner 2026-12-16: a picked match = the Golf tab match box (MATCH n, team 1 left / team 2 right, THRU / F in the middle,
 * the score on the leading side); no match yet = "Awaiting Match Selection" + its countdown (`target`, ms; null = no time
 * set); a team format without matches (Counting Scores) = its name + my team; the individual = "Round n/N" + its format.
 */
/** Every section carries `round`: "Round n/N", this round's place among the rounds in the competition (owner 2026-12-29). */
export type GolfBoxSection =
  | { kind: "match"; round: string; number: number; view: MatchBoxView; matchIndex: number; /** The round's team format ("Fourball"), top right of the section. */ format: string }
  | { kind: "awaiting"; round: string; target: number | null; /** The round's team format ("Fourball"), top right of the section. */ format: string }
  | { kind: "team"; round: string; title: string; team: string }
  | { kind: "indi"; round: string; format: string };
export type GolfBox = {
  state: "today" | "next" | "none";
  round: number | null; course: string;
  /** "YYYY-MM-DD" of the round. */ date: string | null;
  /** "HH:mm" or null (TBD). */ teeTime: string | null;
  /** Owner 2026-12-29: I have no tee time of my own yet, so `teeTime` is the round's first one ("FIRST TEE TIME"). */
  teeIsFirst?: boolean;
  phase: "before" | "live" | "final";
  sections: GolfBoxSection[];
  /** Round Moments (owner 2026-12-16): the note under the button, e.g. "Up next at 1:40" between rounds, or
   *  "Round 2 is live. It opens when you submit Round 1." Null = the button's own note. */
  note?: string | null;
};
export type GolfBoxInput = MySnapshotInput & { values: Record<string, unknown>; basis: SetupBasis;
  /** The round I'm seated in a live scoring group for (even if not on the saved tee sheet): always one I'm playing. */ seatedRound?: number | null;
  /** My team's name (the team section when I have no match). */ myTeam?: string | null;
  /** The round being scored right now (it has scoring groups), whether or not I'm seated in it. */ liveRound?: number | null;
  /** I'm an accepted player on the trip (owner 2026-12-24): every round is mine until its matches are picked. */ isPlayer?: boolean;
  /** Each round's first tee time ("HH:mm", null = none set) and whether any tee group has a name in it yet. */
  roundTees?: { round: number; first: string | null; named: boolean }[];
  /** Round Moments: the clock (ms), my card in today's scoring round, and the rounds the organizer has turned on. */
  moments?: { nowMs: number; myRound: { number: number; submittedAt: string | null } | null; turnedOn: number[];
    /** Two rounds in one day (owner 2026-12-24): my cards already in on other rounds (the page's live round has moved on to
     *  the next one). A round whose card I've submitted is final for me even while the other side's card is still out. */
    submitted?: { number: number; submittedAt: string }[] } };

/** Post Round (Round Moments): my finished round stays on the box this long after I submit, then the next one shows. */
export const POST_ROUND_MS = 60 * 60_000;

const NONE: GolfBox = { state: "none", round: null, course: "", date: null, teeTime: null, phase: "before", sections: [] };

export function golfBox(input: GolfBoxInput): GolfBox {
  const { today, viewerName, values, basis } = input;
  if (!viewerName) return NONE;
  const board = withHoleStandings(input.match);
  const pairingIn = (round: number) => board.matches.filter((p) => (p.round ?? board.round) === round)
    .find((p) => [p.left, p.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === viewerName)));
  // My match (if any) and my own round, each read the way "My Day" reads them, so the two never disagree.
  const snaps = (round: MomRound) => {
    const one = { ...input, today: round.date, rounds: [round] };
    return { match: pairingIn(round.number) ? mySnapshot(one) : null, own: mySnapshot({ ...one, match: { ...input.match, matches: [] } }) };
  };
  // Owner 2026-12-24: before a round's matches are picked (and before names are on its tee sheet), every accepted
  // player is in it. Once they are picked, the matches (or the tee sheet) decide; not in them = sitting out.
  const sheet = (n: number) => input.roundTees?.find((t) => t.round === n);
  const picked = (n: number) => board.matches.some((p) => (p.round ?? board.round) === n);
  // It stops being mine once play has moved past it, or its scoring groups are made and I'm not in one.
  const dateOf = new Map(input.rounds.map((r) => [r.number, r.date]));
  const open = (n: number) => !!input.isPlayer && !picked(n) && !sheet(n)?.named && !(n < board.round && (dateOf.get(n) ?? "") <= today) && !(input.liveRound === n && input.seatedRound !== n);
  const playing = input.rounds.filter((round) => round.number === input.seatedRound || pairingIn(round.number) || input.myTees.some((t) => t.round === round.number) || snaps(round).own || open(round.number));
  const m = input.moments;
  const cardIn = new Map((m?.submitted ?? []).map((c) => [c.number, c.submittedAt]));
  if (m?.myRound?.submittedAt) cardIn.set(m.myRound.number, m.myRound.submittedAt);
  const todays = playing.filter((round) => round.date === today).map((round) => ({ round, phase: m?.submitted && cardIn.has(round.number) ? "final" as const : phaseOf(snaps(round)) }));
  // Post Round (Round Moments): the round I just submitted stays up for 60 minutes before today's next one takes over.
  const justDone = (n: number) => cardIn.has(n) && m!.nowMs - Date.parse(cardIn.get(n)!) < POST_ROUND_MS;
  // Owner 2026-12-24: once the 60 minutes are up (and we know when my card went in), a finished round hands over to my
  // next round even when that one is on a later day. The trip's last round, or one with no card-in time, stays.
  const later = playing.some((round) => round.date > today);
  const lastFinal = todays.filter((r) => r.phase === "final").sort((a, b) => b.round.number - a.round.number)[0];
  const pick = todays.find((r) => r.phase === "live") ?? todays.find((r) => r.phase === "final" && justDone(r.round.number))
    ?? todays.filter((r) => r.phase === "before").sort((a, b) => a.round.number - b.round.number)[0]
    ?? (lastFinal && later && cardIn.has(lastFinal.round.number) ? undefined : lastFinal);
  const next = pick ? null : playing.filter((round) => round.date > today).sort((a, b) => a.date.localeCompare(b.date) || a.number - b.number)[0];
  const round = pick?.round ?? next;
  if (!round) return NONE;
  // My own tee time; until I'm given one, the round's first tee time stands in, labelled "FIRST TEE TIME" (owner 2026-12-29).
  const mine = input.myTees.find((t) => t.round === round.number)?.time ?? null;
  const tee = mine ?? sheet(round.number)?.first ?? null;
  // Waiting (C2): the organizer turned the next round on while my card here is still out.
  const waiting = pick?.phase === "live" && m?.myRound?.number === round.number && !m.myRound.submittedAt && m.turnedOn.includes(round.number + 1);
  // Between Rounds on the same day: an earlier round today is done, this one hasn't started.
  const between = pick?.phase === "before" && todays.some((r) => r.round.number < round.number && r.phase === "final");
  const note = waiting ? `Round ${round.number + 1} is live. It opens when you submit Round ${round.number}.`
    : between ? (tee ? `Up next at ${clock(tee)}` : "Up next") : null;
  return {
    note,
    state: pick ? "today" : "next", round: round.number, course: round.course, date: round.date,
    teeTime: tee, teeIsFirst: !mine && !!tee,
    phase: pick?.phase ?? "before",
    sections: sectionsFor(round.number, values, basis, board, input.started && round.number === board.round, input.myTeam ?? "", viewerName),
  };
}

/** "2027-01-07" → "Thu, Jan 7" (the waiting box's date; noon so the day never slips). */
export function golfBoxDateLabel(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()]}, ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;
}

/** "13:40" → "1:40". */
const clock = (hhmm: string) => { const [h, mm] = hhmm.split(":").map(Number); return `${h % 12 || 12}:${String(mm).padStart(2, "0")}`; };

const phaseOf = ({ match, own }: { match: MySnapshot | null; own: MySnapshot | null }) => match?.phase ?? own?.phase ?? "before";

function sectionsFor(number: number, values: Record<string, unknown>, basis: SetupBasis, board: GolfMatchPreview, started: boolean, myTeam: string, me: string): GolfBoxSection[] {
  const slots = tripSchedule(values, basis).slots;
  const slot = slots.find((s) => s.number === number);
  const parts = slot ? roundCompParts(values, slot.key) : null;
  if (!parts || parts.out) return [];
  const sections: GolfBoxSection[] = [];
  // "Round n/N" per comp (owner 2026-12-29): the team's counts the rounds that count for the team, the individual's the
  // rounds that count for the individual (its own switch; never a shared-ball format).
  const countOf = (comp: "team" | "indi") => {
    const counting = slots.filter((s) => { const p = roundCompParts(values, s.key); return p && !p.out && !!p[comp]; });
    return `Round ${counting.findIndex((s) => s.number === number) + 1}/${counting.length}`;
  };
  const count = countOf("team");
  if (parts.team) {
    const round = board.matches.filter((p) => (p.round ?? board.round) === number);
    const index = round.findIndex((p) => [p.left, p.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === me)));
    if (index >= 0) sections.push({ kind: "match", round: count, number: competitionMatchOffset(board, number) + index + 1, matchIndex: index, format: parts.team,
      view: matchBoxView(round[index], { net: matchScoring(board) === "Net", roundStarted: started, predictOn: false, showStats: false }) });
    else if (!round.length && !parts.team.startsWith("Counting Scores")) sections.push({ kind: "awaiting", round: count, target: matchDraftStatus(values, number)?.target ?? null, format: parts.team });
    else sections.push({ kind: "team", round: count, title: parts.team.toUpperCase(), team: myTeam });
  }
  if (parts.indi) sections.push({ kind: "indi", round: countOf("indi"), format: parts.indi });
  return sections;
}
