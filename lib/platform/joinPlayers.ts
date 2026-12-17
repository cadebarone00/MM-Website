/**
 * Who's in a Trip / Tourney / League, for the Join page's "Who's in" row and list (project_specs.md "Join pages for
 * Trips, Tourneys and Leagues", owner 2026-12-16). Shared by the server (joinPlayersServer.ts) and the app.
 */
/** username null = no profile to open (a trip member who never claimed one). */
export type JoinPlayer = { id: string; name: string; photo: string | null; organizer: boolean; username: string | null };

/** Organizer(s) first, then everyone else A–Z. */
export function sortJoinPlayers(players: JoinPlayer[]): JoinPlayer[] {
  return [...players].sort((a, b) => Number(b.organizer) - Number(a.organizer) || a.name.localeCompare(b.name));
}

/** Reads the list from a reply; anything that isn't a proper player is dropped (an old server sends none = []). */
export function joinPlayersFromJson(value: unknown): JoinPlayer[] {
  if (!Array.isArray(value)) return [];
  const out: JoinPlayer[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || typeof r.name !== "string" || !r.name.trim()) continue;
    out.push({ id: r.id, name: r.name.trim(), photo: typeof r.photo === "string" && r.photo ? r.photo : null, organizer: r.organizer === true,
      username: typeof r.username === "string" && r.username ? r.username : null });
  }
  return out;
}

/**
 * GET /api/app/invites/<kind>/<inviteId>: a friend's invite on the Join page. status "open" = Join + Decline;
 * "member" = already in (Open); "closed" = answered, cancelled or the event moved on. One of trip / tournament / league.
 */
export type InviteJoinView = {
  kind: "trip" | "tourney" | "league"; inviteId: string; eventId: string; status: "open" | "member" | "closed";
  inviterName: string | null; needsHandicap: boolean; players: JoinPlayer[];
  trip?: import("./golfTripJoinLinks.ts").JoinPreview;
  tournament?: import("./codeTournaments.ts").CodeTournamentLookup;
  /** Trips only: the golf place snapshot (spec "Destination snapshots", 2026-12-17); missing/null = none. */
  destination?: import("./destinations.ts").DestinationSnapshot | null;
  league?: import("./leagues.ts").LeagueLookup;
};
