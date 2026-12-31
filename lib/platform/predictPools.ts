import { betDef, marketKey, toParText, type WinTie, type HeadToHeadPair, type HoleBet, type HoleBetRow, type Market, type PlayerLine } from "./predictBets";
import type { HoleShot } from "./predictHoles";
import { STAT_LABELS, type StatKey } from "./predictStats";

/**
 * Golf Trip → Predict: the tradable pools each market is made of (website GolfTripPredict and the app's Predict). A pool's
 * key is what a wallet position points at, so the website and the app must build them the same way.
 */

/** One tradable market: its outcomes (names) and the model's current chance for each. */
/** `done`: decided (its chances are the result), so slips on it pay out (settlement, owner 2026-12-07). */
/** `ids`: each option's lasting id in a list bet (who or what it is); a bet saves it (predictPicks.ts). */
export type Pool = { key: string; title: string; outcomes: string[]; chances: number[]; done?: boolean; ids?: string[]; /** Closed for now: no buying or selling (Hole Bets, owner 2026-12-29). */ locked?: boolean;
  /** A match's pools (winner, margin, Ends By, team score): which match this is (matchStamp). A pick remembers it, so a
   *  pick can never slide onto a different match put in the same slot later (owner 2026-12-31). */ match?: string };

/** A short stamp of who plays a match: it changes when either side's players do. */
export function matchStamp(left: string, right: string): string {
  let h = 2166136261;
  for (const ch of `${left}|${right}`) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 16777619); }
  return `m${(h >>> 0).toString(36)}`;
}
/** A match pool's key: "todayMatches:<round>:<match>" and its lines ("…:m-1.5", "…:e0:15.5", "…:t1:66.5"). */
export const isMatchKey = (key: string) => /^todayMatches(?:@\w+)?:\d+:\d+(?::|$)/.test(key);

/** Every pool a market needs: outcome bets = one pool; ladders / spreads = one yes / no pool per line; two-sided = most + least. */
export function poolsFor(market: Market): Pool[] {
  const pools = rawPools(market);
  if (market.kind === "headToHead") return [...pools.map((p) => (/:round\d+:/.test(p.key) ? market.done : /:day\d+:/.test(p.key) ? market.dayDone : market.tripDone) ? { ...p, done: true } : p), ...heldPairPools(market)];
  if (market.kind === "holes") return pools; // each hole is decided on its own (rawPools)
  // A player's stats with taps still missing aren't decided with the rest (owner 2026-12-29).
  if (market.kind === "statLines" && market.done) return pools.map((p) => (p.locked ? p : { ...p, done: true }));
  if (market.done) return pools.map((p) => ({ ...p, done: true }));
  // A decided match settles on its own (owner 2026-12-21): its winner, margin and Ends By pools, not its team-score lines.
  // On a real trip that waits for the organizer's Finish Round (`hold`, owner 2026-12-31).
  if (market.kind === "matches") return pools.map((p) => {
    // The winner pool once it's certain; a margin / Ends By line once its answer is certain (a blank partner card can
    // leave how much, or how soon, still open).
    const m = market.matches[Number(p.key.split(":")[2])];
    if (!m?.decided || /:t[01]:/.test(p.key)) return p;
    const line = p.key.split(":").length > 3; // bet:round:match is the winner pool; :m… / :e… are lines
    if (line && !m.complete && p.chances[0] !== 0 && p.chances[0] !== 1) return p;
    // Until the organizer finishes the round (owner 2026-12-31) a decided match is closed for betting, not paid.
    return market.hold ? { ...p, locked: true } : { ...p, done: true };
  });
  return pools;
}
/** "Day 2" / "Round 3" (owner 2026-12-17: back to Round, as the rest of the app says), or "Trip". */
export const periodOf = (market: Pick<Market, "span"> & { round?: number | null }) =>
  market.span ? (market.span.kind === "day" ? `Day ${market.span.n}` : `Round ${market.span.n + 1}`) : typeof market.round === "number" ? `Round ${market.round + 1}` : "Trip";
/** Bottom 3 Finish (owner 2026-12-29): the Top 3 bet's other end, with its own pools: "topThree:d2" → "bottomThree:d2". */
export const BOTTOM_THREE = "Bottom 3 Finish";
export const bottomThreeKey = (topKey: string) => topKey.replace(/^topThree/, "bottomThree");
function rawPools(market: Market): Pool[] {
  const plain = betDef(market.bet).title, named = market.variant ? `${plain} (${market.variant === "net" ? "Net" : "Gross"})` : plain;
  // A Day / Session version (or a round's pick-one bet) says which: "Team Winner (Day 2)", "Low Round (Session 3)".
  const title = market.span || ((market.kind === "outcomes" || market.kind === "twoSided") && typeof market.round === "number") ? `${named} (${periodOf(market)})` : named;
  const bet = marketKey(market); // "@net" / "@gross" versions get their own pools
  switch (market.kind) {
    case "outcomes": return [{ key: bet, title, ids: market.outcomes.map((o) => o.id), outcomes: market.outcomes.map((o) => o.label), chances: market.outcomes.map((o) => o.chance) }];
    case "twoSided": return [
      { key: `${bet}:most`, title: `Most ${title}`, ids: market.most.map((o) => o.id), outcomes: market.most.map((o) => o.label), chances: market.most.map((o) => o.chance) },
      { key: `${bet}:least`, title: `Fewest ${title}`, ids: market.least.map((o) => o.id), outcomes: market.least.map((o) => o.label), chances: market.least.map((o) => o.chance) }];
    case "ladder": return market.lines.map((l) => ({ key: `${bet}:${l.line}`, title: `${title}: ${l.label}`, outcomes: ["Yes", "No"], chances: [l.chance, 1 - l.chance] }));
    case "spread": return market.lines.map((l) => ({ key: `${bet}:${l.spread}`, title: `${market.teams[0]} ${l.spread > 0 ? "+" : ""}${l.spread}`, outcomes: [`${market.teams[0]} ${l.spread > 0 ? "+" : ""}${l.spread}`, `${market.teams[1]} ${-l.spread > 0 ? "+" : ""}${-l.spread}`], chances: [l.chanceA, 1 - l.chanceA] }));
    case "yesNo": return [{ key: bet, title, outcomes: ["Yes", "No"], chances: [market.chance, 1 - market.chance] }];
    // Each match (owner 2026-12-07): the winner, a yes / no pool per margin line, and per side a pool per team-score line.
    case "matches": return market.matches.flatMap((m, i) => {
      const head = `Round ${market.round + 1} ${m.left} vs ${m.right}`, base = `${bet}:${market.round}:${i}`;
      const sign = (n: number) => n > 0 ? `+${n}` : String(n);
      const stamped = (pools: Pool[]): Pool[] => { const match = matchStamp(m.left, m.right); return pools.map((p) => ({ ...p, match })); };
      return stamped([{ key: base, title: head, outcomes: [m.left, "Halved", m.right], chances: m.chances },
        ...(m.margins ?? []).map((l) => ({ key: `${base}:m${l.spread}`, title: `${head} Margin`, outcomes: [`${m.left} ${sign(l.spread)}`, `${m.right} ${sign(-l.spread)}`], chances: [l.chanceA, 1 - l.chanceA] })),
        // Ends By (owner 2026-12-20): "Team A 16½" = Team A wins and it's over by hole 16.
        ...(m.endsBy ?? []).flatMap((lines, side) => lines.map((l) => {
          const who = m.sides?.[side]?.teamName ?? (side ? m.right : m.left);
          return { key: `${base}:e${side}:${l.line}`, title: `${head} Ends By`, outcomes: [`${who} ${endsByLabel(l.line)}`, "No"], chances: [l.chance, 1 - l.chance] };
        })),
        ...(m.teams ?? []).flatMap((t, side) => t.lines.map((l) => ({ key: `${base}:t${side}:${l.line}`, title: `${head} Team score`, outcomes: [`${t.name} over ${l.line}`, `${t.name} under ${l.line}`], chances: [l.over, 1 - l.over] })))]);
    });
    // One yes / no pool per line on the player's wheel (owner 2026-12-02); the 50 / 50 line keeps its old key.
    case "playerLines": return market.rows.flatMap((row) => rowLines(row).map((l) => {
      const shown = market.par !== undefined ? toParText(l.line - market.par) : String(l.line); // Player Score (Trip): to par
      return { key: `${bet}:${market.round}:${row.id}:${l.line}`, title: `${periodOf(market)} ${named}`,
        outcomes: [`${row.name} over ${shown}`, `${row.name} under ${shown}`], chances: [l.over, 1 - l.over] };
    }));
    case "statLines": return (Object.keys(market.stats) as StatKey[]).flatMap((stat) => market.stats[stat].flatMap((row) => rowLines(row).map((l) => ({
      key: `${bet}${statRound(market.round)}:${stat}:${row.id}:${l.line}`, title: `${periodOf(market)} ${STAT_LABELS[stat]}`,
      outcomes: [`${row.name} over ${l.line} ${STAT_LABELS[stat].toLowerCase()}`, `${row.name} under ${l.line} ${STAT_LABELS[stat].toLowerCase()}`], chances: [l.over, 1 - l.over], ...(row.open ? { locked: true } : {}) }))));
    case "holes": return market.holes.flatMap((x) => x.rows.flatMap((row) => holePools(market.round, x, row)));
    case "playerYesNo": return [...market.rows.map((row) => ({ key: `${bet}:${row.id}`, title: `${title} ${row.name}`, outcomes: ["Yes", "No"], chances: [row.chance, 1 - row.chance] })),
      ...(market.bottom ?? []).map((row) => ({ key: `${bottomThreeKey(bet)}:${row.id}`, title: `${title.replace(plain, BOTTOM_THREE)} ${row.name}`, outcomes: ["Yes", "No"], chances: [row.chance, 1 - row.chance] }))];
    // Head To Head: one pool per pair, scope and spread line (A first).
    case "headToHead": return market.pairs.flatMap((pair) => (["today", "day", "trip"] as const).flatMap((scope) => [...[matchupWinPool(market, scope, pair)].filter((p): p is Pool => p !== null), ...(pair[scope] ?? []).map((l) => {
      const sign = (n: number) => n > 0 ? `+${n}` : String(n);
      return { key: headToHeadKey(market, scope, pair, l.spread), title: `${scope === "today" ? `Round ${(market.scoreRound ?? market.round) + 1}` : scope === "day" ? `Day ${market.day ?? ""}` : "Trip"} ${pair.names[0]} vs ${pair.names[1]}`,
        outcomes: [`${pair.names[0]} ${sign(l.spread)}`, `${pair.names[1]} ${sign(-l.spread)}`], chances: [l.chanceA, 1 - l.chanceA] };
    })]));
  }
}

const SHOT_WORD: Record<HoleShot, string> = { fw: "Fairway", gr: "Green" };
/** A player's pools on one hole: the shot (Hit | Miss) and every score line. */
export const holeShotKey = (round: number, hole: number, shot: HoleShot, id: string) => `holeBets:${round}:${hole}:${shot}:${id}`;
export const holeScoreKey = (round: number, hole: number, id: string, line: number) => `holeBets:${round}:${hole}:sc:${id}:${line}`;
function holePools(round: number, x: HoleBet, row: HoleBetRow): Pool[] {
  const head = `Round ${round + 1} Hole ${x.hole}`, lock = row.locked ? { locked: true } : {};
  const shot = (s: HoleShot, chance: number, done?: true): Pool => ({ key: holeShotKey(round, x.hole, s, row.id), title: `${head} ${SHOT_WORD[s]}`,
    outcomes: [`${row.name} hits the ${SHOT_WORD[s].toLowerCase()}`, `${row.name} misses the ${SHOT_WORD[s].toLowerCase()}`], chances: [chance, 1 - chance], ...lock, ...(done ? { done: true } : {}) });
  const main: HoleShot = x.par === 3 ? "gr" : "fw";
  return [...(row.hits !== undefined ? [shot(main, row.hits, row.hitsDone)] : []), ...(row.other !== undefined ? [shot(main === "gr" ? "fw" : "gr", row.other, row.otherDone)] : []),
    ...row.lines.map((l): Pool => ({ key: holeScoreKey(round, x.hole, row.id, l.line), title: `${head} Score`, outcomes: [`${row.name} over ${l.line}`, `${row.name} under ${l.line}`], chances: [l.over, 1 - l.over], ...lock, ...(row.scoreDone ? { done: true } : {}) }))];
}

/** A player row's wheel lines (older saved markets may not have them: just the 50 / 50 line). */
export const rowLines = (row: PlayerLine) => row.lines?.length ? row.lines : [{ line: row.line, over: row.over }];

/** An Ends By line as shown: 16.5 → "16½". */
export const endsByLabel = (line: number) => `${Math.floor(line)}½`;

/**
 * A Head To Head pool's key: the round, day or trip, the pair (A first) and A's spread: "headToHead:round2:Ace:Bo:-1.5".
 * The key names its round or day (owner 2026-12-29), so a bet can't carry over to the next one.
 */
export const headToHeadKey = (market: Extract<Market, { kind: "headToHead" }>, scope: "today" | "day" | "trip", pair: Pick<HeadToHeadPair, "a" | "b">, spread: number) =>
  `${marketKey(market)}:${scopeKey(market, scope)}:${pair.a}:${pair.b}:${spread}`;
/** A matchup's winner / tie pool for one round, day or trip: "headToHead:round2:Ace:Bo:win", outcomes [A, Tie, B]. */
const winPool = (scope: string, bet: string, a: string, b: string, names: [string, string], win: WinTie): Pool => ({ key: `${bet}:${scope}:${a}:${b}:win`,
  title: `${scope.replace(/^round/, "Round ").replace(/^day/, "Day ").replace(/^trip$/, "Trip")} ${names[0]} vs ${names[1]}`, outcomes: [names[0], "Tie", names[1]], chances: [...win] });
/** A Head To Head pool's scope as its key names it: "round2", "day1", "trip". */
const scopeKey = (market: Extract<Market, { kind: "headToHead" }>, scope: "today" | "day" | "trip") => scope === "today" ? `round${(market.scoreRound ?? market.round) + 1}` : scope === "day" ? `day${market.day}` : "trip";
/**
 * Who wins a matchup outright (owner 2026-12-29: Head To Head's Moneyline and its chart, always on strokes): [A, Tie, B].
 * Null = no such odds for that round, day or trip (or odds saved before then).
 */
export function matchupWinPool(market: Extract<Market, { kind: "headToHead" }>, scope: "today" | "day" | "trip", pair: HeadToHeadPair): Pool | null {
  const win = pair.win?.[scope];
  return win ? winPool(scopeKey(market, scope), marketKey(market), pair.a, pair.b, pair.names, win) : null;
}
/** Every matchup's chart prices, for the server to save (too many for a phone to send). */
export const matchupPrices = (markets: Market[]): { key: string; outcome: number; chance: number }[] => markets.flatMap((m) => m.kind !== "headToHead" ? [] : m.pairs.flatMap((pair) =>
  (["today", "day", "trip"] as const).flatMap((scope) => { const pool = matchupWinPool(m, scope, pair); return pool ? pool.chances.map((chance, outcome) => ({ key: pool.key, outcome, chance })) : []; })));
/** Every Hole Bets chart price (owner 2026-12-30), for the server to save: each player's hit chance and their opening score line, on the holes still open. */
export const holePrices = (markets: Market[]): { key: string; outcome: number; chance: number }[] => markets.flatMap((m) => m.kind !== "holes" ? [] : m.holes.flatMap((x) => x.held ? [] : x.rows.flatMap((row) => row.locked ? [] : [
  ...(row.hits !== undefined ? [{ key: holeShotKey(m.round, x.hole, x.par === 3 ? "gr" : "fw", row.id), outcome: 0, chance: row.hits }] : []),
  ...row.lines.filter((l) => l.line === row.line).map((l) => ({ key: holeScoreKey(m.round, x.hole, row.id, l.line), outcome: 0, chance: l.over }))])));
/** Head To Head lines someone holds from another round or day: not offered, still priced until they're decided. */
const heldPairPools = (market: Extract<Market, { kind: "headToHead" }>): Pool[] => (market.held ?? []).map((l) => {
  if (l.win) return { ...winPool(l.scope, marketKey(market), l.a, l.b, l.names, l.win), ...(l.done ? { done: true } : {}) };
  const sign = (n: number) => n > 0 ? `+${n}` : String(n);
  return { key: `${marketKey(market)}:${l.scope}:${l.a}:${l.b}:${l.spread}`, title: `${l.scope.replace(/^round/, "Round ").replace(/^day/, "Day ").replace(/^trip$/, "Trip")} ${l.names[0]} vs ${l.names[1]}`,
    outcomes: [`${l.names[0]} ${sign(l.spread)}`, `${l.names[1]} ${sign(-l.spread)}`], chances: [l.chanceA, 1 - l.chanceA], ...(l.done ? { done: true } : {}) };
});

/**
 * The pools a phone sends prices for, for the bet page's candles (owner 2026-12-04): every pool of the outcome / ladder /
 * spread / match / yes-no bets, and each player's 50 / 50 line on the over / unders (not every line on the arrows).
 * Not Head To Head pairs (too many for a phone to send): the server saves those itself (`matchupPrices`).
 */
export function headlineKeys(market: Market): string[] {
  const bet = marketKey(market);
  switch (market.kind) {
    case "playerLines": return market.rows.map((row) => `${bet}:${market.round}:${row.id}:${row.line}`);
    case "statLines": return (Object.keys(market.stats) as StatKey[]).flatMap((stat) => market.stats[stat].map((row) => `${bet}${statRound(market.round)}:${stat}:${row.id}:${row.line}`));
    case "headToHead": case "holes": return []; // the server saves these itself (`matchupPrices`, `holePrices`)
    // Matches: the winner, the margin's middle line and each side's middle team-score line.
    case "matches": return market.matches.flatMap((m, i) => {
      const base = `${bet}:${market.round}:${i}`;
      return [base, ...(m.defaultMargin !== undefined && m.margins ? [`${base}:m${m.defaultMargin}`] : []), ...(m.defaultEnd !== undefined ? [`${base}:e${m.favorite ?? 0}:${m.defaultEnd}`] : []), ...(m.teams ?? []).map((t, side) => `${base}:t${side}:${t.line}`)];
    });
    default: return poolsFor(market).map((p) => p.key);
  }
}

/**
 * Yes / No contracts (owner 2026-12-04, Kalshi wording: everyone buys — Yes or No; No = 1 − Yes). On a bet with several
 * options (e.g. Individual Winner), "No" on one option is its own two-sided pool: [that option, not that option], keyed
 * "<pool>|no:<option>", so a No buy has its own contracts and price. On a two-sided bet (Yes / No, Over / Under) Yes is
 * the first outcome and No the second, no extra pool needed.
 */
const NO_SEP = "|no:";
export const noKey = (key: string, option: number) => `${key}${NO_SEP}${option}`;
/** The pool and option behind a "No" key, or null for an ordinary key. */
export function splitNoKey(key: string): { base: string; option: number } | null {
  const at = key.lastIndexOf(NO_SEP);
  if (at < 0) return null;
  const option = Number(key.slice(at + NO_SEP.length));
  return Number.isInteger(option) && option >= 0 ? { base: key.slice(0, at), option } : null;
}
/** One option of a pool as a Yes / No pool: Yes = the option's price, No = 1 − Yes. */
export function yesNoPool(pool: Pool, option: number): Pool {
  const yes = pool.chances[option] ?? 0;
  return { key: noKey(pool.key, option), title: pool.title, outcomes: [`${pool.outcomes[option]} Yes`, `${pool.outcomes[option]} No`], chances: [yes, 1 - yes], ...(pool.done ? { done: true } : {}) };
}
/** A pool by key, including the Yes / No pools made from an option. */
export function poolByKey(pools: Map<string, Pool>, key: string): Pool | undefined {
  const direct = pools.get(key);
  if (direct) return direct;
  const split = splitNoKey(key);
  const base = split ? pools.get(split.base) : undefined;
  return base && split && split.option < base.outcomes.length ? yesNoPool(base, split.option) : undefined;
}

/** A round's stat pools carry the round (every round has its own, owner 2026-12-07); the trip's don't. */
export const statRound = (round: number | null) => typeof round === "number" ? `:${round}` : "";
