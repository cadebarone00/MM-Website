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
export type GolfBoxSection =
  | { kind: "match"; number: number; view: MatchBoxView; matchIndex: number }
  | { kind: "awaiting"; target: number | null }
  | { kind: "team"; title: string; team: string }
  | { kind: "indi"; round: string; format: string };
export type GolfBox = {
  state: "today" | "next" | "none";
  round: number | null; course: string;
  /** "YYYY-MM-DD" of the round. */ date: string | null;
  /** "HH:mm" or null (TBD). */ teeTime: string | null;
  phase: "before" | "live" | "final";
  sections: GolfBoxSection[];
  /** Round Moments (owner 2026-12-16): the note under the button, e.g. "Up next at 1:40" between rounds, or
   *  "Round 2 is live. It opens when you submit Round 1." Null = the button's own note. */
  note?: string | null;
};
export type GolfBoxInput = MySnapshotInput & { values: Record<string, unknown>; basis: SetupBasis;
  /** The round I'm seated in a live scoring group for (even if not on the saved tee sheet): always one I'm playing. */ seatedRound?: number | null;
  /** My team's name (the team section when I have no match). */ myTeam?: string | null;
  /** Round Moments: the clock (ms), my card in today's scoring round, and the rounds the organizer has turned on. */
  moments?: { nowMs: number; myRound: { number: number; submittedAt: string | null } | null; turnedOn: number[] } };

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
  const playing = input.rounds.filter((round) => round.number === input.seatedRound || pairingIn(round.number) || input.myTees.some((t) => t.round === round.number) || snaps(round).own);
  const todays = playing.filter((round) => round.date === today).map((round) => ({ round, phase: phaseOf(snaps(round)) }));
  // Post Round (Round Moments): the round I just submitted stays up for 60 minutes before today's next one takes over.
  const m = input.moments;
  const justDone = (n: number) => !!m?.myRound?.submittedAt && m.myRound.number === n && m.nowMs - Date.parse(m.myRound.submittedAt) < POST_ROUND_MS;
  const pick = todays.find((r) => r.phase === "live") ?? todays.find((r) => r.phase === "final" && justDone(r.round.number))
    ?? todays.filter((r) => r.phase === "before").sort((a, b) => a.round.number - b.round.number)[0]
    ?? todays.filter((r) => r.phase === "final").sort((a, b) => b.round.number - a.round.number)[0];
  const next = pick ? null : playing.filter((round) => round.date > today).sort((a, b) => a.date.localeCompare(b.date) || a.number - b.number)[0];
  const round = pick?.round ?? next;
  if (!round) return NONE;
  const tee = input.myTees.find((t) => t.round === round.number)?.time ?? null;
  // Waiting (C2): the organizer turned the next round on while my card here is still out.
  const waiting = pick?.phase === "live" && m?.myRound?.number === round.number && !m.myRound.submittedAt && m.turnedOn.includes(round.number + 1);
  // Between Rounds on the same day: an earlier round today is done, this one hasn't started.
  const between = pick?.phase === "before" && todays.some((r) => r.round.number < round.number && r.phase === "final");
  const note = waiting ? `Round ${round.number + 1} is live. It opens when you submit Round ${round.number}.`
    : between ? (tee ? `Up next at ${clock(tee)}` : "Up next") : null;
  return {
    note,
    state: pick ? "today" : "next", round: round.number, course: round.course, date: round.date,
    teeTime: input.myTees.find((t) => t.round === round.number)?.time ?? null,
    phase: pick?.phase ?? "before",
    sections: sectionsFor(round.number, values, basis, board, input.started && round.number === board.round, input.myTeam ?? "", viewerName),
  };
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
  if (parts.team) {
    const round = board.matches.filter((p) => (p.round ?? board.round) === number);
    const index = round.findIndex((p) => [p.left, p.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === me)));
    if (index >= 0) sections.push({ kind: "match", number: competitionMatchOffset(board, number) + index + 1, matchIndex: index,
      view: matchBoxView(round[index], { net: matchScoring(board) === "Net", roundStarted: started, predictOn: false, showStats: false }) });
    else if (!round.length && !parts.team.startsWith("Counting Scores")) sections.push({ kind: "awaiting", target: matchDraftStatus(values, number)?.target ?? null });
    else sections.push({ kind: "team", title: parts.team.toUpperCase(), team: myTeam });
  }
  if (parts.indi) {
    const inComp = slots.filter((s) => { const p = roundCompParts(values, s.key); return p && !p.out; });
    sections.push({ kind: "indi", round: `Round ${inComp.findIndex((s) => s.number === number) + 1}/${inComp.length}`, format: parts.indi });
  }
  return sections;
}
