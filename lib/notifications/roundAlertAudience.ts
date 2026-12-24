/**
 * Who gets a round alert (Part 2, docs/superpowers/plans/2026-12-24-round-alerts.md). Pure, so it's tested without a
 * database. "everyone" = followers + friends + trip / tourney / league mates; "followers" = followers only. One copy per
 * person; never the golfer; never anyone blocked either way. A Private golfer: only friends may watch, so followers and
 * mates who aren't friends are dropped.
 */
export function roundAlertAudience(
  groups: { followers: string[]; friends: string[]; mates: string[] },
  opts: { golfer: string; blocked: Set<string>; golferPrivate: boolean; friendSet: Set<string> },
  audience: "everyone" | "followers",
): string[] {
  // A Private golfer: only friends, checked again now (they may have gone Private or unfriended someone mid-round).
  const allowed = (ids: string[]) => opts.golferPrivate ? ids.filter((id) => opts.friendSet.has(id)) : ids;
  const followers = allowed(groups.followers);
  const all = audience === "followers" ? followers : [...followers, ...groups.friends, ...allowed(groups.mates)];
  return [...new Set(all)].filter((id) => id !== opts.golfer && !opts.blocked.has(id));
}

/** Which finish alert followers get: a 59, a new best 18 (5+ saved rounds), or the normal one. */
export function finishKind(total: number, baseline: { best: number | null; eighteens: number } | null): "followedRound59" | "followedRoundPr" | "followedRoundFinished" {
  if (total <= 59) return "followedRound59";
  if (baseline && baseline.eighteens >= 5 && baseline.best !== null && total < baseline.best) return "followedRoundPr";
  return "followedRoundFinished";
}
