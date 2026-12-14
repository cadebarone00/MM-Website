/**
 * The home page's Competitions & Games section (owner 2026-12-13): built-in tools, the flow chart
 * (who's playing → how it's scored or won → formats) and the side games. Plain data, no web code.
 * Names here match the app (lib/platform/formats.ts, roundGames.ts, teamWin.ts).
 */

export type FlowStep = { label: string; items: string[] };

export type FlowPath = {
  id: "individual" | "pairs" | "teams";
  label: string;
  /** One line shown when this path is chosen. */
  blurb: string;
  steps: FlowStep[];
};

export const COMPETE_BUILT_IN = [
  "Team Draft with captains",
  "Match Selection",
  "Gross or net",
  "Handicap %",
  "League standings",
] as const;

const TEAM_FORMATS = ["Best Ball", "Alternate Shot", "Scramble", "Shamble", "Chapman"];

export const COMPETE_FLOW: FlowPath[] = [
  {
    id: "individual",
    label: "Individual",
    blurb: "Your own ball, your own score. Play a leaderboard or go 1 v 1.",
    steps: [
      { label: "Scored by", items: ["Stroke Play", "Match Play", "Stableford"] },
      { label: "Format", items: ["Singles"] },
    ],
  },
  {
    id: "pairs",
    label: "Pairs",
    blurb: "Two golfers on a side. Pick how the pair plays each hole.",
    steps: [
      { label: "Scored by", items: ["Stroke Play", "Match Play"] },
      { label: "Format", items: TEAM_FORMATS },
    ],
  },
  {
    id: "teams",
    label: "Two Teams",
    blurb: "Split the crew into two teams. Every match adds up to one team winner.",
    steps: [
      { label: "Team wins by", items: ["Points", "Total Strokes", "Counting Strokes"] },
      { label: "Matches", items: ["Singles", ...TEAM_FORMATS] },
    ],
  },
];

export const COMPETE_SIDE_GAMES = [
  "Skins",
  "Nassau",
  "Vegas",
  "Wolf",
  "Sixes (Round Robin)",
  "Greenies",
  "Daytona",
  "Bingo Bango Bongo",
  "Nines (5-3-1)",
  "Snake",
  "Longest drive",
  "Closest to the pin",
] as const;

/** The path shown after `current` when the chart cycles on its own. */
export function nextFlowPath(current: FlowPath["id"]): FlowPath["id"] {
  const i = COMPETE_FLOW.findIndex((p) => p.id === current);
  return COMPETE_FLOW[(i + 1) % COMPETE_FLOW.length].id;
}
