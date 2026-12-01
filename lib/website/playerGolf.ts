import "server-only";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { loadProfileReadModel } from "@/lib/profile/profileReadModelServer";
import { splitTrips, type ProfileTournamentEdition, type ProfileTrip } from "@/lib/profile/profileReadModel";
import { getUserGolfTripsForProfile } from "@/lib/platform/golfTripsServer";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { sampleInsightsRounds } from "@/lib/dev/sampleInsightsRounds";

/**
 * Website → Stats, History and the dashboard (project_specs.md "Connected dashboard"): the signed-in golfer's own
 * rounds, trips and tournaments, read on the server for the owner only. `sample` (local dev server only) = a made-up
 * golfer, for checking the look. Each part says whether it could be read ("connected") so the page never guesses.
 */
export type Part<T> = { connected: true; value: T } | { connected: false };
export interface WebsiteGolf {
  displayName: string;
  /** Profile photo (null = initials). */
  avatarUrl: string | null;
  rounds: Part<ProfileHistoryRound[]>;
  trips: Part<{ current: ProfileTrip[]; past: ProfileTrip[] }>;
  tournaments: Part<ProfileTournamentEdition[]>;
}

const part = <T,>(section: { status: string; value?: T }): Part<T> => section.status === "ok" ? { connected: true, value: section.value as T } : { connected: false };

/** "signed-out" = the page sends them to sign in; "unfinished" = signed in, account setup not finished (done in the app). */
export async function loadWebsiteGolf(sample = false): Promise<WebsiteGolf | "signed-out" | "unfinished"> {
  if (sample && process.env.NODE_ENV === "development") return SAMPLE;
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return "signed-out";
  if (current.status !== "ok") return "unfinished";
  const me = current.profile.profileId;
  const [model, trips] = await Promise.all([loadProfileReadModel(me, me), appTrips(current)]);
  if (!model) return { displayName: current.profile.displayName, avatarUrl: null, rounds: { connected: false }, trips, tournaments: { connected: false } };
  return { displayName: current.profile.displayName, avatarUrl: model.identity.avatarSrc, rounds: part(model.rounds), trips, tournaments: part(model.tournaments) };
}

/** Golf trips = the app's own My Trips list (list_my_golf_trips), so the website shows exactly the trips the app shows. */
async function appTrips(current: Parameters<typeof getUserGolfTripsForProfile>[0]): Promise<WebsiteGolf["trips"]> {
  const load = await getUserGolfTripsForProfile(current).catch((error) => { console.error("Website trips failed:", error); return { status: "error" as const }; });
  if (load.status !== "ok") return { connected: false };
  const trips: ProfileTrip[] = load.trips.map((t) => ({ name: t.name, destination: t.destination || null, startDate: t.startDate || null, endDate: t.endDate || null,
    role: t.role === "organizer" ? "organizer" : "member", playerCount: t.memberCount, href: `/golf-trips/${t.id}` }));
  // Local dev server only: one made-up trip (the simulator's sample trip) so a real login can see the trip pages filled in.
  // Never in production; nothing is saved. It opens /dashboard/trips/demo (see loadWebsiteTrip).
  if (process.env.NODE_ENV === "development") trips.push(DEMO_TRIP);
  return { connected: true, value: splitTrips(trips, new Date().toISOString().slice(0, 10)) };
}

/** The local-only demo trip card. Its dates sit in the future so it shows under Upcoming. */
export const DEMO_TRIP_ID = "demo";
const DEMO_TRIP: ProfileTrip = { name: "Demo trip (local only)", destination: "Palm Springs, CA", startDate: "2027-04-22", endDate: "2027-04-25", role: "organizer", playerCount: 8, href: `/golf-trips/${DEMO_TRIP_ID}` };

const SAMPLE: WebsiteGolf = {
  displayName: "Sample Golfer",
  avatarUrl: null,
  rounds: { connected: true, value: sampleInsightsRounds() },
  trips: { connected: true, value: {
    current: [{ name: "Palm Springs 2027", destination: "Palm Springs, CA", startDate: "2027-04-22", endDate: "2027-04-25", role: "member", playerCount: 12, href: "#" }],
    past: [{ name: "Scottsdale Guys Trip", destination: "Scottsdale, AZ", startDate: "2026-03-12", endDate: "2026-03-15", role: "organizer", playerCount: 8, href: "#" }],
  } },
  tournaments: { connected: true, value: [{ name: "The Maroon Tournament", year: 2026, label: "2026 · Palm Springs", destination: "Palm Springs, CA", startDate: "2026-01-07", endDate: "2026-01-10", team: { name: "Team Maroon", color: "#500001" }, isCaptain: false, href: "#" }] },
};
