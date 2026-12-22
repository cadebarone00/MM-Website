import "server-only";
import { sampleLiveLeague } from "@/lib/dev/sampleLive";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { listFriends } from "@/lib/profile/friendRequestsServer";
import { loadWebsiteLeagues } from "./dashboardAccount";
import type { WebsiteLeagues } from "./dashboardAccount";
import type { Part } from "./playerGolf";
import { getLeague } from "@/lib/platform/leaguesServer";
import { tvFromWatch } from "@/lib/platform/liveTvFromWatch";
import { loadWebsiteTrip } from "./tripDashboard";
import type { TvBoardData } from "@/lib/platform/liveTv";
import type { ClubhouseEvent } from "./clubhouse";
export type ClubhouseFriend = { name: string; username: string | null; photoUrl: string | null; tripMate: boolean };
export type ClubhouseExtras = { friends: Part<ClubhouseFriend[]>; leagues: WebsiteLeagues["leagues"] };
export async function loadClubhouseExtras(sample: boolean): Promise<ClubhouseExtras> {
  if (sample && process.env.NODE_ENV === "development") {
    const leagues = await loadWebsiteLeagues(true);
    return { friends: { connected: true, value: ["Alex Morgan", "Jamie Park", "Taylor Reed", "Jordan Lee"].map((name, i) => ({ name, username: null, photoUrl: null, tripMate: i < 2 })) }, leagues: typeof leagues === "string" ? { connected: false } : leagues.leagues };
  }
  const current = await getCurrentProfile();
  if (current.status !== "ok") return { friends: { connected: false }, leagues: { connected: false } };
  const [friends, leagues] = await Promise.allSettled([listFriends(current.profile.profileId), loadWebsiteLeagues()]);
  return { friends: friends.status === "fulfilled" ? { connected: true, value: friends.value.slice(0, 8).map(({ name, username, photoUrl, tripMate }) => ({ name, username, photoUrl, tripMate })) } : { connected: false }, leagues: leagues.status === "fulfilled" && typeof leagues.value !== "string" ? leagues.value.leagues : { connected: false } };
}
/** Load only the featured event through its existing membership guard; never expose the source record. */
export async function loadClubhouseBoard(event: ClubhouseEvent | undefined, sample: boolean, today: string): Promise<Pick<TvBoardData, "individual" | "match" | "statusItems"> | null> {
  if (!event || event.kind === "Tournament") return null;
  try {
    let board: TvBoardData | null = null;
    if (event.kind === "Trip") {
      const trip = await loadWebsiteTrip(event.id, sample, today);
      if (typeof trip !== "string") board = tvFromWatch(trip.watch, today);
    } else if (sample && process.env.NODE_ENV === "development") {
      board = tvFromWatch(sampleLiveLeague(), today);
    } else {
      const current = await getCurrentProfile();
      if (current.status !== "ok") return null;
      const league = await getLeague(current.profile.profileId, event.id);
      if (league.ok && league.value) board = tvFromWatch({ kind: "league", league: league.value }, today);
    }
    return board ? { individual: board.individual?.slice(0, 5) ?? null, match: board.match ? { ...board.match, matches: board.match.matches.slice(0, 3) } : null, statusItems: board.statusItems } : null;
  } catch { return null; }
}
