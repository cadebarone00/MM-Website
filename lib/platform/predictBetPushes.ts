import { splitNoKey } from "./predictPools";

/**
 * Predict notifications (owner 2026-12-08, project_specs.md "Predict notifications: whale bets, challenges, tails"):
 * which notifications one bet sends, and the words. Pure (the server sends them: lib/notifications/predictPushes.ts).
 */
export const WHALE_COINS = 200;

export type PlannedBetPushes = {
  /** A big bet about one player: that player, and the pick ("on you to shoot over 71.5"). */
  whale?: { to: string; pick: string };
  /** A player bet on themselves in a Head To Head: the other player, and the line ("Cam -1.5 today"). */
  challenge?: { to: string; line: string; pair: [string, string]; scope: string };
  /** A big Head To Head bet between two other players: who it's against, and the two players (not told). */
  tail?: { against: string; pair: [string, string] };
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
  "birdies:most": "to make the most birdies", "birdies:least": "to make the fewest birdies", "doubles:most": "to make the most doubles", "doubles:least": "to make the fewest doubles",
};
const LINE_BETS = new Set(["roundScore", "tripScore", "frontNine", "backNine", "roundBirdies", "roundDoubles"]);

/** The player a bet is about and the pick in words, or null when it isn't about one player. */
export function betAbout(key: string, outcome: number, outcomes?: string[], baseOutcomes?: string[]): { player: string; pick: string } | null {
  // A Day / Session version's tag is left out; its words say which ("… for Day 2" / "… in Session 3").
  const no = splitNoKey(key), raw = no ? no.base : key, tag = raw.match(/^[^:]+:([ds])(\d+)(?=:|$)/);
  const base = raw.replace(/^([^:]+):[ds]\d+(?=:|$)/, "$1"), bet = betOf(base), parts = base.split(":");
  const about = betAboutPlain(bet, base, parts, no, outcome, outcomes, baseOutcomes);
  return about && tag ? { ...about, pick: `${about.pick} ${tag[1] === "d" ? `on Day ${tag[2]}` : `in Session ${Number(tag[2]) + 1}`}` } : about;
}
function betAboutPlain(bet: string, base: string, parts: string[], no: { base: string; option: number } | null, outcome: number, outcomes?: string[], baseOutcomes?: string[]): { player: string; pick: string } | null {
  if (LINE_BETS.has(bet) && parts.length >= 4) {
    const player = parts.slice(2, -1).join(":"), side = outcome === 0 ? "over" : "under";
    // The outcome's own words when known ("Cam over +4" for the trip, to par); else the line.
    const shown = outcomes?.[outcome]?.startsWith(`${player} `) ? outcomes[outcome].slice(player.length + 1) : `${side} ${parts[parts.length - 1]}`;
    const what = bet === "roundBirdies" ? `to make ${shown} birdies` : bet === "roundDoubles" ? `to make ${shown} doubles`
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
  const pool = base.replace(/@[a-z]+/, "").replace(/:r\d+(?=:|$)/, "");
  const words = POOL_WORDS[pool];
  if (!words) return null;
  if (no) { const player = baseOutcomes?.[no.option]; return player ? { player, pick: outcome === 0 ? `on you ${words}` : `on you not ${words.replace(/^to /, "to ")}` } : null; }
  const player = outcomes?.[outcome];
  return player ? { player, pick: `on you ${words}` } : null;
}

/** Every notification one bet sends. `bettor` = the bettor's trip name. Parlays send none (the caller skips them). */
export function plannedBetPushes(input: { key: string; outcome: number; spend: number; bettor: string; outcomes?: string[]; baseOutcomes?: string[] }): PlannedBetPushes {
  const { key, outcome, spend, bettor } = input;
  const parts = key.split(":");
  if (betOf(key) === "headToHead" && parts.length >= 5) {
    const [scope, a, b] = [parts[1], parts[2], parts[3]], spread = Number(parts[4]);
    const picked = outcome === 0 ? a : b, other = outcome === 0 ? b : a, spreadPicked = outcome === 0 ? spread : -spread;
    const when = scope === "today" ? "today" : scope === "day" ? "for the day" : "over the trip";
    if (bettor === a || bettor === b) {
      // On yourself: a challenge (any amount). Betting your opponent is locked, so nothing else is sent.
      return bettor === picked ? { challenge: { to: other, line: `${picked} ${Number.isFinite(spreadPicked) ? sign(spreadPicked) : ""} ${when}`.replace(/\s+/g, " ").trim(), pair: [a, b], scope } } : {};
    }
    return spend >= WHALE_COINS ? { tail: { against: other, pair: [a, b] } } : {};
  }
  if (spend < WHALE_COINS) return {};
  const about = betAbout(key, outcome, input.outcomes, input.baseOutcomes);
  return about && about.player !== bettor ? { whale: { to: about.player, pick: about.pick } } : {};
}
