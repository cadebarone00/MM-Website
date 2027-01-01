import { type Club } from "./flight.ts";

/** About how far a good amateur hits each club, in yards. */
const TYPICAL: Record<Club, number> = {
  Driver: 245, "Mini Driver": 235, "2 Wood": 230, "3 Wood": 223, "4 Wood": 215, "5 Wood": 208, "7 Wood": 198, "9 Wood": 188, "11 Wood": 178,
  "2 Hybrid": 210, "3 Hybrid": 200, "4 Hybrid": 190, "5 Hybrid": 180, "6 Hybrid": 170, "7 Hybrid": 160, Hybrid: 196,
  "Driving Iron": 206, "1 Iron": 212, "2 Iron": 203, "3 Iron": 194, "4 Iron": 185, "5 Iron": 175, "6 Iron": 165, "7 Iron": 154, "8 Iron": 143, "9 Iron": 132,
  PW: 118, GW: 100, SW: 75, LW: 50,
  "46°": 118, "48°": 111, "50°": 104, "52°": 97, "54°": 87, "56°": 78, "58°": 67, "60°": 56, "62°": 47, "64°": 40,
};

/**
 * The club a shot of this many yards was probably hit with. GPS scoring fills it in after each full shot and the player
 * taps to change it (owner 2026-12-30). `bag` = the player's own clubs (What's in the bag): only those are guessed.
 */
export function clubFor(yards: number, bag: readonly Club[] | null = null): Club {
  if (bag?.length) return bag.reduce((best, club) => (Math.abs(TYPICAL[club] - yards) < Math.abs(TYPICAL[best] - yards) ? club : best));
  const table: [number, Club][] = [[232, "Driver"], [215, "3 Wood"], [202, "5 Wood"], [190, "Hybrid"], [180, "4 Iron"], [170, "5 Iron"], [160, "6 Iron"], [149, "7 Iron"], [138, "8 Iron"], [126, "9 Iron"], [110, "PW"], [90, "GW"], [60, "SW"]];
  return table.find(([least]) => yards >= least)?.[1] ?? "LW";
}
