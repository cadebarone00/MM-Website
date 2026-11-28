import type { TemplateValues } from "../template.ts";
import { attestedScores, playingOrder, type DetectedMoment } from "./scoreMoments.ts";
import type { LeaderboardRound } from "./leaderboardMoments.ts";

/**
 * The rest of the sheet's golf highlights (owner request 2026-11-28): individual performance, trip milestones and fun
 * moments. Pure: every round of the trip (attested scores, confirmed pars, submitted cards) in → moments out, recomputed
 * from the whole trip each time. Score-to-par moments need a round's confirmed pars; milestones don't.
 *   HL-005 4 bogeys or worse in a row · HL-006 9 pars in a row · HL-007 bogey-free front / back nine · HL-008 bogey-free
 *   round · HL-010 birdie right after a double bogey or worse ({Score}) · HL-048 a birdie streak (3+) ends · HL-051 18 pars
 *   in a row · HL-052 the round's most birdies (when the round is done) · HL-049 3+ in the same group birdie the same hole
 *   · HL-053 3+ from different groups birdie the same hole · HL-046 / HL-047 first birdie / eagle of the trip
 *   · HL-040 the trip's first score · HL-041 the first card submitted · HL-043 the final round's first score · HL-044 the
 *   final group is on its last hole · HL-045 the trip is finished (every card of the final round submitted).
 * Claude's calls: HL-042 (round completed) isn't sent here, the "Round N is final" notification already says it; HL-009
 * (personal best) and HL-050 (biggest comeback) wait for stored history.
 */

export interface TripMomentsInput { tripId: string; rounds: LeaderboardRound[]; finalRound: number; names: Map<string, string> }

const SCORE_WORDS: Record<number, string> = { 2: "double bogey", 3: "triple bogey", 4: "quadruple bogey" };

export function detectTripMoments(input: TripMomentsInput): DetectedMoment[] {
  const nameOf = (id: string) => input.names.get(id) ?? "A golfer";
  const out: DetectedMoment[] = [];
  const push = (ruleId: string, n: string, at: string, round: number, hole: number, player: string | null, extra: TemplateValues = {}) =>
    out.push({ key: `${input.tripId}:trip:${ruleId}:${n}`, ruleId, tier: null, profileId: player ?? "", playerName: player ? nameOf(player) : "", hole, at,
      values: { ...(player ? { Player: nameOf(player) } : {}), Round: String(round), ...(hole ? { Hole: String(hole) } : {}), ...extra } });
  const firsts: { birdie?: { at: string; round: number; hole: number; player: string }; eagle?: { at: string; round: number; hole: number; player: string }; score?: { at: string; round: number }; card?: { at: string; round: number; player: string } } = {};
  const earlier = (a: { at: string } | undefined, at: string) => !a || at < a.at;

  for (const round of [...input.rounds].sort((a, b) => a.roundNumber - b.roundNumber)) {
    const n = round.roundNumber;
    const scores = attestedScores(round.scoring);
    const pars = round.pars && round.pars.length === 18 ? round.pars : null;
    const groupOf = new Map(round.scoring.groups.flatMap((g) => g.players.map((p) => [p.profileId, g] as const)));
    let firstInRound: string | null = null;
    const birdiesOn = new Map<number, { player: string; at: string }[]>();
    const birdieCount = new Map<string, number>();

    for (const [player, holes] of scores) {
      for (const s of holes) if (s && (!firstInRound || s.at < firstInRound)) firstInRound = s.at;
      if (!pars) continue;
      const group = groupOf.get(player);
      let bogeys = 0, parsRun = 0, birdies = 0, prev: number | null = null;
      for (const hole of playingOrder(group?.startHole ?? 1)) {
        const s = holes[hole - 1];
        if (!s) { bogeys = 0; parsRun = 0; prev = null; if (birdies >= 3) birdies = 0; continue; }
        const toPar = s.strokes - pars[hole - 1];
        bogeys = toPar >= 1 ? bogeys + 1 : 0;
        if (bogeys === 4) push("HL-005", `${n}:${player}:${hole}`, s.at, n, hole, player, { Count: "4" });
        parsRun = toPar === 0 ? parsRun + 1 : 0;
        if (parsRun === 9) push("HL-006", `${n}:${player}:${hole}`, s.at, n, hole, player, { Count: "9" });
        if (parsRun === 18) push("HL-051", `${n}:${player}`, s.at, n, hole, player, { Count: "18" });
        if (toPar <= -1 && prev !== null && prev >= 2) push("HL-010", `${n}:${player}:${hole}`, s.at, n, hole, player, { Score: SCORE_WORDS[prev] ?? `+${prev}` });
        if (toPar === -1) birdies++;
        else { if (birdies >= 3) push("HL-048", `${n}:${player}:${hole}`, s.at, n, hole, player, { Count: String(birdies) }); birdies = 0; }
        prev = toPar;
        if (toPar <= -1) {
          birdiesOn.set(hole, [...(birdiesOn.get(hole) ?? []), { player, at: s.at }]);
          birdieCount.set(player, (birdieCount.get(player) ?? 0) + 1);
          if (toPar === -1 && earlier(firsts.birdie, s.at)) firsts.birdie = { at: s.at, round: n, hole, player };
          if (toPar <= -2 && earlier(firsts.eagle, s.at)) firsts.eagle = { at: s.at, round: n, hole, player };
        }
      }
      // Bogey-free nines and round, by hole number (front = 1–9, back = 10–18), once every hole of it is attested.
      const clean = (from: number, to: number) => holes.slice(from, to).every((s, i) => s && s.strokes - pars[from + i] < 1);
      const lastAt = (from: number, to: number) => holes.slice(from, to).reduce((t, s) => (s && s.at > t ? s.at : t), "");
      const front = clean(0, 9), back = clean(9, 18);
      if (front && back) push("HL-008", `${n}:${player}`, lastAt(0, 18), n, 18, player);
      else {
        if (front) push("HL-007", `${n}:${player}:front`, lastAt(0, 9), n, 9, player, {});
        if (back) push("HL-007", `${n}:${player}:back`, lastAt(9, 18), n, 18, player, {});
      }
    }

    // Shared hot streaks: 3+ birdies (or better) on the same hole, in one group or across groups.
    for (const [hole, made] of birdiesOn) {
      if (made.length < 3) continue;
      const at = made.reduce((t, m) => (m.at > t ? m.at : t), "");
      const byGroup = new Map<string, string[]>();
      for (const m of made) { const g = groupOf.get(m.player)?.id ?? "?"; byGroup.set(g, [...(byGroup.get(g) ?? []), m.player]); }
      const sameGroup = [...byGroup.values()].find((players) => players.length >= 3);
      if (sameGroup) push("HL-049", `${n}:${hole}`, at, n, hole, null, { "Player 1": nameOf(sameGroup[0]), "Player 2": nameOf(sameGroup[1]), "Player 3": nameOf(sameGroup[2]), Players: sameGroup.map(nameOf).join(", ") });
      else if (byGroup.size >= 2) push("HL-053", `${n}:${hole}`, at, n, hole, null, { Players: made.map((m) => nameOf(m.player)).join(", "), Count: String(made.length) });
    }

    const players = round.scoring.groups.flatMap((g) => g.players);
    const done = players.length > 0 && players.every((p) => scores.get(p.profileId)?.every((s) => s !== null));
    const lastScore = [...scores.values()].flat().reduce((t, s) => (s && s.at > t ? s.at : t), "");
    if (done && pars && birdieCount.size) {
      const most = Math.max(...birdieCount.values());
      const top = [...birdieCount].filter(([, c]) => c === most);
      if (top.length === 1 && most >= 2) push("HL-052", `${n}`, lastScore, n, 0, top[0][0], { Count: String(most) });
    }
    if (firstInRound) {
      if (earlier(firsts.score, firstInRound)) firsts.score = { at: firstInRound, round: n };
      if (n === input.finalRound) push("HL-043", `${n}`, firstInRound, n, 0, null);
    }
    for (const p of players) if (p.submittedAt && earlier(firsts.card, p.submittedAt)) firsts.card = { at: p.submittedAt, round: n, player: p.profileId };

    if (n === input.finalRound) {
      // The final group (highest group number) on its last hole: everyone in it has the second-to-last hole of their order.
      const last = [...round.scoring.groups].sort((a, b) => b.groupNumber - a.groupNumber)[0];
      if (last?.players.length) {
        const order = playingOrder(last.startHole ?? 1), onLast = order[16];
        const marks = last.players.map((p) => scores.get(p.profileId)?.[onLast - 1] ?? null);
        if (marks.every((s) => s)) push("HL-044", `${n}`, marks.reduce((t, s) => (s!.at > t ? s!.at : t), ""), n, order[17], null);
      }
      if (players.length && players.every((p) => p.submittedAt)) {
        push("HL-045", "done", players.reduce((t, p) => (p.submittedAt! > t ? p.submittedAt! : t), ""), n, 0, null);
      }
    }
  }
  if (firsts.score) push("HL-040", "start", firsts.score.at, firsts.score.round, 0, null);
  if (firsts.card) push("HL-041", "card", firsts.card.at, firsts.card.round, 0, firsts.card.player);
  if (firsts.birdie) push("HL-046", "birdie", firsts.birdie.at, firsts.birdie.round, firsts.birdie.hole, firsts.birdie.player);
  if (firsts.eagle) push("HL-047", "eagle", firsts.eagle.at, firsts.eagle.round, firsts.eagle.hole, firsts.eagle.player);
  return out.sort((a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key));
}
