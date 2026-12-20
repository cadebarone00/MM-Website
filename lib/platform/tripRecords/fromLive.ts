import type { SavedGolfTrip } from "../golfTripCreate.ts";
import { ownStrokes } from "../tripResults/holes.ts";
import type { ResultsInput, TripResults } from "../tripResults/index.ts";
import { OWN_BALL_FORMATS, SHARED_BALL_FORMATS, type MatchResult } from "../tripResults/types.ts";
import { isPressFormat } from "../tripPress.ts";
import { courseKey, fixHole } from "./fixCard.ts";
import { marginFromText, marginOf, matchHoles } from "./matchHoles.ts";
import type { Fix, RecCard, RecMatch, RecTrip } from "./types.ts";

/**
 * A trip built in the app, current or finished. A card counts once its player submitted it (the server won't take a
 * submit without the attest when the round asks for one); a match counts once it's over and everyone in it submitted.
 * Match, team and individual results come from the trip's own results engine (`results`), the Golf tab's numbers.
 */
export function liveRecTrip(saved: SavedGolfTrip, input: ResultsInput, results: TripResults, teamNames: [string, string], over: boolean, fixes: Fix[] = []): RecTrip {
  const id = saved.trip.id;
  const names = Object.fromEntries(saved.members.flatMap((m) => { const who = m.profileId ?? m.withdrawnProfileId; return who ? [[who, m.displayName] as const] : []; }));
  const submitted = (round: number, who: string) => !!input.scores[round]?.groups.some((g) => g.players.some((p) => p.profileId === who && !!p.submittedAt));
  const startOf = (round: number, who: string) => input.scores[round]?.groups.find((g) => g.players.some((p) => p.profileId === who))?.startHole ?? 1;
  const inOrder = (start: number) => Array.from({ length: 18 }, (_, i) => ((start >= 1 && start <= 18 ? start : 1) + i - 1) % 18 + 1);
  const courseOf = (round: number) => input.scores[round]?.pars?.courseName || saved.rounds.find((r) => r.roundNumber === round)?.courseName || "Course TBD";
  const parsOf = (round: number) => { const pars = input.scores[round]?.pars?.pars; return pars?.length === 18 ? pars : null; };

  const cards: RecCard[] = [];
  for (const rule of input.rounds) {
    const scoring = input.scores[rule.round];
    if (!scoring || !OWN_BALL_FORMATS.has(rule.format)) continue;
    for (const who of Object.keys(names)) {
      if (!submitted(rule.round, who)) continue;
      const pars = parsOf(rule.round);
      if (!pars) { fixes.push({ trip: id, round: rule.round, who: names[who], hole: null, rule: "left-out", from: "the round has no pars", to: "" }); continue; }
      const entries = scoring.entries.filter((e) => e.scoredProfileId === who && e.enteredByProfileId === who);
      const course = courseOf(rule.round), received = input.strokes[rule.round]?.[who];
      cards.push({ id: `${id}:${rule.round}:${who}`, trip: id, round: rule.round, who, course, courseKey: courseKey(course), size: 18,
        handicap: received ? received.reduce((a, b) => a + b, 0) : null,
        holes: inOrder(startOf(rule.round, who)).map((n) => {
          const e = entries.find((x) => x.hole === n), fw = e?.fairway ?? null;
          return fixHole({ n, par: pars[n - 1], strokes: e?.strokes ?? null, putts: e?.putts ?? null, green: e?.green ? e.green === "center" : null,
            fairway: fw === "up" || fw === "down" ? "miss" : fw }, (fix) => fixes.push({ trip: id, round: rule.round, who: names[who], ...fix }));
        }) });
    }
  }

  const ruleOf = new Map(input.rounds.map((r) => [r.round, r]));
  // "Both" rounds have a gross and a net result per match: the one the points use (net, else gross), as teamPointsScore does.
  const deciding = results.matches.filter((m) => { const want = ruleOf.get(m.round)?.scoring === "Gross" ? "gross" : "net"; return m.mode === want || !results.matches.some((o) => o.round === m.round && o.index === m.index && o.mode === want); });
  const counts = (m: MatchResult) => m.finished && m.text !== "Nullified" && (m.text === "Forfeit" || [...m.a, ...m.b].every((who) => submitted(m.round, who)));
  const matches = deciding.filter(counts).map((m): RecMatch => {
    const rule = ruleOf.get(m.round)!, forfeit = m.text === "Forfeit", order = inOrder(startOf(m.round, m.a[0]));
    const best = (side: string[]) => { const rows = side.map((who) => ownStrokes(input.scores[m.round], who, 18)); return order.map((n) => { const s = rows.map((r) => r[n - 1]).filter((x): x is number => x !== null); return s.length === side.length ? Math.min(...s) : null; }); };
    const plain = !forfeit && m.kind === "match" && m.mode === "gross" && !isPressFormat(rule.format) && !rule.endedEarly;
    const scores = plain ? [best(m.a), best(m.b)] : null;
    const holes = scores ? matchHoles(scores[0], scores[1], order) : null, pars = parsOf(m.round);
    const winner = m.lead > 0 ? 0 : m.lead < 0 ? 1 : "halved";
    return { id: `${id}:${m.round}:m${m.index}`, trip: id, round: m.round, format: rule.format, sides: [m.a, m.b], winner, forfeit, holes,
      margin: winner === "halved" || forfeit || m.kind !== "match" || isPressFormat(rule.format) ? null : holes ? marginOf(holes) : marginFromText(m.text),
      shared: SHARED_BALL_FORMATS.has(rule.format) && scores && holes && pars ? order.map((n, i) => ({ par: pars[n - 1], scores: [scores[0][i]!, scores[1][i]!] as [number, number] })) : null };
  });

  const team = results.team, totals = team ? (team.by === "points" ? team.won : team.strokes) : null;
  const known = totals && totals[0] !== null && totals[1] !== null ? [totals[0], totals[1]] as [number, number] : null;
  const perRound = input.rounds.flatMap((r) => { const own = deciding.filter((m) => m.round === r.round && r.inCompetition); return own.length ? [{ round: r.round, points: [0, 1].map((s) => own.reduce((a, m) => a + m.points[s], 0)) as [number, number] }] : []; });
  const adds = known && [0, 1].every((s) => Math.abs(perRound.reduce((a, r) => a + r.points[s], 0) - known[s]) < 1e-9);
  const low = team?.by !== "points";
  return {
    id, name: saved.trip.name, year: Number(saved.trip.start_date.slice(0, 4)), start: saved.trip.start_date, over,
    people: Object.keys(names), names,
    sideOf: Object.fromEntries(Object.keys(names).map((who) => [who, input.teams?.[0].includes(who) ? 0 : input.teams?.[1].includes(who) ? 1 : null])),
    rounds: input.rounds.map((r) => ({ number: r.round, date: saved.rounds.find((x) => x.roundNumber === r.round)?.playDate ?? null, course: courseOf(r.round), courseKey: courseKey(courseOf(r.round)), format: r.format, size: 18, own: OWN_BALL_FORMATS.has(r.format) })),
    cards, matches,
    teams: !known || known[0] + known[1] === 0 && !low ? null : { names: teamNames, totals: known, byStrokes: low, rounds: adds && !low ? perRound : [],
      winner: known[0] === known[1] ? "tied" : (known[0] < known[1]) === low ? 0 : 1 },
    places: input.individual ? Object.fromEntries(results.individual.flatMap((r) => { const place = /^T?(\d+)$/.exec(r.position); return place ? [[r.id, Number(place[1])]] : []; })) : null,
    grossTitle: input.individual === "Stroke Play",
  };
}
