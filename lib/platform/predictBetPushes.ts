import { holeKeyParts } from "./predictHoles";
import { splitNoKey } from "./predictPools";
import { worseForMe } from "./predictSelf";
import { STARTING_COINS } from "./predictBook";

/**
 * Predict notifications (owner 2026-12-08, project_specs.md "Predict notifications: whale bets, challenges, tails"):
 * which notifications one bet sends, and the words. Pure (the server sends them: lib/notifications/predictPushes.ts).
 */
export const WHALE_COINS = 200;
/* Predict notifications, round 2 (owner 2026-12-21, project_specs.md "Predict notifications, round 2"). */
/** Big Pick: at least this share of the starting coins AND of the bettor's free coins right before the pick. */
export const BIG_SHARE = 0.25;
/** Bold Pick: at least BOLD_COINS at a bought price of BOLD_PRICE or less. */
export const BOLD_PRICE = 0.15;
export const BOLD_COINS = 50;
/** Bets Against You: at least this many coins on a player's worse side. */
export const AGAINST_COINS = 50;
/** Underdog Love: at least AGAINST_COINS on a player at this price or less. */
export const UNDERDOG_PRICE = 0.2;
/** Copycat: this many other people take the same side within COPYCAT_MS after the first. */
export const COPYCAT_PEOPLE = 3;
export const COPYCAT_MS = 3_600_000;

export type PlannedBetPushes = {
  /** A big bet about one player: that player, and the pick ("on you to shoot over 71.5"). */
  whale?: { to: string; pick: string };
  /** A player bet on themselves in a Head To Head: the other player, and the line ("Cam -1.5 today"). */
  challenge?: { to: string; line: string; pair: [string, string]; scope: string };
  /** A big pick (anonymous) to everyone but the bettor and `skip` (the player(s) it's about, who get their own). */
  bigPick?: { skip: string[] };
  /** A long-shot pick (bettor named) to everyone but the bettor and `skip` (the player it's against); `payout` = coins it would pay. */
  boldPick?: { payout: number; skip: string[] };
  /** A pick on a player's worse side: added to that player's 15-minute window (`words` for the summary). */
  against?: { to: string; words: string };
  /** A pick on a player at a long price (anonymous): that player. */
  underdog?: { to: string; pick: string };
};

const betOf = (key: string) => key.split(":")[0].split("@")[0];
const sign = (n: number) => n > 0 ? `+${n}` : String(n);
/** What winning each pick-one pool means. */
const POOL_WORDS: Record<string, string> = {
  individualWinner: "to win the trip", lowTotal: "to have the lowest total", lowRoundToday: "to shoot the low round", lastPlace: "to finish last",
  topPointEarner: "to earn the most points", bottomPointEarner: "to earn the fewest points",
  highTotalPlayer: "to have the highest total", highRoundToday: "to shoot the high round",
  "greensLeader:most": "to hit the most greens", "greensLeader:least": "to hit the fewest greens",
  "fairwaysLeader:most": "to hit the most fairways", "fairwaysLeader:least": "to hit the fewest fairways",
  "puttsLeader:most": "to have the most putts", "puttsLeader:least": "to have the fewest putts",
  "birdies:most": "to make the most birdies or better", "birdies:least": "to make the fewest birdies or better", "doubles:most": "to make the most doubles", "doubles:least": "to make the fewest doubles",
};
const LINE_BETS = new Set(["roundScore", "tripScore", "frontNine", "backNine", "roundBirdies", "roundDoubles", "playerPoints"]);

/** The player a bet is about and the pick in words, or null when it isn't about one player. */
export function betAbout(key: string, outcome: number, outcomes?: string[], baseOutcomes?: string[]): { player: string; pick: string } | null {
  // A Day / Session version's tag is left out; its words say which ("… for Day 2" / "… in Session 3").
  const no = splitNoKey(key), raw = no ? no.base : key, tag = raw.match(/^[^:]+:([ds])(\d+)(?=:|$)/);
  const base = raw.replace(/^([^:]+):[ds]\d+(?=:|$)/, "$1"), bet = betOf(base), parts = base.split(":");
  const about = betAboutPlain(bet, base, parts, no, outcome, outcomes, baseOutcomes);
  return about && tag ? { ...about, pick: `${about.pick} ${tag[1] === "d" ? `on Day ${tag[2]}` : `in Round ${Number(tag[2]) + 1}`}` } : about;
}
function betAboutPlain(bet: string, base: string, parts: string[], no: { base: string; option: number } | null, outcome: number, outcomes?: string[], baseOutcomes?: string[]): { player: string; pick: string } | null {
  const hole = holeKeyParts(base);
  if (hole) {
    const what = hole.type === "sc" ? `to score ${outcome === 0 ? "over" : "under"} ${parts[parts.length - 1]}` : `to ${outcome === 0 ? "hit" : "miss"} the ${hole.type === "fw" ? "fairway" : "green"}`;
    return { player: hole.player, pick: `on you ${what} on hole ${hole.hole}` };
  }
  if (LINE_BETS.has(bet) && parts.length >= 4) {
    const player = parts.slice(2, -1).join(":"), side = outcome === 0 ? "over" : "under";
    // The outcome's own words when known ("Cam over +4" for the trip, to par); else the line.
    const shown = outcomes?.[outcome]?.startsWith(`${player} `) ? outcomes[outcome].slice(player.length + 1) : `${side} ${parts[parts.length - 1]}`;
    const what = bet === "playerPoints" ? `to earn ${shown} points` : bet === "roundBirdies" ? `to make ${shown} birdies or better` : bet === "roundDoubles" ? `to make ${shown} doubles`
      : bet === "frontNine" ? `to shoot ${shown} on the front 9` : bet === "backNine" ? `to shoot ${shown} on the back 9` : `to shoot ${shown}`;
    return { player, pick: `on you ${what}` };
  }
  if (bet === "roundStats" || bet === "tripStats") {
    const at = parts.findIndex((p, i) => i > 0 && ["putts", "threePutts", "gir", "fairways"].includes(p));
    if (at < 0) return null;
    const player = parts.slice(at + 1, -1).join(":");
    const shown = outcomes?.[outcome]?.startsWith(`${player} `) ? outcomes[outcome].slice(player.length + 1).toLowerCase() : `${outcome === 0 ? "over" : "under"} ${parts[parts.length - 1]} ${parts[at]}`;
    return { player, pick: `on you to have ${shown}` };
  }
  if (bet === "topThree") return { player: parts.slice(1).join(":"), pick: outcome === 0 ? "on you to finish top 3" : "on you to miss the top 3" };
  if (bet === "bottomThree") return { player: parts.slice(1).join(":"), pick: outcome === 0 ? "on you to finish bottom 3" : "on you to stay out of the bottom 3" };
  const pool = base.replace(/@[a-z]+/, "").replace(/:r\d+(?=:|$)/, "");
  const words = POOL_WORDS[pool];
  if (!words) return null;
  if (no) { const player = baseOutcomes?.[no.option]; return player ? { player, pick: outcome === 0 ? `on you ${words}` : `on you not ${words.replace(/^to /, "to ")}` } : null; }
  const player = outcomes?.[outcome];
  return player ? { player, pick: `on you ${words}` } : null;
}

/** Every notification one bet sends. `bettor` = the bettor's trip name; `price` = the price bought at, `payout` = coins it
 * would pay, `coinsBefore` = the bettor's free coins right before the pick. Parlays send none (the caller skips them). */
export function plannedBetPushes(input: { key: string; outcome: number; spend: number; bettor: string; outcomes?: string[]; baseOutcomes?: string[]; price: number; payout: number; coinsBefore: number }): PlannedBetPushes {
  const { key, outcome, spend, bettor, price, payout, coinsBefore } = input;
  const parts = key.split(":");
  const plan: PlannedBetPushes = {};
  let skip: string[] = [];
  if (betOf(key) === "headToHead" && parts.length >= 5) {
    const [scope, a, b] = [parts[1], parts[2], parts[3]], spread = Number(parts[4]);
    // The winner / tie bet's sides are [A, Tie, B]; a No key names the side it's against after "|no:".
    const winner = parts[4].startsWith("win"), no = key.match(/\|no:(\d+)$/), side = !winner ? (outcome === 0 ? 0 : 2) : !no ? outcome : outcome === 0 ? Number(no[1]) : 1;
    const picked = side === 0 ? a : b, other = side === 0 ? b : a, spreadPicked = outcome === 0 ? spread : -spread;
    const when = scope === "today" ? "today" : /^round\d/.test(scope) ? `in Round ${scope.slice(5)}` : /^day\d/.test(scope) ? `for Day ${scope.slice(3)}` : scope === "day" ? "for the day" : "over the trip";
    skip = [a, b];
    if (side === 1) { /* a tie, or a No: nobody is backed, so no message to either player */ }
    else if (bettor === a || bettor === b) {
      // On yourself: a challenge (any amount). Betting your opponent is locked, so nothing is sent.
      if (bettor !== picked) return {};
      plan.challenge = { to: other, line: `${picked} ${winner ? "to win" : Number.isFinite(spreadPicked) ? sign(spreadPicked) : ""} ${when}`.replace(/\s+/g, " ").trim(), pair: [a, b], scope };
    } else if (spend >= AGAINST_COINS) plan.against = { to: other, words: `${picked} to beat you` };
  } else {
    const about = betAbout(key, outcome, input.outcomes, input.baseOutcomes);
    if (about) skip = [about.player];
    if (about && about.player !== bettor) {
      const worse = worseForMe(key, outcome, about.player, input.outcomes, input.baseOutcomes);
      // Whale and Bets Against You on one pick: only Bets Against You (owner 2026-12-24: no doubles).
      if (spend >= WHALE_COINS && !(worse && spend >= AGAINST_COINS)) plan.whale = { to: about.player, pick: about.pick };
      if (worse && spend >= AGAINST_COINS) plan.against = { to: about.player, words: about.pick.replace(/^on you /, "") };
      // Whale and Underdog on one pick: only Whale.
      if (!worse && !plan.whale && spend >= AGAINST_COINS && price <= UNDERDOG_PRICE) plan.underdog = { to: about.player, pick: about.pick };
    }
  }
  // Big and Bold on one pick: only Bold.
  // Not to the player it's against: they can't join a pick on themselves doing worse (owner 2026-12-21).
  if (spend >= BOLD_COINS && price <= BOLD_PRICE) plan.boldPick = { payout, skip: plan.against ? [plan.against.to] : [] };
  else if (spend >= BIG_SHARE * STARTING_COINS && spend >= BIG_SHARE * coinsBefore) plan.bigPick = { skip };
  return plan;
}

/** The grouped "Bets Against You" words for one window's picks (one pick names the bettor; several list up to 3). */
export function againstSummary(picks: { bettor: string; words: string; coins: number }[]): { title: string; body: string } {
  if (picks.length === 1) {
    const [p] = picks, coins = Math.round(p.coins).toLocaleString("en-US");
    // "to shoot over 78.5" / "not to win the trip" read "on you …"; a Head To Head's "Ace to beat you" reads "on Ace to beat you".
    return { title: `${p.bettor} bet against you`, body: /^(to|not) /.test(p.words) ? `${coins} coins on you ${p.words}` : `${coins} coins on ${p.words}` };
  }
  const more = picks.length - 3;
  return { title: `${picks.length} picks against you`, body: `${picks.slice(0, 3).map((p) => p.words).join(", ")}${more > 0 ? ` +${more} more` : ""}` };
}

/** Copycat: `log` = the bets on one key and side. The first bettor, once COPYCAT_PEOPLE others took the same side within
 * COPYCAT_MS after them (each person counted once); else null. */
export function copycatOf(log: { profileId: string; at: number }[], now: number): { profileId: string; at: number } | null {
  const seen = log.filter((b) => b.at <= now).sort((x, y) => x.at - y.at);
  const first = seen[0];
  // Only while the hour is still on: an old copied pick doesn't send days later.
  if (!first || now - first.at > COPYCAT_MS) return null;
  const others = new Set(seen.filter((b) => b.profileId !== first.profileId && b.at - first.at <= COPYCAT_MS).map((b) => b.profileId));
  return others.size >= COPYCAT_PEOPLE ? { profileId: first.profileId, at: first.at } : null;
}
