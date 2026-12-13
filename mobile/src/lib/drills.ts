import type { SFSymbol } from "expo-symbols";

/** The Drills page sections, in order (owner 2026-12-12). */
export const DRILL_SECTIONS = ["Long Game", "Irons", "Short Game", "Putting"] as const;
export type DrillSection = (typeof DRILL_SECTIONS)[number];

/** One drill: its row on the Drills page and the top box of its start page. */
export type Drill = {
  id: string;
  name: string;
  section: DrillSection;
  /** Short line under the name (Drills row + start page). */
  summary: string;
  /** How it works, shown with icons on the start page. */
  lines: { icon: SFSymbol; text: string }[];
  chips: string[];
};

export const DRILLS: Drill[] = [
  {
    id: "around-the-world",
    name: "Around the World",
    section: "Putting",
    summary: "Short putts from every side of the hole",
    lines: [
      { icon: "circle.dashed", text: "Balls in a circle around the hole" },
      { icon: "arrow.triangle.2.circlepath", text: "Make each one to go all the way around" },
    ],
    chips: ["Putting", "Solo"],
  },
];

export const drillById = (id: string | undefined) => DRILLS.find((d) => d.id === id) ?? null;
