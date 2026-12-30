import type { SavedGolfTrip } from "./golfTripCreate";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import type { TripRoundScoring } from "./tripScoring";

/** The two team names the organizer saved (Trip Settings → Team Competition), blank ones falling back to Team A / Team B. */
export function savedSideNames(teamNames: unknown): [string, string] {
  const names = Array.isArray(teamNames) ? teamNames : [];
  const name = (index: 0 | 1) => typeof names[index] === "string" && names[index].trim() ? (names[index] as string).trim() : `Team ${index ? "B" : "A"}`;
  return [name(0), name(1)];
}

/** Presentation adapter for real saved trips. Never borrows sample players, matches, handicaps or pars. `teamNames` = the trip's saved setup.teamNames. */
export function savedTripPresentation(trip: SavedGolfTrip, scoring?: TripRoundScoring | null, today = new Date().toISOString().slice(0, 10), teamNames?: unknown): GolfMatchPreview {
  const round = trip.rounds.find(item => item.roundNumber === scoring?.roundNumber)
    ?? trip.rounds.find(item => item.playDate && item.playDate >= today) ?? trip.rounds.at(-1);
  const course = round?.courseName || "Course TBD";
  const accepted = trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId);
  const [nameA, nameB] = savedSideNames(teamNames);
  const side = (name: string) => ({ name, winPct: 50, fairwayPct: "—", greenPct: "—", putts: "—", score: "—" });
  return {
    round: round?.roundNumber ?? 1, roundCount: trip.rounds.length,
    roundDate: round?.playDate ?? trip.trip.start_date, course,
    // The round's confirmed pars (H5C), reference only: never filled in as anyone's score. None confirmed = [].
    format: "Stroke Play", handicap: false, scoring: "Gross", par: scoring?.pars?.pars ?? [], parIsReference: true,
    sides: [side(nameA), side(nameB)], matches: [],
    leaderboard: accepted.map(member => {
      const own = (index: number) => scoring?.entries.find(entry => entry.scoredProfileId === member.profileId && entry.enteredByProfileId === member.profileId && entry.hole === index + 1);
      const holes = Array.from({ length: 18 }, (_, index) => own(index)?.strokes ?? null);
      const putts = Array.from({ length: 18 }, (_, index) => own(index)?.putts ?? null);
      const completed = holes.filter(value => value !== null).length;
      const thru = completed === 18 ? "F" : completed ? `Thru ${completed}` : "";
      const startHole = scoring?.groups.find(group => group.players.some(player => player.profileId === member.profileId))?.startHole;
      // Each scored hole's fairway / green too, for the match box's FWY / GIR (owner 2026-12-16). Own entries only, like putts.
      const holeDetails = holes.flatMap((strokes, index) => {
        const entry = own(index);
        return strokes === null || !entry ? [] : [{ number: index + 1, par: scoring?.pars?.pars?.[index] ?? 0, strokes, putts: entry.putts, fairway: entry.fairway, green: entry.green }];
      });
      return { position: "—", golfer: { name: member.displayName, hcp: 0, thru, score: "—", teeTime: "", course, avatarUrl: member.avatarUrl ?? null, username: member.username ?? null },
        total: "—", today: "—", netTotal: "—", netToday: "—", thru, holes, putts, ...(startHole && startHole !== 1 ? { startHole } : {}), ...(holeDetails.length ? { holeDetails } : {}) };
    }),
  };
}
