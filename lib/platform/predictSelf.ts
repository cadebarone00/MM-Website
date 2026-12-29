import { holeKeyParts } from "./predictHoles";
import { splitNoKey } from "./predictPools";

/**
 * No betting on yourself to do worse (owner 2026-12-08: "a bettor should not be able to bet on themselves doing worse than
 * the line given"). Shared by the phone (the side shows a lock) and the server (it refuses the trade). `me` = the bettor's
 * trip name (the names in pool keys and outcomes). `outcomes` = the pool's outcome labels when known (needed for the
 * pick-one bets and matches; the line bets and Head To Head read the names from the key).
 */

/** Over / under lines about one player: the worse side (0 = over, 1 = under). */
const LINE_WORSE: Record<string, 0 | 1> = { roundScore: 0, frontNine: 0, backNine: 0, tripScore: 0, roundDoubles: 0, roundBirdies: 1, playerPoints: 1 };
/** Stats lines: putts and 3-putts over are worse; greens and fairways under. */
const STAT_WORSE: Record<string, 0 | 1> = { putts: 0, threePutts: 0, gir: 1, fairways: 1 };
/** Pick-one pools where being picked is good (No on you is worse) or bad (Yes on you is worse). */
const GOOD_POOLS = new Set(["individualWinner", "lowTotal", "lowRoundToday", "topPointEarner", "birdies:most", "doubles:least",
  "greensLeader:most", "fairwaysLeader:most", "puttsLeader:least"]);
const BAD_POOLS = new Set(["lastPlace", "bottomPointEarner", "birdies:least", "doubles:most", "highTotalPlayer", "highRoundToday",
  "greensLeader:least", "fairwaysLeader:least", "puttsLeader:most"]);

const betOf = (key: string) => key.split(":")[0].split("@")[0];
const names = (side: string) => side.split(" & ").map((n) => n.trim());
const stripLine = (label: string) => label.replace(/ [+-]?\d+(\.\d+)?$/, "");

export function worseForMe(key: string, outcome: number, me: string | null | undefined, outcomes?: string[], baseOutcomes?: string[]): boolean {
  if (!me) return false;
  // A Day / Session version's tag ("roundScore:d2:…", "topThree:s1:…") is left out: the rest reads the same (owner 2026-12-08).
  const no = splitNoKey(key), base = (no ? no.base : key).replace(/^([^:]+):[ds]\d+(?=:|$)/, "$1"), bet = betOf(base), parts = base.split(":");
  // Head To Head: your opponent's side.
  if (bet === "headToHead" && parts.length >= 5) {
    const [a, b] = [parts[2], parts[3]];
    // The winner / tie bet ([A, Tie, B]): your opponent to win, or No on you. A tie is fine either way.
    if (parts[4] === "win") {
      const other = me === a ? 2 : me === b ? 0 : null;
      return other !== null && (no ? (no.option === other && outcome === 0) || (no.option === 2 - other && outcome === 1) : outcome === other);
    }
    return (me === a && outcome === 1) || (me === b && outcome === 0);
  }
  // Hole Bets: missing the fairway or green, or going over on the score.
  const hole = holeKeyParts(base);
  if (hole) return hole.player === me && outcome === (hole.type === "sc" ? 0 : 1);
  // Top 3: No on you.
  if (bet === "topThree") return parts.slice(1).join(":") === me && outcome === 1;
  // Bottom 3: Yes on you.
  if (bet === "bottomThree") return parts.slice(1).join(":") === me && outcome === 0;
  // Score / birdies / doubles lines: bet:round:name:line.
  if (bet in LINE_WORSE && parts.length >= 4) return parts.slice(2, -1).join(":") === me && outcome === LINE_WORSE[bet];
  // Stats lines: bet[:round]:stat:name:line.
  if (bet === "roundStats" || bet === "tripStats") {
    const at = parts.findIndex((p, i) => i > 0 && p in STAT_WORSE);
    return at > 0 && parts.slice(at + 1, -1).join(":") === me && outcome === STAT_WORSE[parts[at]];
  }
  // Matches (Matches card): the winner (left / Halved / right) and the margin (left / right); team score lines unchanged.
  if (bet === "todayMatches" && outcomes) {
    if (parts.length === 3 && outcomes.length === 3) return (names(outcomes[0]).includes(me) && outcome === 2) || (names(outcomes[2]).includes(me) && outcome === 0);
    if (parts[3]?.startsWith("m") && outcomes.length === 2) return (names(stripLine(outcomes[0])).includes(me) && outcome === 1) || (names(stripLine(outcomes[1])).includes(me) && outcome === 0);
    return false;
  }
  // Pick-one pools (Winner, Low Round, Last Place, Most / Fewest…): a "No" on you where being picked is good, a "Yes" on
  // you where being picked is bad. The pool name is the key without its "@net" part or round.
  const pool = base.replace(/@[a-z]+/, "").replace(/:r\d+(?=:|$)/, ""); // "lowRoundToday:r2" → "lowRoundToday"
  if (no && GOOD_POOLS.has(pool)) return baseOutcomes?.[no.option] === me && outcome === 1;
  if (!no && BAD_POOLS.has(pool)) return outcomes?.[outcome] === me;
  return false;
}
