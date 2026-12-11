import { matchCard, winCurve } from "./matchCenter";
import { matchScoring, normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture";
import type { PlayerRoundHole } from "./playerRounds";
import { gameDef, moneyByHole, receivedStrokes, scoreGame, type GameConfig, type GameCourse, type GamePlayer, type HoleInput } from "./roundGames";
import { cardOf, gameCourse, groupOrder, type League } from "./leagues";
import { gameCourse as tripGameCourse, gamePlayers as tripGamePlayers, gameStrokes, snakeFromPutts, type TripGame } from "./tripGames";
import { gameInputs, orderPeople, roundGameView, roundPeople } from "./roundBoard";
import type { SharedRound } from "./sharedRoundTypes";
import type { SideGames, SideMoney } from "./sideGames";

/**
 * The after-round recap (project_specs.md "After-round recap", approved 2026-11-29): what the full-screen recap shows
 * after a round of Play, a Golf Trip, a League or a Tourney. Pure, so the app and any later website view agree.
 */

export interface RecapCounts { eagles: number; birdies: number; pars: number; bogeys: number; doubles: number }
export interface RecapStats { putts: number; puttsPerHole: number; fairways: { hit: number; of: number }; greens: { hit: number; of: number }; penalties: number }
export interface RecapSummary {
  total: number; par: number; toPar: number; toParLabel: string;
  counts: RecapCounts;
  /** Front / back nine totals; null when that nine wasn't played. */
  front: number | null; back: number | null;
  /** Only when every hole has its putts and green recorded (Play with stats on, Golf Trips). */
  stats: RecapStats | null;
}

export const toParText = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${-n}`);

/** Score, to par, the birdie / bogey counts, nine totals and (when recorded) putts, fairways, greens and penalties. */
export function recapSummary(holes: PlayerRoundHole[]): RecapSummary {
  const total = holes.reduce((sum, h) => sum + h.strokes, 0);
  const par = holes.reduce((sum, h) => sum + h.par, 0);
  const counts: RecapCounts = { eagles: 0, birdies: 0, pars: 0, bogeys: 0, doubles: 0 };
  for (const h of holes) {
    const diff = h.strokes - h.par;
    if (diff <= -2) counts.eagles++; else if (diff === -1) counts.birdies++; else if (diff === 0) counts.pars++; else if (diff === 1) counts.bogeys++; else counts.doubles++;
  }
  const nine = (from: number, to: number) => {
    const part = holes.filter((h) => h.number >= from && h.number <= to);
    return part.length ? part.reduce((sum, h) => sum + h.strokes, 0) : null;
  };
  const recorded = holes.length > 0 && holes.every((h) => h.putts != null && h.green != null);
  const fairwayHoles = holes.filter((h) => h.par !== 3 && h.fairway != null);
  const putts = holes.reduce((sum, h) => sum + (h.putts ?? 0), 0);
  const stats: RecapStats | null = !recorded ? null : {
    putts, puttsPerHole: Math.round((putts / holes.length) * 10) / 10,
    fairways: { hit: fairwayHoles.filter((h) => h.fairway === "center").length, of: fairwayHoles.length },
    greens: { hit: holes.filter((h) => h.green === "center").length, of: holes.length },
    penalties: holes.reduce((sum, h) => sum + (h.penalties?.fairway ? 1 : 0) + (h.penalties?.green ? 1 : 0), 0),
  };
  return { total, par, toPar: total - par, toParLabel: toParText(total - par), counts, front: nine(1, 9), back: nine(10, 18), stats };
}

/** How a match ended for the viewer. */
export interface MatchOutcome {
  result: "won" | "lost" | "halved"; label: string;
  /** Hole by hole from the viewer's side until it was decided (+1 won, 0 halved, −1 lost), and the first hole's number. */
  holes?: (1 | 0 | -1)[]; firstHole?: number;
}

/**
 * The result from the viewer's side, hole by hole (+1 won the hole, −1 lost it, 0 halved), with `length` holes in the
 * match. Stops where it was decided ("Won 3&2"); played to the end it's "Won 1 up" / "Lost 2 down" / "Halved".
 * Null when no hole was played or the match isn't decided yet.
 */
export function matchOutcome(holes: (1 | 0 | -1)[], length: number, firstHole = 1): MatchOutcome | null {
  let lead = 0;
  for (let i = 0; i < holes.length; i++) {
    lead += holes[i];
    const left = length - (i + 1);
    const played = { holes: holes.slice(0, i + 1), firstHole };
    if (Math.abs(lead) > left) {
      if (left === 0) return { result: lead > 0 ? "won" : "lost", label: lead > 0 ? `Won ${lead} up` : `Lost ${-lead} down`, ...played };
      return { result: lead > 0 ? "won" : "lost", label: `${lead > 0 ? "Won" : "Lost"} ${Math.abs(lead)}&${left}`, ...played };
    }
    if (left === 0) return { result: "halved", label: "Halved", ...played };
  }
  return null;
}

/**
 * A Play or League game of Match Play or Nassau (the whole round, Nassau's "Overall"), from the viewer's side. Same
 * teams, net strokes and best ball as roundGames.scoreGame. Null for any other game or when the viewer isn't in it.
 */
export function gameMatchOutcome(config: GameConfig | null | undefined, players: GamePlayer[], course: GameCourse, range: [number, number],
  strokes: (number | null)[][], me: number): MatchOutcome | null {
  if (!config || (config.id !== "match" && config.id !== "nassau") || me < 0 || me >= players.length) return null;
  const n = players.length;
  if (n !== 2 && n !== 4) return null;
  const received = receivedStrokes(config, players, course, range);
  const teams = n === 2 ? [0, 1] : config.teams ?? players.map((_, i) => (i < n / 2 ? 0 : 1));
  const mine = players.map((_, i) => i).filter((i) => teams[i] === teams[me]);
  const theirs = players.map((_, i) => i).filter((i) => teams[i] !== teams[me]);
  if (!theirs.length) return null;
  const best = (side: number[], h: number) => Math.min(...side.map((p) => (strokes[p][h] as number) - received[p][h]));
  const results: (1 | 0 | -1)[] = [];
  for (let h = range[0]; h < range[1]; h++) {
    if (!strokes.every((row) => row[h] != null)) break;
    const a = best(mine, h), b = best(theirs, h);
    results.push(a < b ? 1 : a > b ? -1 : 0);
  }
  return matchOutcome(results, range[1] - range[0], range[0] + 1);
}

/** A Play round with friends: the round's game, if it's match play, for `me` (a profile id). */
export function playMatchRecap(round: SharedRound, me: string): MatchOutcome | null {
  const people = orderPeople(roundPeople(round, me), round.setup.playerOrder);
  const view = roundGameView(round.setup, people, gameInputs(round, people));
  if (!view.gameFits) return null;
  return gameMatchOutcome(round.setup.game, view.gamePlayers, view.gameCourse, view.range, people.map((p) => p.strokes), people.findIndex((p) => p.key === me));
}

/** A league: the viewer's group game, if it's match play (scorer = player 0, as in LeagueViews.groupGame). */
export function leagueMatchRecap(league: League, me: string): MatchOutcome | null {
  const group = league.groups.find((g) => g.players.includes(me));
  if (!group?.game || !gameDef(group.game.id).players.includes(group.players.length)) return null;
  const order = groupOrder(group);
  const players = order.map((id) => league.players.find((p) => p.profileId === id));
  if (players.some((p) => !p)) return null;
  return gameMatchOutcome(group.game, players.map((p) => ({ name: p!.name, handicap: p!.handicap })), gameCourse(league.course), [0, 18], order.map((id) => cardOf(league, id)), order.indexOf(me));
}

/** The trip match graph from the viewer's side: their chance to win after each hole (0–1), and the last point. */
export interface RecapWinCurve { points: number[]; final: { me: number; halved: number; them: number }; mine: string; theirs: string }

/**
 * A Golf Trip match for the viewer in this round (matched by name, as the trip's match screen does): its result and,
 * when `withCurve`, the chance-to-win curve (same model as Predict). Net when the round's matches are net.
 */
export function tripMatchRecap(match: GolfMatchPreview, viewerName: string, withCurve: boolean): { outcome: MatchOutcome | null; curve: RecapWinCurve | null } | null {
  const pairing = match.matches.find((p) => (p.round ?? match.round) === match.round
    && [p.left, p.right].some((side) => side && normalizeCompetitor(side).golfers.some((g) => g.name === viewerName)));
  if (!pairing || !pairing.right) return null;
  const card = matchCard(match, pairing, matchScoring(match) === "Net");
  const iAmLeft = card.left.some((p) => p.name === viewerName);
  const results = card.holes.slice(0, card.played).map((h) => (h.winner === "halved" ? 0 : (h.winner === "left") === iAmLeft ? 1 : -1) as 1 | 0 | -1);
  const outcome = matchOutcome(results, match.par.length);
  const sideName = (left: boolean) => {
    const comp = normalizeCompetitor(left ? pairing.left : pairing.right!);
    return comp.name ?? comp.golfers.map((g) => g.name.split(/\s+/)[0]).join(" & ");
  };
  let curve: RecapWinCurve | null = null;
  if (withCurve && card.played > 0) {
    const raw = winCurve(match, card);
    if (raw.length) {
      const last = raw[raw.length - 1];
      curve = { points: raw.map((p) => (iAmLeft ? p.left : p.right)), final: { me: iAmLeft ? last.left : last.right, halved: last.halved, them: iAmLeft ? last.right : last.left },
        mine: sideName(iAmLeft), theirs: sideName(!iAmLeft) };
    }
  }
  return { outcome, curve };
}

/** Where the round was played, as the recap's header says it. */
export function recapPlace(source: string, sourceLabel?: string): string {
  const kind = source === "trip" ? "Golf Trip" : source === "league" ? "League" : source === "tourney" || source === "tournament" ? "Tourney" : "Play";
  return sourceLabel && source !== "personal" ? `${kind} · ${sourceLabel}` : kind;
}

/** The line that goes with a shared recap (text message, socials), owner wording 2026-11-29: "Your buddy just shot 78 at Eagle Pointe." */
export function recapCaption(total: number, course: string): string {
  return `Your buddy just shot ${total} at ${course}.`;
}

/** The running score to par after each hole, in playing order of hole number (the recap's "to par by hole" graph). */
export function toParTimeline(holes: PlayerRoundHole[]): { hole: number; toPar: number }[] {
  let running = 0;
  return [...holes].sort((a, b) => a.number - b.number).map((h) => ({ hole: h.number, toPar: (running += h.strokes - h.par) }));
}

/** Average score on the par 3s, par 4s and par 5s (null when the round had none of that par). */
export function parAverages(holes: PlayerRoundHole[]): { par: 3 | 4 | 5; average: number | null; holes: number }[] {
  return ([3, 4, 5] as const).map((par) => {
    const these = holes.filter((h) => h.par === par);
    return { par, holes: these.length, average: these.length ? Math.round((these.reduce((sum, h) => sum + h.strokes, 0) / these.length) * 10) / 10 : null };
  });
}

const holeName = (diff: number) => (diff <= -3 ? "Albatross" : diff === -2 ? "Eagle" : "Birdie");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One possible highlight: its words and how impressive it is (higher = more likely to be shown). */
export interface RecapHighlight { id: string; text: string; weight: number }

/**
 * Every highlight the round earned (owner 2026-11-29: lots of rules so recaps don't repeat). Scoring rules always
 * apply; putting / fairway / green rules only when the round recorded them. Holes in number order. Rules that say
 * the same thing don't both appear (a bogey-free round hides the streak, the bogey-free nine and "no doubles").
 */
export function highlightCandidates(holes: PlayerRoundHole[], match?: MatchOutcome | null, live = false): RecapHighlight[] {
  const h = [...holes].sort((a, b) => a.number - b.number);
  if (!h.length) return [];
  const out: RecapHighlight[] = [];
  const add = (id: string, text: string, weight: number) => out.push({ id, text, weight });
  const d = (x: PlayerRoundHole) => x.strokes - x.par;
  const total = h.reduce((t, x) => t + x.strokes, 0);
  const toPar = h.reduce((t, x) => t + d(x), 0);
  const full = h.length === 18;
  // Live (the Play leaderboard, owner 2026-11-30): worded as the round goes ("so far", "yet", "on a run").
  const L = (done: string, now: string) => (live ? now : done);
  const lastNumber = h[h.length - 1].number;

  // Big moments.
  h.filter((x) => x.strokes === 1).forEach((x) => add(`ace-${x.number}`, `Hole in one on ${x.number}!`, 100));
  const under = h.filter((x) => d(x) < 0 && x.strokes > 1);
  const eagles = under.filter((x) => d(x) <= -2);
  if (eagles.length === 1) add("eagle", `${holeName(d(eagles[0]))} on ${eagles[0].number}`, d(eagles[0]) <= -3 ? 95 : 90);
  else if (eagles.length > 1) add("eagle", `${eagles.length} eagles`, 92);
  const birdies = h.filter((x) => d(x) === -1);
  // A lone birdie on the first or last hole is told by "on the first hole" / "to finish" below instead.
  if (birdies.length === 1 && birdies[0] !== h[0] && birdies[0] !== h[h.length - 1]) add("birdies", `Birdie on ${birdies[0].number}`, 30);
  else if (birdies.length > 1) add("birdies", L(`${birdies.length} birdies`, `${birdies.length} birdies so far`), 30 + birdies.length * 5);

  // The number.
  if (full && toPar < 0) add("under", `Under par round (${toParText(toPar)})`, 85);
  else if (full && toPar === 0) add("even", "Even par round", 78);
  const broke = [70, 80, 90, 100, 110].find((m) => total < m && total >= m - 10);
  if (full && broke) add("broke", `Broke ${broke}`, broke === 70 ? 88 : broke === 80 ? 70 : 55);

  // Runs.
  let birdieRun = 0, bestBirdieRun = 0, birdieEnd = 0;
  h.forEach((x, i) => {
    birdieRun = d(x) < 0 ? (birdieRun > 0 && h[i - 1].number === x.number - 1 ? birdieRun + 1 : 1) : 0;
    if (birdieRun > bestBirdieRun) { bestBirdieRun = birdieRun; birdieEnd = i; }
  });
  if (bestBirdieRun >= 3) add("birdie-run", live && h[birdieEnd].number === lastNumber ? `On fire: ${bestBirdieRun} birdies in a row` : `${bestBirdieRun} birdies in a row (${h[birdieEnd - bestBirdieRun + 1].number}–${h[birdieEnd].number})`, 75);
  else if (bestBirdieRun === 2) add("birdie-run", `Back-to-back birdies on ${h[birdieEnd - 1].number} and ${h[birdieEnd].number}`, 55);
  const bogeyFree = h.every((x) => d(x) <= 0);
  if (bogeyFree) add("bogey-free", L("Bogey-free round", `Bogey-free thru ${h.length}`), 80);
  else {
    let run = 0, best = 0, end = 0;
    h.forEach((x, i) => { run = d(x) <= 0 ? (run > 0 && h[i - 1].number === x.number - 1 ? run + 1 : 1) : 0; if (run > best) { best = run; end = i; } });
    if (best >= 3) add("par-run", live && h[end].number === lastNumber ? `On a run: ${best} straight at par or better` : `${best} holes in a row at par or better (${h[end - best + 1].number}–${h[end].number})`, 25 + best * 3);
    for (const [name, from, to] of [["front", 1, 9], ["back", 10, 18]] as const) {
      const nine = h.filter((x) => x.number >= from && x.number <= to);
      if (nine.length === 9 && nine.every((x) => d(x) <= 0)) add(`clean-${name}`, `Bogey-free ${name} nine`, 50);
    }
    if (h.some((x) => d(x) === 1) && h.every((x) => d(x) <= 1)) add("no-doubles", L("No double bogeys", "No doubles yet"), 20);
  }
  const bounces = h.filter((x, i) => i > 0 && d(x) < 0 && d(h[i - 1]) > 0 && h[i - 1].number === x.number - 1);
  if (bounces.length === 1) add("bounce", `Bounce-back ${holeName(d(bounces[0])).toLowerCase()} on ${bounces[0].number}`, 45);
  else if (bounces.length > 1) add("bounce", `${bounces.length} bounce-backs`, 48);

  // Start, finish and the shape of the round.
  const first = h[0], last = h[h.length - 1];
  if (d(first) < 0 && first.strokes > 1) add("fast-start", L(`${holeName(d(first))} on the first hole`, `Started with a ${holeName(d(first)).toLowerCase()}`), 35);
  if (d(last) < 0 && last.strokes > 1 && h.length > 1) add("finish", L(`${holeName(d(last))} on ${last.number} to finish`, `Just made ${holeName(d(last)).toLowerCase()} on ${last.number}`), 50);
  const closing = h.slice(-3);
  if (h.length >= 6 && closing.reduce((t, x) => t + d(x), 0) < 0) add("strong-finish", `${toParText(closing.reduce((t, x) => t + d(x), 0))} over the last 3 holes`.replace("the last", L("the last", "your last")), 40);
  let running = 0, worst = 0;
  for (const x of h) { running += d(x); worst = Math.max(worst, running); }
  if (worst - toPar >= 3) add("comeback", L(`Came back from ${toParText(worst)} to finish ${toParText(toPar)}`, `Fighting back: ${toParText(worst)} to ${toParText(toPar)}`), 50);
  const front = h.filter((x) => x.number <= 9), back = h.filter((x) => x.number >= 10);
  if (front.length === 9 && back.length === 9) {
    const f = front.reduce((t, x) => t + x.strokes, 0), b = back.reduce((t, x) => t + x.strokes, 0);
    if (Math.abs(f - b) >= 3) add("best-nine", `${b < f ? "Back" : "Front"} nine ${Math.abs(f - b)} better (${Math.min(f, b)} vs ${Math.max(f, b)})`, 30);
  }
  const pars = h.filter((x) => d(x) === 0).length;
  if (pars >= 8) add("pars", L(`${pars} pars`, `${pars} pars so far`), 15 + pars);
  const par3 = h.filter((x) => x.par === 3), par5 = h.filter((x) => x.par === 5);
  if (par3.length >= 2 && par3.every((x) => d(x) <= 0)) add("par3s", L("Par or better on every par 3", "Par or better on every par 3 so far"), 35);
  const par5Birdies = par5.filter((x) => d(x) < 0).length;
  if (par5Birdies >= 2) add("par5s", L(`Birdied ${par5Birdies} of the par 5s`, `${par5Birdies} par 5 birdies so far`), 40);

  // Match play (Golf Trip matches, league / Play match games): how the match went.
  if (match?.holes?.length) {
    const results = match.holes, start = match.firstHole ?? 1;
    const [margin, toPlay] = /(\d+)&(\d+)/.exec(match.label)?.slice(1).map(Number) ?? [Number(/(\d+) up/.exec(match.label)?.[1] ?? 0), 0];
    if (match.result === "won") {
      if (margin >= 4 || toPlay >= 4) add("match-won", `Won the match handily, ${margin}&${toPlay}`, 88);
      else if (toPlay === 0) add("match-won", `Won a tight match, ${margin} up`, 78);
      else add("match-won", `Won the match ${margin}&${toPlay}`, 72);
    } else if (match.result === "halved") add("match-halved", "Halved the match", 45);
    else if (toPlay === 0 && margin === 1) add("match-close", "Took the match to the last hole", 25);
    let lead = 0, low = 0, trailed = false, run = 0, best = 0, end = 0;
    results.forEach((r, i) => {
      lead += r; low = Math.min(low, lead); if (lead < 0) trailed = true;
      run = r === 1 ? run + 1 : 0;
      if (run > best) { best = run; end = i; }
    });
    if (best >= 3) add("match-run", `Won ${best} straight holes (${start + end - best + 1}\u2013${start + end})`, 55 + best * 3);
    if (match.result === "won" && !trailed) add("match-never-trailed", "Never trailed in the match", 66);
    if (match.result !== "lost" && low <= -2) add("match-comeback", `Came back from ${-low} down to ${match.result === "won" ? "win" : "halve"} the match`, 82);
    const won = results.filter((r) => r === 1).length;
    if (won >= 5) add("match-holes", `Won ${won} holes in the match`, 30 + won);
    const closer = h.find((x) => x.number === start + results.length - 1);
    if (match.result === "won" && results[results.length - 1] === 1 && closer && d(closer) < 0) add("match-closer", `Closed out the match with a ${holeName(d(closer)).toLowerCase()} on ${closer.number}`, 70);
  }

  // Putting, fairways and greens (only when recorded).
  if (h.every((x) => x.putts != null)) {
    const putts = h.reduce((t, x) => t + (x.putts ?? 0), 0);
    if (h.every((x) => (x.putts ?? 0) <= 2)) add("no-3-putts", L("No three-putts", "No three-putts yet"), 40);
    const ones = h.filter((x) => x.putts === 1).length;
    if (ones >= 4) add("one-putts", L(`${ones} one-putts`, `${ones} one-putts so far`), 30 + ones * 2);
    if (full && putts <= 29) add("putts", `Only ${putts} putts`, 50);
    h.filter((x) => x.putts === 0 && x.strokes > 1).forEach((x) => add(`chip-${x.number}`, `Holed out from off the green on ${x.number}`, 70));
  }
  const fw = h.filter((x) => x.par !== 3 && x.fairway != null);
  const fwHit = fw.filter((x) => x.fairway === "center").length;
  if (fw.length >= 5 && fwHit / fw.length >= 0.7) add("fairways", L(`Hit ${fwHit} of ${fw.length} fairways`, `${fwHit} of ${fw.length} fairways so far`), 35);
  if (h.every((x) => x.green != null)) {
    const gir = h.filter((x) => x.green === "center").length;
    if (full && gir >= 9) add("greens", `${plural(gir, "green")} in regulation`, 30 + gir);
    const saves = h.filter((x) => x.green !== "center" && d(x) <= 0).length;
    if (saves >= 3) add("scrambling", L(`Saved par ${saves} times after missing the green`, `${saves} par saves so far`), 35);
    if (!h.some((x) => x.penalties?.fairway || x.penalties?.green)) add("no-penalties", L("No penalty strokes", "No penalties yet"), 12);
  }
  return out;
}

/** A small, steady number from a string, so the same round always picks the same highlights. */
function seeded(seed: string) {
  let x = 2166136261;
  for (let i = 0; i < seed.length; i++) x = Math.imul(x ^ seed.charCodeAt(i), 16777619);
  return () => { x = Math.imul(x ^ (x >>> 15), 2246822507); x = Math.imul(x ^ (x >>> 13), 3266489909); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
}

/**
 * The highlights shown (up to `limit`): the round's most impressive one always, then the rest picked by chance, the
 * more impressive ones more often. `seed` (the round's id) keeps a round's picks the same every time it's opened or
 * shared, while different rounds get a different mix.
 */
export function recapHighlights(holes: PlayerRoundHole[], seed: string, limit = 3, match?: MatchOutcome | null, live = false): string[] {
  const pool = highlightCandidates(holes, match, live).sort((a, b) => b.weight - a.weight);
  if (!pool.length) return [];
  const picked = [pool.shift()!];
  const random = seeded(seed);
  while (picked.length < limit && pool.length) {
    const sum = pool.reduce((t, c) => t + c.weight, 0);
    let roll = random() * sum, i = 0;
    while (i < pool.length - 1 && roll >= pool[i].weight) { roll -= pool[i].weight; i++; }
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked.map((c) => c.text);
}


/**
 * The recap's GAME page (owner 2026-11-29): a group game you played, from your side. `holesWon`: holes that made you
 * money; in a game without money, holes where you had the outright low score (net when the game is net). `pnl`: your
 * $ for the game (null without money). `bestHole`: the hole that paid you the most. `standing`: where the game left
 * you ("2 UP", "+3", "38 pts").
 */
export interface GameRecap { name: string; holesWon: number; /** The count's label (side games: "GREENIES" / "WON"); default HOLES WON. */ wonLabel?: string; pnl: number | null; bestHole: { hole: number; amount: number } | null; standing: string | null }

export function gameRecap(config: GameConfig, players: GamePlayer[], course: GameCourse, range: [number, number],
  strokes: (number | null)[][], inputs: HoleInput[], me: number): GameRecap | null {
  const def = gameDef(config.id);
  if (me < 0 || me >= players.length || !def.players.includes(players.length)) return null;
  const result = scoreGame(config, players, course, range, strokes, inputs);
  const money = moneyByHole(config, players, course, range, strokes, inputs);
  const mine = money?.[me] ?? null;
  let holesWon = 0;
  let bestHole: GameRecap["bestHole"] = null;
  // Skins is a pot (owner 2026-12-01): a skin won later can leave your $ flat, so its holes won are the skins you took.
  const countByMoney = !!mine && config.id !== "skins";
  if (mine) {
    mine.forEach((amount, h) => {
      if (amount == null || amount <= 0) return;
      if (countByMoney) holesWon++;
      if (!bestHole || amount > bestHole.amount) bestHole = { hole: h + 1, amount };
    });
  }
  if (!countByMoney) {
    const received = receivedStrokes(config, players, course, range);
    for (let h = range[0]; h < range[1]; h++) {
      if (strokes.some((row) => row[h] == null)) continue;
      const net = strokes.map((row, p) => (row[h] as number) - received[p][h]);
      const low = Math.min(...net);
      if (net[me] === low && net.filter((n) => n === low).length === 1) holesWon++;
    }
  }
  const pnl = result.playerMoney?.[me] ?? (mine ? mine.reduce<number>((t, a) => t + (a ?? 0), 0) : null);
  const myName = players[me].name;
  const standing = result.standings.find((s) => s.label.split(" & ").includes(myName))?.value || null;
  return { name: def.name, holesWon, pnl, bestHole, standing };
}

/**
 * Side games in the recap (owner 2026-12-07: "selected greenies but the app didn't calculate the dollar value for the
 * round"): greenies, longest drive and closest to the pin as their own recap card — how many I won, my $ (when they have a
 * value) and my best hole. Null with no side games or when I'm not in the round.
 */
export function sideGamesRecap(side: SideGames | undefined, money: SideMoney | null, par: number[], range: [number, number], inputs: HoleInput[], me: number): GameRecap | null {
  if (!side || !(side.greenies || side.longestDrive || side.closestPin) || me < 0) return null;
  let won = 0;
  for (let h = range[0]; h < range[1]; h++) {
    const input = inputs[h] ?? {};
    if (side.greenies && par[h] === 3 && input.greenie === me) won++;
    if (side.longestDrive?.holes.includes(h + 1) && input.longestDrive === me) won++;
    if (side.closestPin?.holes.includes(h + 1) && input.closestPin === me) won++;
  }
  const priced = !!money && [side.greenies?.value, side.longestDrive?.value, side.closestPin?.value].some((v) => (v ?? 0) > 0);
  let bestHole: GameRecap["bestHole"] = null;
  if (priced) money!.byHole[me]?.forEach((amount, h) => { if (amount != null && amount > 0 && (!bestHole || amount > bestHole.amount)) bestHole = { hole: h + 1, amount }; });
  const onlyGreenies = !side.longestDrive && !side.closestPin;
  return { name: onlyGreenies ? "Greenies" : "Side Games", holesWon: won, wonLabel: onlyGreenies ? "GREENIES" : "WON", pnl: priced ? money!.total[me] ?? 0 : null, bestHole, standing: null };
}

/** Play: the round's game for `me` (profile id), with the same players, course and picks as the leaderboard. */
export function playGameRecap(round: SharedRound, me: string): GameRecap | null {
  if (!round.setup.game) return null;
  const people = orderPeople(roundPeople(round, me), round.setup.playerOrder);
  const view = roundGameView(round.setup, people, gameInputs(round, people));
  if (!view.gameFits) return null;
  // After a "from the next hole" game change the current game counts only from where the last one stopped (same as the
  // leaderboard, roundGameView); the earlier games get their own cards (playGamesRecap).
  const segments = round.setup.gameSegments ?? [];
  const from = segments.length ? Math.min(view.range[1], Math.max(view.range[0], segments[segments.length - 1].to)) : view.range[0];
  return gameRecap(round.setup.game, view.gamePlayers, view.gameCourse, [from, view.range[1]], people.map((p) => p.strokes), gameInputs(round, people), people.findIndex((p) => p.key === me));
}

/** Play: every recap card for `me`: the round's game, then its side games (greenies etc.). */
export function playGamesRecap(round: SharedRound, me: string): GameRecap[] {
  const people = orderPeople(roundPeople(round, me), round.setup.playerOrder);
  const inputs = gameInputs(round, people);
  const view = roundGameView(round.setup, people, inputs);
  const mine = people.findIndex((p) => p.key === me);
  const side = sideGamesRecap(round.setup.sideGames, view.sideMoney, view.par, view.range, inputs, mine);
  // Games played before a mid-round change (owner 2026-12-10 Play check: their $ was missing from the recap).
  const earlier = (round.setup.gameSegments ?? []).filter((seg) => gameDef(seg.game.id).players.includes(people.length))
    .map((seg) => gameRecap(seg.game, view.gamePlayers, view.gameCourse, [seg.from, seg.to], people.map((p) => p.strokes), inputs, mine));
  return [...earlier, playGameRecap(round, me), side].filter((g): g is GameRecap => g !== null);
}

/** League: my group's game (scorer = player 0, as on the league page). */
export function leagueGameRecap(league: League, me: string): GameRecap | null {
  const group = league.groups.find((g) => g.players.includes(me));
  if (!group?.game) return null;
  const order = groupOrder(group);
  const players = order.map((id) => league.players.find((p) => p.profileId === id));
  if (players.some((p) => !p)) return null;
  return gameRecap(group.game, players.map((p) => ({ name: p!.name.trim().split(/\s+/)[0] || p!.name, handicap: p!.handicap })), gameCourse(league.course), [0, 18],
    order.map((id) => cardOf(league, id)), group.inputs ?? [], order.indexOf(me));
}

/** Golf Trip: every game I'm in this round (scored like the trip's Games tab). */
export function tripGameRecaps(match: GolfMatchPreview, games: TripGame[], viewerName: string): GameRecap[] {
  return games.filter((g) => g.round === match.round && g.players.includes(viewerName)).flatMap((game) => {
    const inputs = gameDef(game.config.id).holeInput === "snake" ? snakeFromPutts(match, game) : game.inputs;
    const found = gameRecap(game.config, tripGamePlayers(match, game.players), tripGameCourse(match), [0, match.par.length], gameStrokes(match, game), inputs, game.players.indexOf(viewerName));
    return found ? [found] : [];
  });
}
