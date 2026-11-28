import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { TripCardOdds } from "@/lib/platform/tripCard";
import type { TripPhase } from "./TripCard.tsx";

/** Pretend trips for Profile → Building blocks: every My Trips card state, so the look can be checked on the phone. */
const trip = (id: string, name: string, destination: string, count: number): GolfTripSummary =>
  ({ id, name, destination, startDate: "2027-04-22", endDate: "2027-04-25", status: "active", expectedTravelerCount: count, memberCount: count, role: "member" });

export const TRIP_CARD_SAMPLES: { label: string; trip: GolfTripSummary; phase: TripPhase; odds: TripCardOdds | undefined }[] = [
  { label: "Live, with odds", phase: "live", trip: trip("s1", "Myrtle Beach '27", "Myrtle Beach, SC", 8), odds: {
    teamNames: ["Maroon", "Gold"], myTeam: 0, team: [0.61, 0.04, 0.35], points: [5.5, 3.5], record: { won: 5, lost: 3, halved: 1 }, format: "Fourball",
    next: { round: 3, course: "Dunes Club", format: "Fourball", mine: ["Cade Barone", "Jake Hill"], theirs: ["Tom Park", "Ben Cole"], chances: [0.58, 0.12, 0.3] } } },
  { label: "Upcoming, teams + matches set", phase: "upcoming", trip: trip("s2", "Bandon Boys", "Bandon, OR", 12), odds: {
    teamNames: ["Cream", "Maroon"], myTeam: 1, team: [0.47, 0.03, 0.5], points: [0, 0], record: { won: 0, lost: 0, halved: 0 }, format: "Singles",
    next: { round: 1, course: "Pacific Dunes", format: "Singles", mine: ["Cade Barone"], theirs: ["Sam Reed"], chances: [0.44, 0.1, 0.46] } } },
  { label: "No odds yet (greyed 50%)", phase: "upcoming", trip: trip("s3", "Scottsdale Spring", "Scottsdale, AZ", 6), odds: undefined },
  { label: "Predict switched off (no lines)", phase: "upcoming", trip: trip("s4", "Pinehurst Weekend", "Pinehurst, NC", 4), odds: { off: true } },
  { label: "Past, my team won", phase: "past", trip: trip("s5", "Maroon Masters 2026", "Kiawah Island, SC", 8), odds: {
    teamNames: ["Maroon", "Gold"], myTeam: 0, team: [1, 0, 0], points: [9, 6], record: { won: 8, lost: 5, halved: 2 }, format: "Singles", next: null } },
];
