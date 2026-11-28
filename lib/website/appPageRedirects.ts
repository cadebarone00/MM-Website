/**
 * Our domains show the real website, not the app in a browser (project_specs.md "Our domains show the real website",
 * owner 2026-11-28). The player pages live in the iPhone / Android app; in a browser these old app pages go to the
 * website home (`/`). Links people are sent (trip / tourney / league join + invite), sign-in, Balata Live, tournament
 * pages and organizer tools are NOT here, so they keep working.
 *
 * Used by next.config.ts for production builds only: `next dev` keeps the old pages so the /dev simulator's phone frames
 * still show them.
 */
export type Redirect = { source: string; destination: string; permanent: boolean };

/** Whole areas: the page itself and everything under it. */
const WHOLE = ["play", "profile", "rounds", "settings", "new-user", "fantasy", "pickems", "wagers", "my-team", "join-team", "players", "teams", "leaderboard", "history", "vault"];

/** Areas where some pages stay (join / invite links, organizer tools): the list page and every other page go. */
const PARTLY: Record<string, string[]> = {
  "golf-trips": ["join", "invite"],
  tournaments: ["join", "invite", "code", "request-access", "studio", "create", "mine"],
  leagues: ["join"],
};

export function appPageRedirects(): Redirect[] {
  // Temporary (307), not permanent: browsers remember permanent redirects for a long time, so changing this list later
  // would not reach people who already visited.
  const to = (source: string): Redirect => ({ source, destination: "/", permanent: false });
  return [
    ...WHOLE.flatMap((area) => [to(`/${area}`), to(`/${area}/:path*`)]),
    ...Object.entries(PARTLY).flatMap(([area, keep]) => [
      to(`/${area}`),
      // Any page under the area whose first part isn't one we keep (e.g. /golf-trips/<trip id>, /golf-trips/new).
      to(`/${area}/:first((?!(?:${keep.join("|")})(?:/|$))[^/]+)/:rest*`),
    ]),
  ];
}
