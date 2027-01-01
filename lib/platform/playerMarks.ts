import { initialsFor } from "../profile/initials.ts";

/** Calm colours, nothing bright (owner 2026-12-31), that dark initials can be read on. No red: that is a penalty. */
export const PLAYER_COLORS = ["#d9c38a", "#8fb0c4", "#c98f6b", "#a99bc0", "#e8e2d0", "#c79aa6", "#7f93b8", "#86b0a6", "#b3b884", "#a5876a", "#a3a8ab", "#d6b39c"];

/** Initials for the balls; players who share them get more letters of their first name ("CaL", "ChL"). */
export function ballLabels(names: readonly string[]): string[] {
  const short = names.map((name) => initialsFor(name));
  return names.map((name, i) => {
    if (short.filter((s) => s === short[i]).length < 2) return short[i];
    const words = name.trim().split(/\s+/), longer = words.length > 1 ? words[0].slice(0, 2) + words[words.length - 1][0].toUpperCase() : name.trim().slice(0, 3);
    return longer || short[i];
  });
}
