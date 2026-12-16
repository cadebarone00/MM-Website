/**
 * The About Balata page (/about), the site's "learn more" page (owner 2026-12-16). The story is the owner's own, edited into an article;
 * the feature lists name only what the app has today (lib/website/competeFlow.ts and the shipped app) and, separately, what is planned.
 * Plain data, no web code. Edit the words here.
 */

export const ABOUT = {
  label: "About Balata",
  title: "Why we built Balata",
  author: "Cade Barone",
  seoTitle: "About Balata | Golf is better together",
  seoDescription: "Balata started with eight friends, one golf trip and a spreadsheet scoreboard. Now it is an app for golf trips, tournaments, and leagues.",

  /** "Our Story": the owner's own words (2026-12-16), one paragraph per entry. */
  storyTitle: "Our Story",
  story: [
    "At Balata, we believe golf is better together.",
    "Balata started the way a lot of good golf stories do. We had a group of friends that decided we needed to go on a golf trip.",
    "Once the trip was on the calendar, we wanted more than a few casual rounds. We wanted something to play for. So we built our own match play and stroke play event at the same time. We mixed and matched formats to make it Ryder Cup style and where we could all play our own ball throughout the trip as well.",
    "There was one problem. With eight of us spread across different matches, nobody could see what was happening in the other group. So, our best idea was to build a spreadsheet. Not a simple one, instead a fully working, carefully designed Excel scoreboard, so every one of us could follow the other match or matches.",
    "The spreadsheet did its job, but the best part about the whole thing was that this competition naturally created some of the richest friendships any of us have.",
    "We know how hard it can be to put together a golf trip, a competition that makes sense, and keep everything in order. In fact, a tree fell on our Airbnb the first night, it was not always smooth sailing. But through it all we now know that other groups deserve those same fun experiences and that camaraderie that golf trips provide.",
    "That is why we created Balata. A golf trip, tournament, and league leaderboard and management app built to grow friendships and get that trip out of the group chat. It’s the best decision you will make.",
  ],

  /** What the app does, by category (owner's list, 2026-12-16). The page shows one category at a time with a swipe selector. */
  featuresTitle: "What you can do with Balata",
  categories: [
    { id: "trips", label: "Golf Trips", items: [
      "Over 20 competition formats",
      "Team and individual competitions running at the same time, on one leaderboard",
      "12 side games",
      "Captains, a live team draft and live match selection",
      "Live odds that move with each player's rounds and performance (just for fun)",
      "Plan your lodging, flights, and daily schedule in one place, shared with everyone",
      "Hotel and flight integration",
      "Live comments and reactions on every round and match",
      "Handicap rounds: play gross or net with handicap percentages",
      "Balata Live: a TV-style live leaderboard link so friends and family can follow from anywhere",
      "Live scoring on your lock screen",
      "Desktop dashboard to plan and organize your trip from your computer",
      "Weather forecasts for your trip",
      "Group messages and friend invites",
    ] },
    { id: "play", label: "Play Golf", items: [
      "Start a round with friends in seconds",
      "Live scoring with a full scorecard and stats",
      "Side games (including Balata Press)",
      "Follow friends' rounds live with comments and reactions",
      "Every round saved to your profile",
      "Import rounds you've already played",
      "Practice drills you can share live with friends",
      "Stats dashboard on your computer",
    ] },
    { id: "tourneys", label: "Tourneys", items: [
      "Create a tournament in minutes",
      "Live leaderboard as every group plays",
      "Balata Live page for tourneys",
      "Gross or net scoring with handicap percentages",
    ] },
    { id: "leagues", label: "Leagues", items: [
      "Run a league all season with one join code",
      "Season standings that update after every round",
      "Invite friends",
      "Players may sit out or leave and rejoin",
      "Every round and result in one place",
    ] },
  ],

  nextTitle: "What's coming next?",
  next: [
    "Course maps and GPS",
    "Live scores on your lock screen",
    "More games and formats",
    "Tournament brackets",
  ],

  closing: "Balata is coming in January 2027. Golf is better together.",
} as const;
