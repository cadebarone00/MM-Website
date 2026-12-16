/**
 * Balata Press: the ONE place its public wording lives (owner 2026-12-15, "one authoritative shared content source").
 * The website's home page and /balata-press guide render it, and the app's game description (lib/platform/roundGames.ts)
 * reads the same summary, so the rules are edited here and nowhere else. Plain data and two small functions: no web
 * or app code, so the phone app can import it too (the same ".ts" import style as the rest of lib/games).
 *
 * The numbers in the examples are NOT typed in: they are worked out by the real scoring engine (pressMatch.ts), and
 * balataPressContent.test.ts checks them. The game's rules and scoring are not changed here.
 *
 * DRAFT wording from the code and project_specs.md ("Feature: Balata Press"). The owner reviews the wording before it
 * goes public. See OWNER_REVIEW_NOTES.
 */
import { scorePressMatch, type PressHole, type PressResult } from "./pressMatch.ts";

/** One short description, used by the app's game picker and as the guide's search-result summary. Same sentence the app already showed. */
export const BALATA_PRESS_SUMMARY =
  "Win a hole: bank one point or press for the stroke margin. Win the next hole to claim it; tie for zero or lose and the point goes to your opponent.";

export const BALATA_PRESS_URL_PATH = "/balata-press";

/** Wording that is not from the code, so the owner can see and change each decision. Not shown on the website. */
export const OWNER_REVIEW_NOTES: readonly string[] = [
  "TIE HANDLING (needs owner approval): drafted with the zero-point tie, which matches the scoring engine: a tied hole scores nothing, and a press settled by a tied hole is worth 0.",
  "DOWNSTREAM CORRECTION (left open for separate product review): what happens when an earlier hole's score is corrected after later holes are played is not described anywhere on the website.",
  "Holes: the engine plays any scheduled number of holes. The guide says 'agree on 9 or 18 before you start'; change if the game should name other lengths.",
  "2 against 2 margin: wording follows the engine (the winning side's best score against the losing side's worst score).",
  "Level at the end: the engine reports points and 'complete' only. The guide says 'most points wins' and does not say how a level match is settled. Add a rule if you want one.",
  "Claim to confirm: 'Balata, our golf app coming in January 2027, includes Balata Press' (app Play setup and scoring exist locally; release timing is yours).",
  "STRATEGY is drafted from the rules' own arithmetic (for example, a press on a one-stroke win can never beat banking it). It is not from the owner or the code's docs; edit freely.",
  "Money: the spec says no money or prize feature is in scope, so the guide describes a points game only.",
];

export type PressRule = { title: string; body: string };
export type PressFaq = { q: string; a: string };

export const BALATA_PRESS = {
  name: "Balata Press",
  /** The hero, top to bottom (owner 2026-12-15, phone layout). */
  brandLine: "Golf is better together.",
  goldLine: "A new golf game by Balata",
  /** Gold line under the title (owner 2026-12-16). */
  subtitle: "Rules and Scoring",
  /** "Presented by" + the Balata logo, and the byline author (owner 2026-12-16). */
  presentedBy: "Presented by",
  author: "Cade Barone",
  appLine: "The fantasy-style golf leaderboard app to run your golf trips, tournaments, and leagues.",
  comingLine: "Coming in January 2027",
  /** The line under the photo at the top of the page. */
  photoCaption: "Two or four players, one scorecard, and a choice on every hole you win.",
  tagline: "Win a hole. Bank the point, or press for more.",
  homeTitle: "Balata Press: a golf game for two or four players",
  homeDescription: "Balata Press is a golf game for two or four players: win a hole, then bank a point or press for more. From Balata, the golf app coming in January 2027.",
  guideTitle: "Balata Press Rules and Scoring | Balata",
  guideDescription: "How to play Balata Press, a golf game for two or four players. The full rules, how points are scored, and a worked six-hole example.",
  /** Two sentences: the first thing on the page, same as every game in the rules library. */
  summary: "Balata Press is a points game for two or four golfers. Win a hole in singles/best-ball match play and bank 1 point, or press that point for the number of strokes you won the hole by. If you win the next hole, claim points for the margin you won the previous hole by, but it’s risky!",
  /** The home page's short "how a hole works". */
  howItWorks: [
    { title: "Bank it", body: "Win a hole and take 1 point right away." },
    { title: "Or press it", body: "Put that point at risk and play for the margin, the number of strokes you won the hole by. The next hole decides: win it and you collect the margin, tie it and the press is worth nothing, lose it and the other side gets 1 point." },
    { title: "The last hole is always banked", body: "Nobody can press the final hole, so it is worth exactly 1 point to whoever wins it." },
  ] satisfies PressRule[],
  rules: [
    { title: "Play 1 against 1 or 2 against 2.", body: "In 2 against 2, each side's lower score on a hole is the one that counts (best ball). Everyone plays their own ball." },
    { title: "Use gross scores.", body: "Count your real strokes. There are no handicap strokes in Balata Press." },
    { title: "The lowest score wins the hole.", body: "If both sides tie, nobody wins the hole and no points are scored." },
    { title: "The winner banks or presses.", body: "Whoever wins a hole chooses: bank 1 point now, or press." },
    { title: "A press is worth the margin.", body: "The margin is how many strokes you won the hole by. Against one opponent, it is the gap between your scores. In 2 against 2, it is the gap between your side's best score and the other side's worst score." },
    { title: "The next hole settles the press.", body: "Win the next hole and you collect the margin. Tie it and the press is worth nothing. Lose it and the other side gets 1 point, and you get none for the pressed hole." },
    { title: "Every hole still counts.", body: "The hole that settles a press is also a hole of its own. Its winner can bank it or press it too." },
    { title: "The last hole can't be pressed.", body: "Whoever wins the final hole banks 1 point." },
    { title: "Play every hole.", body: "Agree on 9 or 18 holes before you start, and play all of them. A big lead never ends the match early." },
    { title: "Most points wins.", body: "Add up each side's points after the last hole. Balata Press is a points game." },
  ] satisfies PressRule[],
  /** "Quick calls": the questions people ask on the tee. Text may use **bold**. */
  quickCalls: [
    "**Can I press a tied hole?** No. Only the winner of a hole can press it.",
    "**Can I press the final hole?** No. Its winner banks 1 point.",
    "**Do handicaps count?** No. Balata Press uses gross scores.",
  ],
  /** Drafted from the rules' own arithmetic (see OWNER_REVIEW_NOTES). */
  strategy: [
    "**Never press a one-stroke win.** The best you can do is the same 1 point you could have banked, and you risk handing the other side a point.",
    "**Press when you win big.** A win by 3 strokes pays 3 if you win the next hole too.",
    "**Look at the next hole before you press.** A press rides on the hole that follows. Press when that hole suits your game.",
    "**In 2 against 2, a big number from the other side helps you.** The margin is measured to their worst score, so one blow-up hole makes your press worth more.",
    "**Trailing late? Press.** It is the only way a hole can be worth more than 1 point. The last hole can't be pressed, so make your move before then.",
    "**Leading late? Bank it.** A banked point can't be taken back.",
  ],
  faq: [
    { q: "How many people can play Balata Press?", a: "Two or four. Two golfers play 1 against 1, and four golfers play in two teams of two, which makes it a good game for foursomes." },
    { q: "Do handicaps count?", a: "No. Balata Press uses gross scores, which means your real strokes." },
    { q: "Who decides whether to press?", a: "Only the winner of the hole. If you lose or tie a hole, you can't press it." },
    { q: "Can I press the last hole?", a: "No. The winner of the last hole banks 1 point." },
    { q: "What happens when a hole is tied?", a: "Nobody wins it and no points are scored. If you pressed the hole before it, that press is worth nothing." },
    { q: "Can I play it without an app?", a: "Yes. All you need is a scorecard and a pencil. Balata, our golf app coming in January 2027, includes Balata Press." },
  ] satisfies PressFaq[],
  cta: "Want to play Balata Press? It is coming to the Balata golf app in January 2027.",
} as const;

// ---------------------------------------------------------------------------------------------------------------------
// Worked examples: worked out by the scoring engine, so the page cannot disagree with the game.
// ---------------------------------------------------------------------------------------------------------------------

/** A six-hole, 1 against 1 match. "You" is side a, "Them" is side b. Gross scores. `press` = the winner of the hole pressed it. */
export const EXAMPLE_HOLES: readonly PressHole[] = [
  { a: [4], b: [5], press: false }, // you win by 1 and bank it
  { a: [6], b: [4], press: true },  // they win by 2 and press
  { a: [5], b: [3], press: true },  // they win the next hole too: the press pays 2, and they press this one as well
  { a: [4], b: [4], press: false }, // tied: that press is worth 0
  { a: [3], b: [5], press: false }, // you win by 2 and bank it
  { a: [4], b: [5], press: false }, // the last hole: you win and bank 1
];
export const EXAMPLE_TOTAL_HOLES = EXAMPLE_HOLES.length;

/**
 * The page's 1 vs 1 / 2 vs 2 switch (owner 2026-12-16). Only the rules that differ by format are swapped; every other rule is the
 * shared text above. Wording is split from the shared rules, not new rules (owner to review).
 */
export type PressFormat = "1v1" | "2v2";
export const PRESS_FORMATS: Record<PressFormat, { label: string; long: string; playRule: PressRule; marginBody: string }> = {
  "1v1": {
    label: "1 vs 1", long: "1 against 1",
    playRule: { title: "Play 1 against 1.", body: "Two golfers, each playing their own ball." },
    marginBody: "The margin is how many strokes you won the hole by: the gap between your score and your opponent's score.",
  },
  "2v2": {
    label: "2 vs 2", long: "2 against 2",
    playRule: { title: "Play 2 against 2.", body: "Each side's lower score on a hole is the one that counts (best ball). Everyone plays their own ball." },
    marginBody: "The margin is how many strokes you won the hole by: the gap between your side's best score and the other side's worst score.",
  },
};

/** A six-hole, 2 against 2 match: "You" = you and your partner (side a), "Them" = the other pair (side b). Gross scores. */
export const EXAMPLE_HOLES_2V2: readonly PressHole[] = [
  { a: [4, 5], b: [5, 6], press: false }, // your best 4 beats their best 5: bank 1
  { a: [6, 5], b: [4, 6], press: true },  // their 4 wins; margin = 4 to your worst 6 = 2, they press
  { a: [5, 6], b: [4, 5], press: false }, // they win the next hole too: the press pays 2, they bank this one
  { a: [4, 5], b: [4, 6], press: false }, // best balls tie: no points
  { a: [3, 6], b: [5, 5], press: true },  // your 3 wins; margin = 3 to their worst 5 = 2, you press
  { a: [4, 5], b: [5, 6], press: false }, // the last hole: you win it, so the press pays 2 and you bank 1
];

export type ExampleCell = { hole: number; you: number; them: number; pointsTo: "you" | "them" | null; points: number; press: boolean; note: string };
export type Example = { cells: ExampleCell[]; youPoints: number; themPoints: number; result: PressResult };

export function workedExample(holes: readonly PressHole[] = EXAMPLE_HOLES, total = holes.length): Example {
  const result = scorePressMatch(holes, total);
  const cells = result.holes.map((h, i): ExampleCell => {
    const hole = holes[i];
    const winner = h.winner;
    const pts = h.points ?? 0;
    const recipient: "a" | "b" | null = pts === 0 || winner === null ? null : pts < 0 ? (winner === "a" ? "b" : "a") : winner;
    const subject = (side: "a" | "b") => (side === "a" ? "You" : "They");
    const other = (side: "a" | "b") => (side === "a" ? "b" : "a");
    let note: string;
    if (winner === null) note = "Tied hole, no points.";
    else if (!h.pressed) note = `${subject(winner)} win and bank 1 point.`;
    else if (pts < 0) note = `${subject(winner)} win and press. ${subject(other(winner))} win the next hole, so ${subject(other(winner))} get 1 point.`;
    else if (pts === 0) note = `${subject(winner)} win and press. The next hole is tied, so the press pays 0.`;
    else note = `${subject(winner)} win and press. ${subject(winner)} win the next hole too, so the press pays ${pts}.`;
    return {
      hole: i + 1, you: hole.a[0], them: hole.b[0], press: h.pressed,
      pointsTo: recipient === "a" ? "you" : recipient === "b" ? "them" : null, points: Math.abs(pts), note,
    };
  });
  return { cells, youPoints: result.a, themPoints: result.b, result };
}

/** What a press is worth, for a press that won the hole by `margin` strokes, in each of the three cases for the next hole. */
export type PressOutcomes = { margin: number; nextHoleWon: number; nextHoleTied: number; nextHoleLostGivesOpponent: number };
export function pressOutcomes(margin = 2): PressOutcomes {
  const pressed: PressHole = { a: [4], b: [4 + margin], press: true };
  const worth = (next: PressHole) => scorePressMatch([pressed, next], 3).holes[0].points ?? 0;
  return {
    margin,
    nextHoleWon: worth({ a: [4], b: [5], press: false }),
    nextHoleTied: worth({ a: [4], b: [4], press: false }),
    nextHoleLostGivesOpponent: Math.abs(worth({ a: [5], b: [4], press: false })),
  };
}
