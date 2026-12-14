/**
 * The golf games rules library pages (owner 2026-12-13). Started from the owner's Google Drive docs ("Golf Games and
 * Formats"), rewritten in plain, relaxed words (no rule numbers, no rulebook names), and laid out the same way on every
 * page: two-sentence summary, then Rules, Scoring, Strategy (owner 2026-12-13). Scoring keeps the example tables. `**text**` = bold;
 * a "label" block is a small heading inside a part (e.g. "Quick calls", "Example: three holes").
 */
import type { GameRule } from "./gameRules";

export const GAME_RULE_CONTENT: GameRule[] = [
  // ───────────── Team formats ─────────────
  {
    slug: "best-ball", name: "Best Ball", aliases: ["Best ball", "Four-ball", "Fourball"], category: "team",
    oneLine: "Everyone plays their own ball, the low score counts",
    seoTitle: "Best Ball Golf Rules & Scoring (Four-Ball) | Balata",
    seoDescription: "Best ball golf rules and scoring: each player plays their own ball and the team counts the lowest score on each hole. Stroke play, match play and handicaps.",
    summary: "You and your partner each play your own ball, and the better score on each hole is the team's score. Play it for total strokes or hole by hole.",
    rules: [
      { kind: "list", items: [
        "Teams of two. Each of you plays your own ball, start to finish.",
        "On every hole, the better of your two scores counts.",
        "If your partner already has the better score, you can pick up.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Is this a scramble?** No. You never play your partner's ball.",
        "**Do we both have to finish?** No. Once your score can't count, pick it up.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Stroke play:** add up the team's best score on each hole. Lowest total wins.",
        "**Match play:** lower team score wins the hole. Win the most holes.",
        "**Handicaps:** most groups give each player 85% of their handicap for stroke play and 90% for match play.",
      ] },
      { kind: "label", text: "Example: three holes" },
      { kind: "table", columns: ["Hole", "Par", "Andy", "Ben", "Team score"], rows: [
        ["1", "4", "5", "**4**", "4"],
        ["2", "3", "**3**", "4", "3"],
        ["3", "5", "**5**", "Picked up", "5"],
      ] },
      { kind: "p", text: "Andy and Ben are even par after three holes, even though neither of them was on his own." },
    ],
    strategy: [
      { kind: "list", items: [
        "Partner already safe for par? Go at the flag. Your bad score won't count.",
        "Don't both play safe. One of you plays smart, the other goes for birdie.",
        "Pick a partner whose misses are different from yours.",
      ] },
    ],
    faq: [
      { q: "What is the difference between best ball and a scramble?", a: "In best ball, everyone plays their own ball. In a scramble, everyone hits from the team's best shot." },
      { q: "Is best ball the same as four-ball?", a: "Yes. Four-ball is just the official name for two-person best ball." },
    ],
    related: ["scramble", "shamble", "match-play"],
    cta: "Want to play Best Ball? Run your next team event in the Balata Golf App.",
  },
  {
    slug: "scramble", name: "Scramble", category: "team",
    oneLine: "Everyone hits, play the best shot every time",
    seoTitle: "Scramble Golf Format: Rules, Handicaps and Strategy | Balata",
    seoDescription: "How a golf scramble works: rules, drive requirements, team handicaps, a worked scoring example and the disputes friend groups argue about.",
    summary: "Everybody tees off, you pick the best shot, and everybody hits again from there until the ball's in. One team score per hole, and the lowest total wins.",
    rules: [
      { kind: "list", items: [
        "Everyone tees off. Pick the best drive.",
        "Everyone drops a ball within one club length of it. Don't move it closer to the hole, and keep it on the same stuff. Fairway stays fairway, rough stays rough.",
        "On the green, place your ball within a putter head of the spot.",
        "Keep picking the best shot until somebody holes it. That's your team score.",
        "**Popular add-on:** everyone's drive has to get used a few times (3 each for a foursome over 18).",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Can I move it out of the rough?** No.",
        "**Do par-3 tee shots count as drives?** Yes, unless your event says no.",
        "**Someone holed it. Do I still putt?** No. The hole's over.",
        "**Mulligans?** Only if your event sells them.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Handicaps:** a common way is 25%, 20%, 15% and 10% of each player's handicap, lowest to highest, added together. For two players, 35% and 15%.",
      ] },
      { kind: "label", text: "Example: one par 5" },
      { kind: "table", columns: ["Shot", "Ball used", "Why"], rows: [
        ["Drive", "Andy's, in the fairway", "A clean lie beats 15 extra yards in the rough"],
        ["Second", "Cole's layup, 90 yards out", "A full wedge beats a long bunker shot"],
        ["Third", "Dan's, 8 feet away", "Closest to the hole"],
        ["Putt", "Andy makes it", "**Birdie 4**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Have your steadiest driver go first. Once one ball is safe, everyone else can swing hard.",
        "Pick the best lie, not just the longest ball.",
        "Use up your required drives early, on short holes where it doesn't hurt.",
      ] },
    ],
    faq: [
      { q: "What is the difference between a scramble and best ball?", a: "In a scramble, everyone hits from one best shot. In best ball, everyone plays their own ball and the low score counts." },
      { q: "What is a Texas scramble?", a: "Same game, different name. It usually comes with the rule that everyone's drive has to be used a few times." },
    ],
    related: ["best-ball", "skins", "stableford"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "shamble", name: "Shamble", category: "team",
    oneLine: "Pick the best drive, then everyone plays their own ball",
    seoTitle: "Shamble Golf Format: Rules and Scoring | Balata",
    seoDescription: "How a shamble works in golf: pick the best drive, then everyone plays their own ball in, how many scores count and the handicap allowance.",
    summary: "Everyone tees off and the team picks the best drive, then everyone plays their own ball into the hole. The team keeps the best score, or the best two.",
    rules: [
      { kind: "list", items: [
        "Everyone tees off. Pick the best drive.",
        "Everyone drops a ball within one club length of it, on the same stuff.",
        "From there, everyone plays their own ball until it's in.",
        "You can add the rule that everyone's drive gets used a few times, like a scramble.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Shamble or scramble?** In a shamble, you only pick the best drive. After that, it's your own ball.",
        "**Can I move it out of the rough?** No. Same stuff as the chosen drive.",
        "**How many scores count?** One or two. Pick before you start.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Team score:** the best score on the hole. In a foursome, some groups count the best two. Decide first.",
        "**Handicaps:** a common way is 75% of each player's handicap for teams of two, 65% for teams of four.",
      ] },
      { kind: "label", text: "Example: one par 4, one score counts" },
      { kind: "table", columns: ["Player", "From the chosen drive", "Score"], rows: [
        ["Andy", "Wedge to 15 feet, two putts", "4"],
        ["Ben", "Wedge to 5 feet, makes it", "**3**"],
        ["Cole", "Misses the green, chips, two putts", "5"],
        ["Dan", "Wedge to 20 feet, two putts", "4"],
      ] },
      { kind: "p", text: "Team score: 3." },
    ],
    strategy: [
      { kind: "list", items: [
        "The drive is the big decision. Pick the one with the best angle, not just the longest.",
        "Once a teammate is safe for par, everyone else can go at the flag.",
      ] },
    ],
    faq: [
      { q: "What is a shamble in golf?", a: "Everyone plays from the best drive, then plays their own ball into the hole. The team keeps the best score." },
      { q: "How is a shamble different from best ball?", a: "In best ball, you play your own drive too. In a shamble, everyone starts from the same best drive." },
    ],
    related: ["scramble", "best-ball", "chapman"],
    cta: "Run your next outing in Balata Golf.",
  },
  {
    slug: "alternate-shot", name: "Alternate Shot", aliases: ["Foursomes"], category: "team",
    oneLine: "Two partners, one ball, taking turns",
    seoTitle: "Alternate Shot Golf Format: Rules and Strategy | Balata",
    seoDescription: "How alternate shot (foursomes) works in golf: one ball, partners take turns, who tees off on which holes, the handicap allowance and penalties.",
    summary: "Two partners play one ball and take turns hitting it, switching who tees off every hole. It's also called foursomes, the format you see at the Ryder Cup.",
    rules: [
      { kind: "list", items: [
        "Teams of two, one ball.",
        "Pick who tees off on the odd holes. Your partner takes the even holes.",
        "After the tee shot, take turns until the ball's in the hole.",
        "Penalty strokes don't change whose turn it is.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Wrong person hit?** That's a penalty. In stroke play, add two shots. In match play, you lose the hole. Then fix the order.",
        "**Out of bounds?** The other partner hits next. The penalty doesn't change the order.",
        "**Hitting a provisional?** Whoever's turn is next hits it.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Handicaps:** add your two handicaps together and take half.",
      ] },
      { kind: "label", text: "Example: one par 4 (Andy tees off on odd holes)" },
      { kind: "table", columns: ["Shot", "Who hits", "Result"], rows: [
        ["Tee shot", "Andy", "Fairway"],
        ["Second", "Ben", "Green, 30 feet"],
        ["First putt", "Andy", "3 feet"],
        ["Second putt", "Ben", "**In. Par 4.**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Look at the par 3s before you pick odd or even. Give them to your better iron player.",
        "Leave your partner shots they like, not just shots that are closer.",
      ] },
    ],
    faq: [
      { q: "What is alternate shot in golf?", a: "Two partners play one ball, take turns hitting it, and switch who tees off every hole." },
      { q: "Is alternate shot the same as foursomes?", a: "Yes. Foursomes is just the official name for it." },
    ],
    related: ["chapman", "best-ball", "match-play"],
    cta: "Run your next team event in Balata Golf.",
  },
  {
    slug: "chapman", name: "Chapman", aliases: ["Pinehurst"], category: "team",
    oneLine: "Both tee off, swap balls, pick one, then alternate",
    seoTitle: "Chapman Golf Format: Rules and Scoring | Balata",
    seoDescription: "How the Chapman (Pinehurst) format works in golf: both tee off, swap balls, pick the best second shot, alternate in, plus the 60/40 handicap.",
    summary: "You both tee off, swap balls for the second shot, pick the better one, then take turns until it's in. Some people call it Pinehurst.",
    rules: [
      { kind: "list", items: [
        "You both tee off.",
        "**Swap:** you hit your partner's ball for the second shot, and they hit yours.",
        "Pick the better of the two second shots.",
        "Now take turns. Whoever didn't hit the chosen second shot hits the third.",
        "One team score per hole.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Who hits third?** The partner who didn't hit the second shot you picked.",
        "**Chapman or alternate shot?** Chapman gives you two drives and two second shots before you start taking turns.",
        "**Handicap example:** partners at 8 and 20 get 4.8 + 8 = 12.8, so 13 shots.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Handicaps:** 60% of the lower handicap plus 40% of the higher one.",
      ] },
      { kind: "label", text: "Example: one par 5" },
      { kind: "table", columns: ["Shot", "What happens"], rows: [
        ["Tee shots", "Andy hits the fairway. Ben is in the right rough."],
        ["Second shots", "Ben hits Andy's ball to 80 yards. Andy hits Ben's ball to 150."],
        ["Pick", "The team takes Ben's shot to 80 yards."],
        ["Third", "Andy hits it to 10 feet."],
        ["Fourth", "Ben makes the putt. **Birdie 4.**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Your drive is your partner's second shot. Keep it in the fairway.",
        "Pick the second shot that sets up whoever hits third.",
      ] },
    ],
    faq: [
      { q: "What is a Chapman in golf?", a: "You both tee off, swap balls, pick the best second shot, then take turns until it's in." },
      { q: "Is Chapman the same as Pinehurst?", a: "Yes. Two names, same game." },
    ],
    related: ["alternate-shot", "scramble", "shamble"],
    cta: "Run your next team event in Balata Golf.",
  },

  // ───────────── Scoring formats ─────────────
  {
    slug: "stroke-play", name: "Stroke Play", aliases: ["Medal play"], category: "scoring",
    oneLine: "Count every stroke, lowest total wins",
    seoTitle: "Stroke Play in Golf: Rules and Net Scoring | Balata",
    seoDescription: "How stroke play works in golf: count every stroke, hole out, gross vs net scoring, the 95% handicap allowance and how ties are broken.",
    summary: "Count every shot on every hole, add them up, and the lowest total wins. In a net game, take your handicap off the total.",
    rules: [
      { kind: "list", items: [
        "Count every shot, penalty shots too.",
        "Finish every hole. In a real event, there are no gimmes.",
        "Add up all 18 holes. That's your gross score.",
        "Lowest total wins.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Gimmes?** Not in a real event. With friends, agree first.",
        "**Tie for the low score?** Our call: best back nine wins. Still tied? Last 6, then last 3, then the last hole.",
        "**Max score on a hole?** Some groups stop at double par to keep things moving. That's a house rule.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Net score:** your gross score minus your handicap.",
        "**Handicaps:** most events use 95% of each player's handicap.",
      ] },
      { kind: "label", text: "Example: net stroke play at 95%" },
      { kind: "table", columns: ["Player", "Handicap", "At 95%", "Gross", "Net"], rows: [
        ["Jake", "6", "6", "79", "**73**"],
        ["Ryan", "12", "11", "84", "**73**"],
        ["Tom", "20", "19", "95", "76"],
      ] },
      { kind: "p", text: "Jake and Ryan tie at 73. See how to break the tie below." },
    ],
    strategy: [
      { kind: "list", items: [
        "One blow-up hole hurts most here. If you're in trouble, punch out and move on.",
        "A smart drop saves more shots than a hero swing.",
      ] },
    ],
    faq: [
      { q: "What is the difference between stroke play and match play?", a: "Stroke play counts every shot for the whole round. Match play counts holes won." },
      { q: "What is net stroke play?", a: "Your score minus your handicap. It lets players of different levels compete fairly." },
    ],
    related: ["match-play", "stableford", "best-ball"],
    cta: "Run your next event in Balata Golf.",
  },
  {
    slug: "match-play", name: "Match Play", category: "scoring",
    oneLine: "Win holes, not strokes",
    seoTitle: "Match Play in Golf: Rules and Scoring | Balata",
    seoDescription: "How match play works in golf: winning holes, reading the score (up, down, dormie, 3 and 2), handicap strokes and concessions.",
    summary: "Lower score wins the hole, and whoever wins the most holes wins the match. A disaster hole only costs you that one hole.",
    rules: [
      { kind: "list", items: [
        "Lower score wins the hole. Same score is a tie, called a halve.",
        "Keep score by how many holes you're ahead: \"2 up,\" \"1 down\" or \"all square.\"",
        "The match ends when someone is ahead by more holes than are left.",
        "**Dormie:** you're ahead by exactly the number of holes left.",
        "You can give your opponent a putt, a hole or the whole match. Once you say it, you can't take it back.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Said \"that's good\" and changed your mind?** Too late. It's good.",
        "**Opponent hit out of turn?** You can make them hit it again. No penalty.",
        "**Tied after 18?** Play extra holes, or call it a tie if you agreed to that first.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Handicaps:** the higher handicap gets the difference between the two handicaps, on the hardest holes.",
      ] },
      { kind: "label", text: "How the score reads" },
      { kind: "table", columns: ["Situation", "What you say"], rows: [
        ["Jake has won one more hole than Tom", "Jake is 1 up"],
        ["Even after 9 holes", "All square"],
        ["Jake is 2 up with 2 to play", "Jake is dormie"],
        ["Jake is 3 up with 2 to play", "Jake wins **3 and 2**"],
        ["Jake wins the 18th to go 1 up", "Jake wins **1 up**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Watch your opponent. If they're in trouble, play it safe.",
        "Give short putts early. Then make them putt one that matters.",
        "Know which holes you get shots on before you tee off.",
      ] },
    ],
    faq: [
      { q: "What does 3 and 2 mean in golf?", a: "One side was 3 holes ahead with only 2 holes left, so the match was over." },
      { q: "What does dormie mean in golf?", a: "You're ahead by the same number of holes that are left, so you can't lose in 18." },
    ],
    related: ["stroke-play", "nassau", "best-ball"],
    cta: "Run your next match in Balata Golf.",
  },
  {
    slug: "stableford", name: "Stableford", category: "scoring",
    oneLine: "Points per hole, so one bad hole will not ruin you",
    seoTitle: "Stableford Scoring: Points, Rules and Examples | Balata",
    seoDescription: "How Stableford scoring works: the points table, handicap strokes, when to pick up, modified Stableford and a four-hole example with net scores.",
    summary: "You get points on every hole instead of counting strokes: par is 2, birdie 3, bogey 1 and anything worse is 0. Most points wins, so one bad hole can't wreck your round.",
    rules: [
      { kind: "list", items: [
        "Your handicap shots go on the hardest holes on the scorecard.",
        "Play the hole, take off any shot you get, and score your points.",
        "Can't get a point anymore? Pick up and go to the next hole.",
        "Most points wins.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Do I have to finish the hole?** No. Pick up once you can't score.",
        "**Full handicap or 95%?** Either one. Same for everybody, decided on the first tee.",
        "**Tied on points?** Our call: best back nine wins. Still tied? Last 6, then last 3, then the last hole.",
        "**Picked up and need a score for your handicap?** Write down what you most likely would have made, but no worse than a double bogey after your handicap shot.",
      ] },
    ],
    scoring: [
      { kind: "table", columns: ["Your score (after handicap)", "Points"], rows: [
        ["Double bogey or worse", "0"],
        ["Bogey", "1"],
        ["Par", "2"],
        ["Birdie", "3"],
        ["Eagle", "4"],
        ["Albatross", "5"],
      ] },
      { kind: "p", text: "36 points over 18 holes means you played right to your handicap." },
      { kind: "list", items: [
        "**Handicaps:** use your full handicap or 95% of it. Just pick one for everybody.",
      ] },
      { kind: "label", text: "Example: four holes, 13 handicap" },
      { kind: "table", columns: ["Hole", "Par", "Get a shot?", "Score", "After shot", "Points"], rows: [
        ["1", "4", "Yes", "5", "4 (par)", "2"],
        ["2", "3", "No", "5", "5 (double)", "0"],
        ["3", "5", "Yes", "5", "4 (birdie)", "3"],
        ["4", "4", "Yes", "Picked up", "No score", "0"],
        ["**Total**", "", "", "", "", "**5**"],
      ] },
      { kind: "p", text: "On hole 4 he couldn't get a point after six shots, so he picked up and moved on. No waiting around." },
      { kind: "label", text: "Modified Stableford" },
      { kind: "p", text: "A spicier version that rewards birdies and punishes bogeys. Pros sometimes play it like this: double bogey or worse -3, bogey -1, par 0, birdie 2, eagle 5, albatross 8. Best for good players playing without handicaps." },
    ],
    strategy: [
      { kind: "list", items: [
        "Pick up early. A lost hole can't cost you more than zero.",
        "Be aggressive. Bogey is only one point less than par.",
        "The holes where you get a shot are your best birdie chances.",
      ] },
    ],
    faq: [
      { q: "How many points is a birdie in Stableford?", a: "3 points." },
      { q: "What is a good Stableford score?", a: "36 means you played to your handicap. Anything above that is a good day." },
    ],
    related: ["skins", "nassau", "scramble"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "round-robin", name: "Round Robin", category: "scoring",
    oneLine: "Everyone plays everyone, best record wins",
    seoTitle: "Round Robin Golf Format: How It Works | Balata",
    seoDescription: "How a round robin works for golf trips and leagues: everyone plays everyone, points per match, sample schedule and standings, and tiebreakers.",
    summary: "Every player or team plays everyone else once, and every match earns points. Most points at the end wins, and nobody gets knocked out early.",
    rules: [
      { kind: "list", items: [
        "List the players or teams.",
        "Set up a match between every pair. With 4 teams, that's 3 rounds.",
        "Play each match as match play, or net stroke play if you'd rather.",
        "Most points after every match wins.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Tied in the standings?** Our call: whoever won their match against each other. Still tied? Most holes won.",
        "**A team drops out halfway?** Our call: throw out all their matches so everyone's judged the same.",
        "**Just four of you in one group?** The swap-partners version is usually called Sixes.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Points:** 1 for a win, ½ for a tie, 0 for a loss.",
      ] },
      { kind: "label", text: "Example: four teams" },
      { kind: "table", columns: ["Round", "Matches"], rows: [
        ["1", "A vs B, C vs D"],
        ["2", "A vs C, B vs D"],
        ["3", "A vs D, B vs C"],
      ] },
      { kind: "table", columns: ["Team", "Wins", "Ties", "Losses", "Points"], rows: [
        ["A", "2", "1", "0", "**2½**"],
        ["C", "2", "0", "1", "2"],
        ["B", "1", "0", "2", "1"],
        ["D", "0", "1", "2", "½"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Great for trips and leagues. Everybody plays everybody, so it feels fair.",
        "Odd number of teams? One team sits out each round. Plan for it.",
      ] },
    ],
    faq: [
      { q: "How many rounds is a round robin?", a: "One less than the number of teams (with an even number). Four teams play three rounds." },
      { q: "Is round robin the same as Sixes?", a: "Lots of groups use the name for both. This page is the tournament version. Sixes is the four-player swap-partners game." },
    ],
    related: ["match-play", "sixes", "best-ball"],
    cta: "Run your next league in Balata Golf.",
  },

  // ───────────── Betting games ─────────────
  {
    slug: "skins", name: "Skins", category: "betting", players: "2+ players",
    oneLine: "Low score wins the hole, ties carry over",
    seoTitle: "Skins Golf Game: Rules, Carryovers and Scoring | Balata",
    seoDescription: "How to play skins in golf: how a skin is won, what happens on ties, carryovers, validation, a four-hole scoring example and how to pay out.",
    summary: "Every hole is worth a prize, called a skin, and the lowest score all by yourself wins it. If there's a tie, the skin rolls over to the next hole.",
    rules: [
      { kind: "list", items: [
        "Pick what a skin is worth, like $2.",
        "Pick gross or net. Net means your handicap shots count on the hardest holes.",
        "Lowest score on the hole, all by yourself, wins the skin.",
        "Two people tie for low? Nobody wins. The skin rolls over.",
        "Rollovers stack up: three ties in a row makes the next hole worth four skins.",
        "Everyone else pays the winner for each skin.",
        "Decide before you start what happens to skins still tied after 18.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Two people tie but I beat someone else?** Still a tie. Nobody wins.",
        "**Skins left after 18?** Our call: the players tied on 18 have a chip-off.",
        "**Picked up?** You can't win the skin or tie it.",
        "**Gimmes?** Not with a skin on the line.",
        "**\"Validating\" a skin?** Only if everyone agreed on the first tee. The winner has to match or beat that score on the next hole to keep it.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: $2 skins" },
      { kind: "table", columns: ["Hole", "Mike", "Sam", "Luis", "Kyle", "Result"], rows: [
        ["1", "4", "5", "4", "6", "Tie. Rolls over."],
        ["2", "3", "3", "4", "4", "Tie. Rolls over."],
        ["3", "5", "6", "6", "5", "Tie. Rolls over."],
        ["4", "5", "4", "5", "5", "**Sam wins 4 skins**"],
      ] },
      { kind: "p", text: "Mike had the best scores and won nothing. Sam made one par and gets $8 from each player." },
    ],
    strategy: [
      { kind: "list", items: [
        "A tie is worth nothing. If someone's in for par, go make the birdie.",
        "Save your big swings for big rollover holes.",
        "In net skins, the holes where you get a shot are your best chance.",
      ] },
    ],
    faq: [
      { q: "What happens if you tie in skins?", a: "Nobody wins. The skin rolls over to the next hole." },
      { q: "Are skins played net or gross?", a: "Either. Just agree before you tee off." },
    ],
    related: ["nassau", "wolf", "stableford"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "nassau", name: "Nassau", category: "betting", players: "2 players or 2 teams",
    oneLine: "Three bets: front, back and overall",
    seoTitle: "Nassau Golf Bet: Rules, Presses and Scoring | Balata",
    seoDescription: "How a Nassau golf bet works: front, back and overall bets, how presses work, a full scoring example and rulings on the arguments groups have.",
    summary: "Three bets in one round: the front nine, the back nine and all 18, won by winning holes. A $5 Nassau means $5 on each bet.",
    rules: [
      { kind: "list", items: [
        "Pick the bet: \"$5 Nassau\" or \"5-5-5.\"",
        "Win more holes on the front nine to win the front.",
        "The back nine starts fresh at all square.",
        "The 18-hole bet counts all the holes you won.",
        "A tied nine is a push. Nobody pays.",
      ] },
      { kind: "label", text: "Presses" },
      { kind: "list", items: [
        "A press is a new bet on the holes left in that nine. Same amount.",
        "Only the side that's losing can press.",
        "Lots of groups press automatically when someone's 2 down.",
        "The first bet keeps going. Every bet gets paid on its own.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Does a tied front carry to the back?** No. It's a push.",
        "**Press on the 9th tee?** Yes, if you call it before the leader hits.",
        "**Press a press?** Our call: one press per side per nine.",
        "**Said \"that's good\" and took it back?** Too late. It's good.",
      ] },
    ],
    scoring: [
      { kind: "list", items: [
        "**Handicaps:** the higher handicap gets the difference between the two, on the hardest holes.",
      ] },
      { kind: "label", text: "Example: $5 Nassau, auto-press at 2 down" },
      { kind: "table", columns: ["Bet", "Winner", "Jake", "Tom"], rows: [
        ["Front nine", "Tom, 1 up", "-$5", "+$5"],
        ["Jake's press (holes 5 to 9)", "Jake, 1 up", "+$5", "-$5"],
        ["Back nine", "Jake, 2 up", "+$5", "-$5"],
        ["Tom's press (holes 13 to 18)", "Tie", "$0", "$0"],
        ["Overall 18", "Jake, 1 up", "+$5", "-$5"],
        ["**Total**", "", "**+$10**", "**-$10**"],
      ] },
      { kind: "p", text: "Tom won the front and still lost $10. One press can swing the whole day." },
    ],
    strategy: [
      { kind: "list", items: [
        "Press when you're playing better, not just because you're behind.",
        "Know which holes you get shots on before you tee off.",
        "Agree on the press rules on the first tee.",
      ] },
    ],
    faq: [
      { q: "What does a $5 Nassau mean?", a: "$5 on the front, $5 on the back and $5 on all 18. Up to $15 before any presses." },
      { q: "What is a press in golf?", a: "A new bet the losing side starts, for the holes left in that nine." },
    ],
    related: ["match-play", "skins", "wolf"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "wolf", name: "Wolf", category: "betting", players: "4 or 5 players",
    oneLine: "Pick a partner each hole, or go it alone",
    seoTitle: "Wolf Golf Game: Rules, Scoring and Strategy | Balata",
    seoDescription: "How to play Wolf in golf: the rotation, picking a partner, Lone Wolf and Blind Wolf points, a four-hole scoring example and who is Wolf on 17 and 18.",
    summary: "Every hole, one player is the Wolf and picks a partner after watching the drives, or goes it alone. Win the hole and you get 1 point from each player you beat.",
    rules: [
      { kind: "list", items: [
        "Set a tee order: A, B, C, D. A is the Wolf on hole 1, B on hole 2, and so on.",
        "The Wolf tees off first. Everyone else follows in order.",
        "After each drive, the Wolf says yes or no to that player. Once the next player swings, that drive is off the table.",
        "Say no to everyone and the Wolf plays alone. That's a **Lone Wolf**.",
        "Call Lone Wolf before you even hit your own drive and it's a **Blind Wolf**.",
        "Each side's best score on the hole counts.",
        "Ties are a push.",
        "On the last holes, the player in last place is the Wolf.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**\"I wanted him!\"** Say it before the next player swings, or he's gone.",
        "**Lone Wolf after seeing every drive?** Yes. That's a normal Lone Wolf.",
        "**Do ties carry over?** Our call: no. It's a push.",
        "**Two people tied for last at the end?** Whoever was Wolf first in the order goes first.",
      ] },
    ],
    scoring: [
      { kind: "table", columns: ["What happened", "Points"], rows: [
        ["Wolf and partner win", "Each of them gets 1 point from each player on the other side"],
        ["The other side wins", "Each of them gets 1 point from the Wolf and from the partner"],
        ["Lone Wolf wins", "1 point from every other player (+3 in a foursome, +4 in a fivesome)"],
        ["Lone Wolf loses", "Every other player gets 1 point from the Wolf"],
        ["Blind Wolf (optional)", "Same as Lone Wolf, but doubled"],
      ] },
      { kind: "p", text: "The easy way to remember it: win the hole and you get 1 point from each player you beat. Going Lone Wolf is worth one point for each person you're playing against." },
      { kind: "label", text: "Example: four players" },
      { kind: "table", columns: ["Hole", "Wolf", "What happened", "Points"], rows: [
        ["1", "Andy", "Picks Chris. Their 4 beats a 5.", "Andy, Chris +2 each. Brett, Dev -2 each"],
        ["2", "Brett", "Picks Dev. 4 vs 4.", "Push"],
        ["3", "Chris", "Lone Wolf after hitting to 6 feet. Dev holes a 15-footer.", "Andy, Brett, Dev +1 each. Chris -3"],
        ["4", "Dev", "Blind Wolf. His par beats three bogeys.", "**Dev +6.** Everyone else -2"],
      ] },
      { kind: "p", text: "After four holes: Dev +5, Andy +1, Brett -3, Chris -3. One Blind Wolf flipped the game." },
    ],
    strategy: [
      { kind: "list", items: [
        "See a good drive? Take it. Waiting is how you end up with the guy in the trees.",
        "Go Lone Wolf after a great shot on a short hole.",
        "Blind Wolf is a comeback move, not an opening move.",
      ] },
    ],
    faq: [
      { q: "What is a Lone Wolf in golf?", a: "The Wolf plays alone against everyone else. Win and you get 1 point from every player. Lose and you pay 1 point to every player." },
      { q: "What is a Blind Wolf?", a: "A Lone Wolf you call before you even hit your drive. The points are doubled." },
    ],
    related: ["skins", "nassau", "best-ball"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "vegas", name: "Vegas", aliases: ["Las Vegas"], category: "betting", players: "4 players",
    oneLine: "Team scores become two-digit numbers",
    seoTitle: "Vegas Golf Game: Rules and Scoring | Balata",
    seoDescription: "How to play Vegas in golf: pairing team scores into one number, the birdie flip, double digits and a worked example with points.",
    summary: "Two teams of two put their scores together into one number, lower score first, so a 4 and a 5 make 45. The lower number wins the hole by the difference.",
    rules: [
      { kind: "list", items: [
        "Two teams of two.",
        "Put the lower score first: a 4 and a 5 make 45.",
        "Lower team number wins. Points = the difference between the two numbers.",
        "A 10 or more goes first: a 4 and a 10 make 104. Ouch.",
        "**Birdie flip:** make a birdie and the other team's number flips, bigger score first. If both teams birdie, nobody flips.",
        "Pick what a point is worth and settle up at the end.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Both teams birdie?** No flip.",
        "**Handicaps?** Use net scores, with shots taken off the best player.",
        "**Tie?** Our call: a push. Nothing carries over.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: par 4" },
      { kind: "table", columns: ["Team", "Scores", "Number"], rows: [
        ["Andy and Ben", "4, 5", "**45**"],
        ["Cole and Dan", "5, 6", "56"],
      ] },
      { kind: "p", text: "Andy and Ben win 11 points. If Andy had made a birdie (3 and 5 = 35), Cole and Dan flip to 65, and now it's a 30-point hole." },
    ],
    strategy: [
      { kind: "list", items: [
        "Your team's best score is the first number. That's where the points are.",
        "Keep the bet small. Points add up fast. A dime a point is plenty.",
        "Never let a partner get to 10. One big number can cost you 60 points.",
      ] },
    ],
    faq: [
      { q: "How do you score Vegas in golf?", a: "Each team puts its two scores together into one number, lower score first. Lower number wins the difference in points." },
      { q: "What is the birdie flip in Vegas?", a: "When you make a birdie, the other team's number flips so the bigger score goes first." },
    ],
    related: ["daytona", "wolf", "nassau"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "daytona", name: "Daytona", category: "betting", players: "4 players",
    oneLine: "Vegas, but high score first unless you make par",
    seoTitle: "Daytona Golf Game: Rules and Scoring | Balata",
    seoDescription: "How to play Daytona in golf: high score first unless you make par, how team numbers work, and how it differs from Vegas, with an example.",
    summary: "Like Vegas, each team puts its two scores together into one number, but the higher score goes first. Make par or better and your team flips to the lower score first.",
    rules: [
      { kind: "list", items: [
        "Two teams of two.",
        "**Normally:** bigger score first. A 5 and a 6 make 65.",
        "If either partner makes par or better, smaller score first. On a par 4, a 4 and a 6 make 46.",
        "A 10 or more always goes first.",
        "Lower team number wins. Points = the difference.",
        "Pick what a point is worth and settle up at the end.",
      ] },
      { kind: "label", text: "Playing with five? The Balata way" },
      { kind: "p", text: "Our group plays a five-player version, and it's in the app." },
      { kind: "list", items: [
        "On the tee, two players stand on the left, two on the right and one in the middle.",
        "Left pair vs right pair, best ball. The better team score wins the hole, 1 point from each player on the losing side.",
        "**The middle player can't lose.** If they have the lowest score of all five, all by themselves, they get 1 point from everyone, and the left vs right result doesn't count on that hole.",
        "Pick who stands where on every tee. Most groups move the middle spot around so everybody gets a turn.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Par with or without handicap?** Our call: with, if you're playing handicaps.",
        "**Both partners make par?** Smaller score first, same as one par.",
        "**Tie?** A push. Nothing carries over.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: two par 4s" },
      { kind: "table", columns: ["Hole", "Team A", "Team B", "Result"], rows: [
        ["1", "4, 6 = **46** (made par)", "5, 5 = **55**", "A wins 9"],
        ["2", "5, 7 = **75**", "4, 8 = **48** (made par)", "B wins 27"],
      ] },
      { kind: "p", text: "One par flips your number around. That's the whole game." },
    ],
    strategy: [
      { kind: "list", items: [
        "A par saves the hole. If your partner's in trouble, play safe for par.",
        "One partner plays safe while the other goes for it.",
        "Keep the bet small. The swings are even bigger than Vegas.",
      ] },
    ],
    faq: [
      { q: "What is the difference between Daytona and Vegas?", a: "In Vegas, the smaller score always goes first. In Daytona, the bigger score goes first unless your team makes par or better." },
      { q: "How are points scored in Daytona?", a: "Lower team number wins the hole. The points are the difference between the two numbers." },
    ],
    related: ["vegas", "wolf", "sixes"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "sixes", name: "Sixes", aliases: ["Sixes (Round Robin)"], category: "betting", players: "4 players",
    oneLine: "New partner every six holes",
    seoTitle: "Sixes Golf Game: Rules and Scoring | Balata",
    seoDescription: "How to play Sixes in golf: four players, partners rotate every six holes, three best-ball matches and how to settle up, with an example.",
    summary: "Four players, and you get a new partner every six holes. That's three little best ball matches, each one its own bet.",
    rules: [
      { kind: "list", items: [
        "Four players. Draw for the order: A, B, C, D.",
        "Each six holes is a two-on-two best ball match. The better score on each team counts.",
        "Win more holes in those six to win the match.",
        "Each match gets paid on its own. A tied match is a push.",
      ] },
      { kind: "table", columns: ["Holes", "Match"], rows: [
        ["1 to 6", "A + B vs C + D"],
        ["7 to 12", "A + C vs B + D"],
        ["13 to 18", "A + D vs B + C"],
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Tied six-hole match?** A push.",
        "**Presses?** Some groups let you press at 2 down inside the six holes. Agree first.",
        "**Tie on a hole?** Nobody wins it. Some groups use the second-best score to break it.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: $5 a match" },
      { kind: "table", columns: ["Match", "Winner", "A", "B", "C", "D"], rows: [
        ["Holes 1 to 6", "A + B", "+5", "+5", "-5", "-5"],
        ["Holes 7 to 12", "B + D", "-5", "+5", "-5", "+5"],
        ["Holes 13 to 18", "Tie", "0", "0", "0", "0"],
        ["**Total**", "", "**0**", "**+10**", "**-10**", "**0**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "You can't carry a bad partner for 18. Six holes and you switch.",
        "Your partner changes, but your score always counts. Every hole matters.",
        "Different handicaps? Play net, with shots taken off the best player.",
      ] },
    ],
    faq: [
      { q: "How do partners rotate in Sixes?", a: "A plays with B on holes 1 to 6, with C on 7 to 12 and with D on 13 to 18." },
      { q: "Is Sixes the same as Round Robin?", a: "Lots of groups use both names for this swap-partners game." },
    ],
    related: ["wolf", "best-ball", "round-robin"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "nines", name: "Nines (5-3-1)", aliases: ["Nines", "5-3-1"], category: "betting", players: "3 players",
    oneLine: "Nine points per hole, split by finish",
    seoTitle: "Nines Golf Game (5-3-1): Rules and Scoring | Balata",
    seoDescription: "How to play Nines, or 5-3-1, in golf: nine points per hole for three players, how ties split and how to settle up, with an example.",
    summary: "Three players split 9 points on every hole: 5 for the best score, 3 for second and 1 for third. Most points after 18 wins.",
    rules: [
      { kind: "list", items: [
        "Three players, each playing their own ball.",
        "Split 9 points on every hole by who scored best.",
        "Pick what a point is worth. At the end, everyone pays the winner the difference.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Four of you?** Nines is made for three. With four, play Skins or Wolf.",
        "**Birdie bonus?** Some groups give a birdie 7 points and the others 1 each. Agree first.",
        "**Pay it like a Nassau?** Sure. Settle the front, back and 18 separately.",
      ] },
    ],
    scoring: [
      { kind: "table", columns: ["How the hole finished", "Points"], rows: [
        ["Best, second, third", "5, 3, 1"],
        ["One best, two tied behind", "5, 2, 2"],
        ["Two tied for best, one behind", "4, 4, 1"],
        ["All three tied", "3, 3, 3"],
      ] },
      { kind: "label", text: "Example: three holes" },
      { kind: "table", columns: ["Hole", "Andy", "Ben", "Cole", "Points (A / B / C)"], rows: [
        ["1", "4", "5", "6", "5 / 3 / 1"],
        ["2", "5", "5", "4", "2 / 2 / 5"],
        ["3", "4", "4", "4", "3 / 3 / 3"],
        ["**Total**", "", "", "", "**10 / 8 / 9**"],
      ] },
      { kind: "p", text: "At $1 a point, Ben pays Andy $2 and Cole pays Andy $1." },
    ],
    strategy: [
      { kind: "list", items: [
        "Second place still gets 3. Don't throw away a hole chasing a birdie.",
        "Tying for best is only worth 4, not 5. Make the putt.",
        "Different handicaps? Play net, with shots taken off the best player.",
      ] },
    ],
    faq: [
      { q: "How do you score 5-3-1 in golf?", a: "Best score gets 5, second gets 3 and third gets 1. Ties split the points." },
      { q: "What happens if all three tie in Nines?", a: "Everybody gets 3 points." },
    ],
    related: ["skins", "wolf", "stableford"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "bingo-bango-bongo", name: "Bingo Bango Bongo", category: "betting", players: "2+ players",
    oneLine: "Three points a hole, score does not matter",
    seoTitle: "Bingo Bango Bongo: Golf Game Rules | Balata",
    seoDescription: "How to play Bingo Bango Bongo in golf: three points per hole for first on the green, closest to the pin and first in the hole, with rulings.",
    summary: "Three points on every hole: first on the green, closest once everyone's on, and first in the hole. Your actual score doesn't matter.",
    rules: [
      { kind: "list", items: [
        "Whoever is farthest from the hole hits first. That's what keeps it fair.",
        "**Bingo:** first ball on the green.",
        "**Bango:** once everyone's on the green, the ball closest to the hole.",
        "**Bongo:** first ball in the hole.",
        "One player can win all three.",
        "Pick what a point is worth and settle up at the end.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Someone hit out of turn?** The point goes to the next player who earns it.",
        "**Chip-in?** Our call: it wins Bongo and Bango. Bingo stays with whoever hit the green first.",
        "**Tied for closest?** No Bango on that hole.",
        "**Picked up?** You can't win any point still left on that hole.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: one par 4" },
      { kind: "table", columns: ["Point", "Winner", "How"], rows: [
        ["Bingo", "Sam", "Shortest drive, so he hits first and finds the green"],
        ["Bango", "Luis", "Chips to 3 feet, closest once all four are on"],
        ["Bongo", "Mike", "Farthest away on the green, drains a 25-footer first"],
      ] },
      { kind: "p", text: "Sam made a double bogey and still won a point." },
    ],
    strategy: [
      { kind: "list", items: [
        "Short hitters often win Bingo, because they hit first.",
        "A good chip can win Bango even after a bad hole.",
        "The longest putt goes first, so drop it and Bongo is yours.",
      ] },
    ],
    faq: [
      { q: "How many points are in Bingo Bango Bongo?", a: "Three per hole, so 54 over 18 holes." },
      { q: "Is Bingo Bango Bongo good for mixed handicaps?", a: "Yes. Points come from timing and touch, not your total score." },
    ],
    related: ["skins", "greenies", "snake"],
    cta: "Keep score in Balata Golf.",
  },

  // ───────────── Side games and contests ─────────────
  {
    slug: "snake", name: "Snake", category: "side",
    oneLine: "Last to three-putt pays",
    seoTitle: "Snake Golf Game: Rules for the Three-Putt Bet | Balata",
    seoDescription: "How to play Snake in golf: three-putt and you hold the snake, how the pot grows, who pays after 18 and rulings on fringe putts and four-putts.",
    summary: "Three-putt and you're holding the snake until somebody else three-putts. Whoever's stuck with it after 18 pays everyone.",
    rules: [
      { kind: "list", items: [
        "No gimmes. Everyone putts out.",
        "Three-putt (or worse) and the snake is yours.",
        "Every three-putt makes the pot bigger, like $1 more each time.",
        "The next person to three-putt takes the snake from you.",
        "After 18, whoever has the snake pays the pot to each other player.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**Putting from the fringe?** Our call: only putts from on the green count.",
        "**Four-putt?** Same as a three-putt. The snake is yours.",
        "**Two people three-putt on the same hole?** The last one to finish the hole gets it.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: $1 per three-putt" },
      { kind: "table", columns: ["Hole", "Three-putt", "Has the snake", "Pot"], rows: [
        ["3", "Mike", "Mike", "$1"],
        ["8", "Sam", "Sam", "$2"],
        ["15", "Mike", "Mike", "$3"],
        ["18", "Nobody", "**Mike**", "**$3**"],
      ] },
      { kind: "p", text: "Mike has the snake after 18 and pays each player $3." },
    ],
    strategy: [
      { kind: "list", items: [
        "Lag the long ones close. A two-putt bogey beats a three-putt.",
        "The pot gets bigger late. A three-putt on 17 hurts way more than one on 2.",
        "Mark it and finish your short putts. No gimmes means no gimmes.",
      ] },
    ],
    faq: [
      { q: "What is the snake in golf?", a: "A side bet where the last person to three-putt pays the pot after 18." },
      { q: "Do gimmes count in Snake?", a: "No. Everyone putts out." },
    ],
    related: ["greenies", "bingo-bango-bongo", "skins"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "greenies", name: "Greenies", aliases: ["Greenie"], category: "side",
    oneLine: "Closest on a par 3, and you have to make par",
    seoTitle: "Greenies in Golf: Rules for the Par-3 Side Bet | Balata",
    seoDescription: "What a greenie is in golf: hit the par-3 green, finish closest to the pin and make par to win, plus how it differs from closest to the pin.",
    summary: "On a par 3, hit the green off the tee and be the closest in your group. Make par or better and the greenie is yours.",
    rules: [
      { kind: "list", items: [
        "Par 3s only.",
        "Your tee shot has to stop on the green.",
        "Of everyone on the green, the closest to the hole wins.",
        "You still have to make par or better (two putts or less) to get paid.",
        "Pick what a greenie is worth, like $2 from each player.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**On the fringe but closest?** Not a greenie. It has to be on the green.",
        "**Chipped in for birdie from off the green?** Great shot, but no greenie.",
        "**Closest three-putts?** Our call: nobody wins it. Some groups roll it to the next par 3.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example: four par 3s" },
      { kind: "table", columns: ["Hole", "Closest on the green", "Result"], rows: [
        ["3", "Sam, 12 feet", "Two-putts. **Greenie.**"],
        ["7", "Luis, 6 feet", "Three-putts. No greenie."],
        ["12", "Nobody on", "No greenie"],
        ["16", "Mike, 20 feet", "Makes it. **Greenie.**"],
      ] },
    ],
    strategy: [
      { kind: "list", items: [
        "Aim for the middle of the green. You have to be on it to win.",
        "Closest doesn't pay if you three-putt. Get the first putt close.",
        "On short par 3s, go right at the pin.",
      ] },
    ],
    faq: [
      { q: "What is a greenie in golf?", a: "On a par 3, the player who hits the green, ends up closest to the pin and makes par or better." },
      { q: "What is the difference between a greenie and closest to the pin?", a: "A greenie means you also have to make par. Closest to the pin only cares about the tee shot." },
    ],
    related: ["closest-to-the-pin", "skins", "snake"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "closest-to-the-pin", name: "Closest to the Pin", aliases: ["CTP"], category: "side",
    oneLine: "Best tee shot on a par 3",
    seoTitle: "Closest to the Pin: Golf Contest Rules | Balata",
    seoDescription: "How closest to the pin works in golf: one tee shot on a par 3, the ball must be on the green, how to measure and how it differs from a greenie.",
    summary: "On a par 3, the tee shot that stops on the green closest to the hole wins. Only the tee shot counts, so you don't need to make par.",
    rules: [
      { kind: "list", items: [
        "Pick the par 3 (or par 3s) before you start.",
        "One tee shot each. Only balls on the green count.",
        "Measure from the ball to the hole.",
        "Mark the leader with a marker and their name.",
        "A later ball only takes the lead if it's on the green and closer.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**On the fringe?** Doesn't count.",
        "**Hole-in-one?** You win. Nothing's closer than in.",
        "**Two balls look the same?** Measure it, or pace it off together.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example" },
      { kind: "table", columns: ["Player", "Where it stopped", "Distance", "Counts?"], rows: [
        ["Mike", "Fringe", "4 feet", "No"],
        ["Luis", "Green", "9 feet", "**Yes, leader**"],
        ["Sam", "Green", "22 feet", "Yes"],
      ] },
      { kind: "p", text: "Mike was closest but off the green. Luis wins." },
    ],
    strategy: [
      { kind: "list", items: [
        "Take the club that gets you to the middle of the green, then aim at the flag.",
        "Short and on the green beats long and in the bunker.",
      ] },
    ],
    faq: [
      { q: "Do you have to make par to win closest to the pin?", a: "No. That's a greenie. Closest to the pin only cares about the tee shot." },
      { q: "Does the ball have to be on the green?", a: "Yes, almost always." },
    ],
    related: ["greenies", "longest-drive", "skins"],
    cta: "Keep score in Balata Golf.",
  },
  {
    slug: "longest-drive", name: "Longest Drive", category: "side",
    oneLine: "Longest drive in the fairway",
    seoTitle: "Longest Drive Contest: Golf Rules | Balata",
    seoDescription: "How a longest drive contest works in golf: picking the hole, fairway-only rule, marking the leader and rulings on the rough and cart paths.",
    summary: "On one chosen hole, the longest tee shot that stops in the fairway wins. A longer ball in the rough doesn't count.",
    rules: [
      { kind: "list", items: [
        "Pick the hole before you start. A par 4 or 5 with a wide fairway works best.",
        "Everyone tees off like normal.",
        "Only balls that stop in the fairway count.",
        "Mark the leader with a tee or a marker with their name on it.",
        "A later ball only takes the lead if it's in the fairway and past the marker.",
      ] },
      { kind: "label", text: "Quick calls" },
      { kind: "list", items: [
        "**First cut of rough?** Our call: doesn't count. Fairway only.",
        "**Stopped on a cart path in the middle of the fairway?** Doesn't count.",
        "**Measure to where?** Where the ball stopped.",
      ] },
    ],
    scoring: [
      { kind: "label", text: "Example" },
      { kind: "table", columns: ["Player", "Drive", "Where it stopped", "Counts?"], rows: [
        ["Kyle", "305 yards", "Right rough", "No"],
        ["Sam", "282 yards", "Fairway", "**Yes, leader**"],
        ["Luis", "270 yards", "Fairway", "Yes"],
      ] },
      { kind: "p", text: "Kyle hit it farthest. Sam wins." },
    ],
    strategy: [
      { kind: "list", items: [
        "A ball in the fairway beats a bomb in the rough. Swing at 90%.",
        "Aim for the side of the fairway that gives you the most roll.",
      ] },
    ],
    faq: [
      { q: "Does longest drive have to be in the fairway?", a: "Yes, almost always. A ball in the rough doesn't count." },
      { q: "Can there be more than one longest drive hole?", a: "Yes. Some events pick one on each nine." },
    ],
    related: ["closest-to-the-pin", "greenies", "scramble"],
    cta: "Keep score in Balata Golf.",
  },
];
