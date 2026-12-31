/**
 * Props cards that hold several bets (owner 2026-12-29): Birdies & Doubles (Birdies | Doubles) and Stats (Greens | Putts | Fairways |
 * 3-Putts). One box on the Predict screen and one pick page, with a switch between the bets. The bets themselves (ids,
 * prices, slips) don't change.
 */
export type Family<G> = { id: string; title: string; options: { label: string; group: G }[] };
/** The Birdies & Doubles box: it shows only each player's birdies for the trip; its page has the switch (owner 2026-12-30). */
export const BIRDIES_BOX = "birdiesDoubles";
/** Each option's bets, first choice first (a player-line bet stands in when its most / fewest bet isn't there). */
const FAMILIES: { id: string; title: string; options: [string, string[]][] }[] = [
  { id: BIRDIES_BOX, title: "Birdies & Doubles", options: [["Birdies Or Better", ["birdies", "roundBirdies"]], ["Doubles", ["doubles", "roundDoubles"]]] },
  { id: "stats", title: "Stats", options: [["Greens", ["greensLeader"]], ["Putts", ["puttsLeader"]], ["Fairways", ["fairwaysLeader"]], ["3-Putts", ["tripStats"]]] },
];

/** The cards this trip has, each with only the options that have bets. `linesLabel`: the last Stats option's name when it holds more than 3-Putts. */
export function familiesOf<G extends { bet: string }>(groups: G[], linesLabel = "3-Putts"): Family<G>[] {
  return FAMILIES.map((f) => ({ id: f.id, title: f.title, options: f.options.flatMap(([label, bets]) => {
    const group = bets.map((b) => groups.find((g) => g.bet === b)).find((g) => g !== undefined);
    return group ? [{ label: bets[0] === "tripStats" ? linesLabel : label, group }] : [];
  }) })).filter((f) => f.options.length > 0);
}

/** The card a bet is on, if it shares one. */
export const familyWith = <G extends { bet: string }>(families: Family<G>[], bet: string | undefined): Family<G> | undefined =>
  families.find((f) => f.options.some((o) => o.group.bet === bet));

/** The boxes in order: a shared card takes the place of its first bet, on the option picked (else its first). */
export function boxesOf<G extends { bet: string }>(groups: G[], families: Family<G>[], picked: Record<string, string>): { group: G; family?: Family<G> }[] {
  const seen = new Set<string>();
  return groups.flatMap((group) => {
    const family = familyWith(families, group.bet);
    if (!family) return [{ group }];
    if (seen.has(family.id)) return [];
    seen.add(family.id);
    return [{ group: (family.options.find((o) => o.group.bet === picked[family.id]) ?? family.options[0]).group, family }];
  });
}
