import type { Person, RecTrip } from "./types.ts";
import { nameKey } from "./fixCard.ts";

/**
 * One person, one record book: someone with an account on one trip and only their name on another is the same person when
 * the full name matches exactly one account. Never guessed: anything else stays separate.
 */
export function samePeople(trips: RecTrip[]): RecTrip[] {
  const accounts = new Map<string, Set<Person>>();
  for (const t of trips) for (const p of t.people) if (!p.startsWith("name:")) { const k = nameKey(t.names[p]); accounts.set(k, (accounts.get(k) ?? new Set()).add(p)); }
  const as = (p: Person): Person => { const found = p.startsWith("name:") ? accounts.get(p) : undefined; return found?.size === 1 ? [...found][0] : p; };
  const keys = <T,>(of: Record<Person, T>) => Object.fromEntries(Object.entries(of).map(([p, v]) => [as(p), v]));
  return trips.map((t) => ({ ...t, people: t.people.map(as), names: keys(t.names), sideOf: keys(t.sideOf), places: t.places && keys(t.places),
    cards: t.cards.map((c) => ({ ...c, who: as(c.who), id: `${c.trip}:${c.round}:${as(c.who)}` })),
    matches: t.matches.map((m) => ({ ...m, sides: [m.sides[0].map(as), m.sides[1].map(as)] as RecMatch["sides"] })) }));
}
type RecMatch = RecTrip["matches"][number];
