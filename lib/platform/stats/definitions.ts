/**
 * GOLF CONTEXT, kept in the code (owner 2026-12-30: "continue to learn context as we go and save it in the code").
 * Every stat Balata shows has one name and one meaning, here. A screen, push or share picture takes its LABEL from this
 * file and its NUMBER from `statsFor` (count.ts), so the word on the screen can never promise something the number is not.
 * When the owner teaches a new piece of golf context, it is added here first, with the date, then counted in count.ts.
 */
export interface StatDefinition { label: string; meaning: string; /** Owner decisions and the reasoning, newest last. */ context?: string }

export const STAT_DEFINITIONS = {
  birdies: {
    label: "Birdies",
    meaning: "Holes played in exactly one under par.",
    context: "Owner 2026-12-30: an eagle is NOT a birdie. A number labelled Birdies never includes eagles; the combined number has its own name, Birdies or Better.",
  },
  eagles: {
    label: "Eagles",
    meaning: "Holes played in two or more under par (an albatross and a hole-in-one on a par 4 or 5 count here in the scoring mix).",
  },
  birdiesOrBetter: {
    label: "Birdies or Better",
    meaning: "Holes played under par: birdies plus eagles or better.",
    context: "Owner 2026-12-30: this is the number for anything that means 'went under par on a hole' (records, bets, leaders). It must be labelled Birdies or Better, never just Birdies.",
  },
  birdieStreak: {
    label: "Birdie Streak",
    meaning: "The longest run of holes in a row, inside one round, each no worse than birdie. It carries how many holes and how many strokes under par.",
    context: "Owner 2026-12-30: an eagle is an upgrade on a birdie, so it keeps the streak going; only a par or worse ends it. Birdie, birdie, birdie, eagle, birdie is a 5-hole streak, 6 under. The same rule is used for notifications and Highlights.",
  },
  parOrBetter: { label: "Pars or Better", meaning: "Holes played in par or under." },
  doubles: { label: "Doubles or Worse", meaning: "Holes played in two or more over par." },
  greens: {
    label: "Greens in Regulation",
    meaning: "Greens the player marked as hit, out of the holes where they marked hit or miss.",
    context: "Owner 2026-12-30: the box the player ticked is the truth. It is never worked out from score and putts.",
  },
  fairways: {
    label: "Fairways Hit",
    meaning: "Fairways marked as hit (center), out of the par 4s and 5s where the player marked the tee shot. A par 3 has no fairway.",
    context: "Owner 2026-12-30: on a past card that tracked fairways, a par 4 or 5 left unmarked is a miss. Going forward a hole cannot be submitted with the mark missing when the round tracks fairways.",
  },
  putts: {
    label: "Putts",
    meaning: "Putts as entered. Putts must be lower than the score on the hole (a hole-in-one is 1 stroke, 0 putts).",
    context: "Owner 2026-12-30: an impossible number is never corrected quietly. The player is stopped when entering it ('Score & Putts are not possible'). The same goes for a green ticked as hit that the score and putts rule out ('Green & Putts are not possible'); a green ticked as missed is always allowed, because players putt from the fringe.",
  },
  puttsPerRound: { label: "Putts per Round", meaning: "Average putts over full 18-hole rounds where every hole has putts.", context: "Owner 2026-12-14: per-round averages use real 18-hole rounds only (no 9-hole rounds, no par-3 courses)." },
  puttsPerGreen: {
    label: "Putts per Green",
    meaning: "PPG: putts divided by the greens played, which is every hole that has putts entered.",
    context: "Owner 2026-12-30: 'PPG is Putts Per Green.' Every hole has a green, so this is putts over holes played, not only over greens hit in regulation.",
  },
  puttsPerGreenHit: { label: "Putts per Green Hit", meaning: "Average putts on the greens the player hit. Putts per hole, over every hole with putts, is a separate number." },
  scrambling: { label: "Scrambling", meaning: "Par or better on holes where the green was missed." },
  // Live trip Stats (owner 2027-01-02): this-trip one-round bests and streaks.
  parStreak: { label: "Par or Better Streak", meaning: "The longest run of holes in a row, inside one round, each par or better. A hole not yet played ends it." },
  onePuttStreak: { label: "One-Putt Streak", meaning: "The longest run of holes in a row, inside one round, with exactly one putt." },
  high18: { label: "High Round", meaning: "The highest total on a real 18-hole round." },
  front9: { label: "Best Front 9", meaning: "The fewest strokes on holes 1 to 9 of an 18-hole round, all nine played." },
  back9: { label: "Best Back 9", meaning: "The fewest strokes on holes 10 to 18 of an 18-hole round, all nine played." },
  birdiesInRound: { label: "Most Birdies or Better in a Round", meaning: "The most holes under par on one card." },
  fewestPutts: { label: "Fewest Putts in a Round", meaning: "The fewest putts on a real 18-hole round with putts on every hole." },
  fairwaysInRound: { label: "Most Fairways in a Round", meaning: "The most fairways hit (center) on one card." },
  greensInRound: { label: "Most Greens in a Round", meaning: "The most greens in regulation on one card." },
  scoringAverage: { label: "Scoring Average", meaning: "Average score over real 18-hole rounds." },
} as const satisfies Record<string, StatDefinition>;

export type StatKey = keyof typeof STAT_DEFINITIONS;
