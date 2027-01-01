import { bigBoardScore, upcomingSlides, type BigBoardScore } from "./bigBoard";
import { golfBox, type GolfBox } from "./golfBox.ts";
import { flightCounts, flightTime, type FlightSummary } from "./golfTripFlights";
import { savedTripAsDraft, type SavedGolfTrip } from "./golfTripCreate";
import { plannedRounds, type GolfTripDraft } from "./golfTripDraft";
import { ITINERARY_KIND_LABEL, itineraryDay, itineraryTime, withGolfRounds, type ItineraryItem, type ItineraryKind } from "./golfTripItinerary";
import { normalizeCompetitor } from "./golfTripPreviewFixture";
import { byStrokes, teamWinOf } from "./teamWin";
import { homeCompetitionSummary, teamGroups, yourTeam, type HomeCompetitionSummary } from "./homeCompetition";
import { homeTeamRoster, homeTeamSlots, sortHomeTeamLeaders, type HomeRosterPlayer, type HomeRosterTeam, type HomeTeamSlots } from "./homeRoster";
import { homeRosterFull } from "./tapIn";
import type { MomRound } from "./momNotifications";
import type { RoundCompSettings } from "./roundCompetition";
import type { GameId } from "./roundGames";
import { savedTripPresentation } from "./savedTripPresentation";
import { withPlannedPairings } from "./plannedPairings";
import { teamCardStats } from "./teamCardStats";
import { selectionTeamsFrom } from "./matchSelectionSetup";
import { memberPlaceIds } from "./predictFromSaved";
import { skinsRoundsFrom, skinsWithoutWithdrawn } from "./tripSkins";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import type { CompetitionStructure } from "./golfTripNavigation";
import { golfDayNumber, type SetupBasis, type TripSetupSnapshot } from "./savedTripSetup";
import { tripSchedule } from "./tripScheduleView";
import type { SavedTravelSnapshot } from "./savedTripTravel";
import { tapInPath } from "./tapIn";
import { roundScoringFrom } from "./teamPoints";
import { roundCompParts, roundFormatLine, tripTeeSheet } from "./tripTeeSheet";
import { mySnapshot, type MySnapshot } from "./mySnapshot";
import type { TripCorrections } from "./tripCorrections";
import type { TripRoundScoring } from "./tripScoring";
import { goingOnly, itineraryFor, type TripTravel } from "./tripTravel";
import type { MomentumEvent } from "./tripPush";
import { getPlayerDisplayName } from "../data/players";
import { placesToRate, RATE_WITHIN_DAYS } from "./venuePlaces";
import { itineraryWeekday } from "./golfTripItinerary";
import { homeDrafts, savedTeamDraft, type HomeDrafts } from "./tripHomeDrafts";
import type { BoardNetInputs } from "./boardTripMatches";
import { resultsInputFromTrip } from "./tripResults/fromTrip";
import { tripResults } from "./tripResults/index";
import { liveProjected, tripResultsPreview } from "./tripResults/preview";
import { roundInputs } from "./roundInputs/roundInputs";

/**
 * Trip Home (project_specs.md Golf Trips part 2c): everything the Home tab shows for a saved trip, worked out from the
 * trip page data, the same way for the website (components/platform/GolfTripHome.tsx) and the app (mobile/). Plain data
 * only: each screen draws it in its own look.
 */

/** "Jan 7 – Jan 10, 2026": the year once, on the second date (on both if the trip crosses a year); one date if only one is set. */
export function dateRangeLabel(start: string | undefined, end: string | undefined): string {
  const format = (day: string, withYear: boolean) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
  const from = validDay(start) ? start! : null, to = validDay(end) ? end! : null;
  if (from && to) return `${format(from, from.slice(0, 4) !== to.slice(0, 4))} – ${format(to, true)}`;
  return from || to ? format((from ?? to)!, true) : "";
}

/** A saved trip date (YYYY-MM-DD) that can be shown. */
export const validDay = (value: string | undefined) => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** One slide in the Big Board's bottom half. `opens`: what a tap opens. */
export type HomeSlide = { key: string; title: string; ariaLabel: string; kind: string; icon: ItineraryKind | "flights" | "itinerary";
  status?: string; live: boolean; when: string; detail?: string; opens: "itinerary" | "flights" };

/** The Flights slide (trips without an itinerary): the next flight, or what to do. */
export function flightsSlide(summary: FlightSummary | undefined): HomeSlide {
  const next = summary?.next;
  const counts = summary ? flightCounts(summary) : "";
  const when = next ? flightTime(next.departureLocal) : counts ? "No upcoming flights" : "Add your flights";
  return { key: "flights", title: next ? `${next.flightNumber}  ${next.departureAirport} → ${next.arrivalAirport}` : "Flights", icon: "flights",
    ariaLabel: `Flights: ${next ? `next ${next.flightNumber}` : counts || "add your flights"}`,
    kind: "Flights", status: next ? "NEXT" : undefined, live: false, when, detail: counts || undefined, opens: "flights" };
}

/** The Big Board's bottom half: every upcoming plan (LIVE / NOW / NEXT / UPCOMING); "Nothing else coming up"; or Flights. */
/** Home's Coming up box = everything except golf (owner 2026-12-16): tee times and the live round live in My Performance and
 *  the golf box above it, so they never show here. */
export function homeSlides(itinerary: ItineraryItem[] | undefined, now: string, flights: FlightSummary | undefined): HomeSlide[] {
  if (!itinerary) return [flightsSlide(flights)];
  const boxes = upcomingSlides(itinerary.filter((item) => item.kind !== "teeTime"), now);
  if (!boxes.length) return [{ key: "nothing", title: "Itinerary", icon: "itinerary", ariaLabel: "Nothing else coming up. Open the itinerary",
    kind: "Itinerary", live: false, when: "Nothing else coming up", detail: "See the full itinerary", opens: "itinerary" }];
  return boxes.map(({ status, item }) => {
    const live = status === "LIVE";
    const when = live ? "In play now" : `${itineraryDay(item.startsAt)} ${itineraryTime(item.startsAt)}`;
    const kind = live ? "Golf" : ITINERARY_KIND_LABEL[item.kind];
    return { key: item.id, title: item.title, icon: item.kind, kind, status, live, when, detail: item.detail, opens: "itinerary",
      ariaLabel: `${status}: ${kind}: ${item.title}, ${when}${item.detail ? `, ${item.detail}` : ""}. Open the itinerary` };
  });
}

/** The trip page data the Home tab needs (lib/platform/tripPageData.ts, status "live"). */
export type TripHomeData = {
  savedTrip: SavedGolfTrip; viewer: { profileId: string; isOrganizer: boolean; /** The one true organizer (not a co-organizer): the only one who can delete the trip. */ isOwner?: boolean };
  setupSnapshot: TripSetupSnapshot; planSnapshot: SavedTravelSnapshot; flightSummary: FlightSummary;
  /** A hand-off asked of me (Penalty Area, owner 2026-12-24): an Accept / Decline box on Trip Home. */
  handoff?: { fromName: string; leave: boolean } | null;
  /** corrections: requests + submission history for the round (null until golf_trip_scoring_corrections.sql is installed). */
  scoring: { profileId: string; scoring: TripRoundScoring; corrections?: TripCorrections | null } | null;
  /** Predict's Team Winner odds [team 1, tie, team 2] (owner 2026-12-08): the board's bar shows them. */
  predictTeam?: [number, number, number] | null;
  /** Trip results engine: every round already played (not today's live one) and each round's net inputs. Absent = the Golf tab shows today's round only. */
  played?: TripRoundScoring[]; netInputs?: Record<number, BoardNetInputs>;
};

export type TripHomeView = {
  tripName: string; destination: string | null; dateRange: string;
  isOrganizer: boolean; competitive: boolean;
  /** Organizer or co-organizer (owner 2026-12-17): runs Match Selection and the Golf Schedule from Home. */ runsTrip: boolean;
  /** Settings → Competition's Individual / Team choices (null = no competition). */
  competitionTypes: { individual: string | null; team: string | null } | null;
  /** Big Board top half: the scores (competition trips, once a round is on or done), else Momentum. */
  score: BigBoardScore | null; highlights: MomentumEvent[];
  slides: HomeSlide[];
  /** The Mom section (countdown / notes / next round). */
  mom: { travel?: TripTravel; arrivalDay?: string; plans: { startsAt: string }[]; rounds: MomRound[]; afterRound: number };
  /** The Maroon Live link's path, or null when the trip has no watch code. */
  livePath: string | null;
  roster: { players: HomeRosterPlayer[]; teams: HomeRosterTeam[] | null; /** Home → Teams with Open placeholders (Team Competition on). */ slots: HomeTeamSlots[] | null; unassigned: HomeRosterPlayer[]; allotted: number | null; showInvite: boolean };
  competition: HomeCompetitionSummary | null; competitionNote: string;
  /** Drafts (trips with a team or individual competition): Team Draft / Match Selection cards; null = no Drafts section. */
  drafts: HomeDrafts | null;
  /** "How was yesterday?": my recent going plans at Venue places, to rate (the server drops ones already rated or skipped). */
  rateVisits: { placeId: string; name: string; when: string; visitedOn: string }[];
  draft: GolfTripDraft; rounds: MomRound[];
  /** The Golf tab (part 2d): the trip's scores and matches, which competition it has, who I am, and whether today's round is live. */
  match: GolfMatchPreview; structure: CompetitionStructure; viewerName: string | null; roundLive: boolean;
  /** Golf → Games: me, my group (today's scoring group, else everyone who accepted) and the organizer's games per round. */
  games: { tripId: string; meId: string; group: { profileId: string; name: string; photoUrl?: string | null }[]; organizerGames: Record<string, GameId[]> | undefined };
  /** Organizer → Predict (saved on the trip): shown or not, and the bets switched off. */
  predict: { on: boolean; off: string[] };
  /** Home's top, "My Day" (owner 2026-12-14): what I'm doing today (my match, or my round); null = not playing today. */
  mine: MySnapshot | null;
  /** The golf box at the top of Home (owner 2026-12-16): my round today, else my next, with every competition I'm in. */
  golf: GolfBox;
};

/** Golf → Games' group: the players in my scoring group today; before groups exist, everyone who accepted (website and app). */
export function tripGamesGroup(members: SavedGolfTrip["members"], groups: { players: { profileId: string | null }[] }[] | undefined, meId: string) {
  const accepted = members.filter((m) => m.profileId && m.invitationStatus === "accepted");
  const mine = groups?.find((g) => g.players.some((p) => p.profileId === meId))?.players.map((p) => p.profileId);
  return accepted.filter((m) => !mine || mine.includes(m.profileId)).map((m) => ({ profileId: m.profileId as string, name: m.displayName, photoUrl: m.avatarUrl ?? null }));
}

/** Organizer → Predict from the trip's saved settings: on unless switched off. */
export { roundStatsOn } from "./roundStatsSetting.ts";

export function predictSettingsFrom(setup: Record<string, unknown>): { on: boolean; off: string[] } {
  const value = setup.predictSettings as { on?: unknown; off?: unknown } | undefined;
  return { on: value?.on !== false, off: Array.isArray(value?.off) ? value!.off.filter((id): id is string => typeof id === "string") : [] };
}

/**
 * The Golf tab's scores and matches, which competitions the trip has, and my leaderboard name. Part of Home, and used
 * on its own by the server for the Live Activity (lib/notifications/myLiveRoundServer.ts, spec "Live Activity in Swift" S3).
 */
export function tripGolfView(savedTrip: SavedGolfTrip, setup: Record<string, unknown>, live: TripRoundScoring | null, viewerId: string,
  results?: { played: TripRoundScoring[]; netInputs?: Record<number, BoardNetInputs>; snapshot: TripSetupSnapshot }) {
  const accepted = savedTrip.members.filter((m) => m.profileId && m.invitationStatus === "accepted");
  // By golf day (owner 2026-12-13): Settings keys each round "<golf day index>-<slot>", saved day numbers count trip days.
  const tripRoundNumbers = savedTrip.rounds.map((r) => ({ number: r.roundNumber, dayNumber: golfDayNumber(r.dayNumber, setup) }));
  const base = savedTripPresentation(savedTrip, live, undefined, setup.teamNames);
  // Trip results engine (when the page sent every played round): real matches, team score and the whole-trip leaderboard.
  const people = new Map(savedTrip.members.flatMap((m) => (m.profileId ?? m.withdrawnProfileId) ? [[(m.profileId ?? m.withdrawnProfileId) as string, { name: m.displayName, avatarUrl: m.avatarUrl ?? null, username: m.username ?? null }] as const] : []));
  const withResults = results ? tripResultsPreview(base, tripResults(resultsInputFromTrip(savedTrip, results.snapshot,
    [...results.played.filter((r) => r.roundNumber !== live?.roundNumber), ...(live ? [live] : [])], results.netInputs ?? {}, live?.roundNumber ?? null)), people) : base;
  // Matches set in Match Selection show with names before the round starts (owner 2026-12-16).
  const basis = results?.snapshot.basis ?? { startDate: savedTrip.trip.start_date, endDate: savedTrip.trip.end_date, rounds: savedTrip.rounds };
  const planned = withPlannedPairings(withResults, setup, basis, savedTrip.members);
  // Team Points card FWY / GIR (owner 2026-12-17): each team's real numbers from every round scored so far.
  const teams = selectionTeamsFrom(setup, memberPlaceIds(savedTrip.members).map((id) => id ?? ""));
  const scored = [...(results?.played ?? []).filter((r) => r.roundNumber !== live?.roundNumber), ...(live ? [live] : [])];
  const cardStats = teams ? teamCardStats(scored, teams.rosters) : null;
  const withPlanned = cardStats ? { ...planned, sides: planned.sides.map((side, i) => ({ ...side, ...cardStats[i] })) as typeof planned.sides } : planned;
  const match = { ...withPlanned, roundScoring: roundScoringFrom(tripRoundNumbers, setup.compFormats as Record<string, RoundCompSettings> | undefined,
    setup.compRounds as Record<string, boolean> | undefined, Number(setup.playerTotal) || accepted.length, setup.teeTimes as Record<string, string[]> | undefined, setup.groupSizes as Record<string, number[]> | undefined),
    // Net skins on a real trip (owner 2026-12-17): the handicaps the trip used for that round, by name.
    skins: skinsWithoutWithdrawn(skinsRoundsFrom(tripRoundNumbers, setup, accepted.map((m) => m.displayName)), savedTrip.withdrawals, accepted.map((m) => m.displayName)).map((s) => {
      const byId = results?.netInputs?.[s.round]?.handicapById;
      return byId ? { ...s, handicaps: Object.fromEntries(accepted.flatMap((m) => m.profileId && byId[m.profileId] != null ? [[m.displayName, byId[m.profileId]] as const] : [])) } : s;
    }) };
  // Golf context (owner 2026-12-31): a round's skins belong to that round. Each earlier skins round keeps its own cards
  // here, read the same way the live board reads today's, so its skins still show in Games and count in the totals.
  const earlierSkins = match.skins.length && results ? results.played.filter((r) => r.roundNumber !== live?.roundNumber && match.skins.some((s) => s.round === r.roundNumber)) : [];
  if (earlierSkins.length) (match as GolfMatchPreview).skinsBoards = earlierSkins.map((r) => ({ round: r.roundNumber, par: r.pars?.pars ?? [], leaderboard: savedTripPresentation(savedTrip, r, undefined, setup.teamNames).leaderboard }));
  const types = setup.localCompetitionType as { individual: string | null; team: string | null } | undefined;
  const competitive = savedTrip.trip.includes_tournament === "yes";
  const scoringMethod = match.formatDef?.scoringMethod;
  const structure = !competitive ? { individual: false, team: false }
    : types ? { individual: Boolean(types.individual), team: Boolean(types.team) }
    : scoringMethod === "match_play" ? { individual: false, team: true } : scoringMethod ? { individual: true, team: false } : { individual: true, team: true };
  const viewerName = accepted.find((m) => m.profileId === viewerId)?.displayName ?? null;
  return { accepted, match, types, competitive, structure, viewerName };
}

/**
 * Each round's competition line by round number ("Alternate Shot", "Singles · Stroke Play", "Not in the competition"),
 * looked up by Trip Settings' own schedule keys ("<golf day index>-<slot>", tripSchedule), the same way the Golf tab and
 * Golf Schedule do. The trip's saved day numbers count trip days (a golf-free arrival day is day 1), so they can't be
 * turned into keys directly.
 */
export function competitionRoundFormats(values: Record<string, unknown>, basis: SetupBasis): Map<number, string | null> {
  return new Map(tripSchedule(values, basis).slots.map((slot) => [slot.number, roundFormatLine(values, slot.key)]));
}

/** Everything on Home, from the trip page data. `now` = "YYYY-MM-DDTHH:mm" (device local, read once when Home opens). */
export function tripHomeView(data: TripHomeData, now: string, momentum: MomentumEvent[], coCaptains: { team: number; profileId: string }[] = [], coOrganizers: string[] = []): TripHomeView {
  const { savedTrip, viewer } = data;
  const draft = savedTripAsDraft(savedTrip);
  const setup = data.setupSnapshot.values as Record<string, unknown>;
  const live = data.scoring?.scoring ?? null;
  const golfView = tripGolfView(savedTrip, setup, live, viewer.profileId, data.played ? { played: data.played, netInputs: data.netInputs, snapshot: data.setupSnapshot } : undefined);
  const { accepted, types, competitive, structure, viewerName } = golfView;
  // The board's team bar = Predict's Team Winner odds (owner 2026-12-08), when there are some.
  const odds = data.predictTeam;
  const match = odds ? { ...golfView.match, sides: golfView.match.sides.map((side, i) => ({ ...side, winPct: Math.round((i === 0 ? odds[0] : odds[2]) * 100) })) as typeof golfView.match.sides } : golfView.match;
  const competitionTypes = structure.individual || structure.team
    ? { individual: types?.individual ?? (structure.individual ? "Stroke Play" : null), team: types?.team ?? (structure.team ? "2 Teams" : null) } : null;

  // Travel and the itinerary: golf rounds always show (my tee times, "Tee time TBD" otherwise); Home only gets what I'm going on.
  const travel = data.planSnapshot.available ? data.planSnapshot.travel : undefined;
  const tripRounds = plannedRounds(draft).map((round) => ({ number: round.number, date: round.date, course: draft[`round${round.number}Course`] || "Course TBD" }));
  const itinerary = travel || tripRounds.length ? withGolfRounds(travel ? itineraryFor(travel) : [], tripRounds) : undefined;
  const going = itinerary && goingOnly(itinerary);

  // A round is live while its scoring is up (today's round, this golfer seated in a group).
  const roundLive = !!live && !!data.scoring && live.groups.some((g) => g.players.some((p) => p.profileId === data.scoring!.profileId));
  const afterRound = roundLive || match.leaderboard.some((row) => row.holes.every((strokes) => strokes !== null)) ? match.round : match.round - 1;
  // Match Selection (owner 2026-12-31): only real play locks a round's matches, never its date. Being seated in a group
  // of today's round is not play (groups are made the first time anyone opens the round): a group has to have pressed
  // Start, or a card has to be full. So a round added on the day, or one replacing a cancelled round, can still be picked.
  const roundStarted = !!live && live.roundNumber === match.round && live.groups.some((group) => group.startedAt != null || group.players.some((p) => !!p.submittedAt));
  const cardFull = match.leaderboard.some((row) => row.holes.length > 0 && row.holes.every((strokes) => strokes !== null));
  const selectionPlayedThrough = roundStarted || cardFull ? match.round : match.round - 1;
  const rounds: MomRound[] = plannedRounds(draft).map((round) => ({ number: round.number, date: round.date, course: draft[`round${round.number}Course`] || "Course TBD",
    format: draft[`round${round.number}Format`] || (round.number === match.round ? match.formatDef?.label : undefined) }));

  const board = competitive ? bigBoardScore(match, roundLive || afterRound > 0, !!(competitionTypes?.individual && competitionTypes?.team), viewerName, !!competitionTypes?.team && byStrokes(teamWinOf(setup))) : null;
  // "Projected 12–10" shows only while a match is live (the board keeps its space for the line either way).
  const score = board && "projected" in board && !liveProjected(match) ? (({ projected: _projected, ...rest }) => rest as BigBoardScore)(board) : board;

  // Players: everyone who's joined (the Golf leaderboard's players); teams once they're set.
  const players: HomeRosterPlayer[] = match.leaderboard.map((row) => {
    const matching = accepted.filter(member => member.displayName === row.golfer.name);
    const member = matching.length === 1 ? matching[0] : undefined;
    return { name: row.golfer.name, avatarUrl: row.golfer.avatarUrl, username: row.golfer.username, organizer: member?.role === "organizer", coOrganizer: !!member && coOrganizers.includes(member.id) };
  });
  const draftPlayers = match.leaderboard.map((row) => {
    const name = getPlayerDisplayName(row.golfer.name);
    const team = match.matches.flatMap((pairing) => (["left", "right"] as const).flatMap((side, index) => pairing[side]
      ? normalizeCompetitor(pairing[side]!).golfers.map((golfer) => ({ name: getPlayerDisplayName(golfer.name), team: index === 0 ? "A" as const : "B" as const })) : [])).find((item) => item.name === name)?.team;
    return { name, handicap: row.golfer.hcp, team };
  });
  const rosterNames = draftPlayers.map((player) => player.name);
  const allotted = Number.parseInt(draft.playerCount ?? "", 10) > 0 ? Number.parseInt(draft.playerCount ?? "", 10) : null;
  const teamNames = (setup.teamNames as string[] | undefined) ?? match.sides.map((side) => side.name);
  const savedGroups = teamGroups(setup.submittedTeams as number[][] | undefined, setup.teamPicks as Record<number, number> | undefined);
  const rosterGroups = draftPlayers.some((player) => player.team) ? (["A", "B"] as const).map((side) => draftPlayers.flatMap((player, index) => player.team === side ? [index] : [])) : null;
  const teams = homeTeamRoster({ teamCompetition: !!competitionTypes?.team, players, assignmentNames: rosterNames, groups: savedGroups ?? rosterGroups, teamNames });
  const rawSlots = homeTeamSlots({ teamType: competitionTypes?.team, total: Number(setup.playerTotal) || allotted || players.length, players, groups: savedGroups ?? rosterGroups, teamNames });
  const assigned = new Set(rawSlots?.flatMap(team => team.players) ?? []);
  const unassigned = rawSlots ? players.filter(player => !assigned.has(player)) : [];
  const captains = (setup.draftCaptains as Record<string, string> | undefined) ?? {};
  const slots = competitionTypes?.team === "2 Teams" ? rawSlots?.map((team, index) => ({ ...team, players: sortHomeTeamLeaders(team.players.map(player => {
    const matching = accepted.filter(member => member.displayName === player.name);
    const profileId = matching.length === 1 ? matching[0].profileId : null;
    return { ...player, captain: !!profileId && profileId === captains[index], coCaptain: !!profileId && coCaptains.some(role => role.team === index && role.profileId === profileId) };
  })) })) ?? null : rawSlots;

  // Competition: everything the trip's competition is, from its real settings. Each round's format is the one the
  // organizer saved in Golf Schedule / Settings (compFormats, same line the schedule shows), found by the Settings
  // schedule's own slot key (owner 2026-12-13: Comp Info showed Singles for rounds saved as Alternate Shot / Fourball).
  const compValues = competitionTypes ? { ...setup, localCompetitionType: competitionTypes } : setup;
  const roundFormats = competitionRoundFormats(compValues, data.setupSnapshot.basis);
  const base = competitionTypes ? homeCompetitionSummary({ types: competitionTypes, scoring: match.roundScoring,
    rounds: plannedRounds(draft).map((round) => {
      const planned = rounds.find((r) => r.number === round.number);
      return { number: round.number, dayNumber: round.dayNumber, format: roundFormats.get(round.number) ?? planned?.format, course: planned?.course };
    }) }) : null;
  // Team wins by strokes (owner 2026-12-10): no points total or points to win.
  const competition = base && { ...base, ...(byStrokes(teamWinOf(setup)) ? { totalPoints: null, toWin: null } : {}), yourTeam: yourTeam({ teamFormat: base.teamFormat, me: viewerName, players: rosterNames,
    groups: savedGroups ?? (base.teamFormat === "2 Teams" ? rosterGroups : null), teamNames }) };

  const myDay = { today: now.slice(0, 10), viewerName, match, structure, started: !!live?.groups.find((g) => g.players.some((p) => p.profileId === viewer.profileId))?.startedAt, rounds: mySnapshotRounds(rounds, setup, data.setupSnapshot.basis),
    myTees: myTeeTimes(setup, data.setupSnapshot.basis, accepted.map((m) => m.displayName), competitive, viewerName) };
  return {
    tripName: draft.tripName || "Your Golf Trip", destination: draft.destination || null, dateRange: dateRangeLabel(draft.startDate, draft.endDate),
    isOrganizer: viewer.isOrganizer, runsTrip: viewer.isOrganizer || coOrganizers.includes(savedTrip.members.find((m) => m.profileId === viewer.profileId)?.id ?? ""), competitive, competitionTypes,
    score, highlights: momentum,
    slides: homeSlides(going, now, data.flightSummary),
    mom: { travel, arrivalDay: draft.startDate, plans: going ?? [], rounds, afterRound },
    livePath: tapInPath(savedTrip.trip.watch_code),
    roster: { players, teams, slots, unassigned, allotted,
      // With team spots on show, the invite link stays until every one is taken (owner 2026-12-20).
      showInvite: slots ? slots.some((team) => team.open > 0) : !homeRosterFull(players.length, allotted, !!teams) },
    drafts: competitionTypes ? homeDrafts({ setup, competitionTypes, team: competitive ? savedTeamDraft(setup, types?.team ?? null) : undefined, players: draftPlayers, rounds: competitive ? rounds : [],
      playedThrough: selectionPlayedThrough, teamNames, now }) : null,
    rateVisits: travel ? placesToRate(travel.items
      .filter((item) => item.details.placeId && travel.participants.some((p) => p.itemId === item.id && p.memberId === travel.meId && p.status === "going"))
      .map((item) => ({ placeId: item.details.placeId!, name: item.details.name || "Plan", startsAt: item.startsAt,
        when: `${itineraryWeekday(item.startsAt)} · ${itineraryTime(item.startsAt)}`, visitedOn: item.startsAt.slice(0, 10) })), now.slice(0, 10), [], RATE_WITHIN_DAYS) : [],
    competition, competitionNote: competitive ? "Team drafts, matches and skins will show here." : "No competition",
    draft, rounds, match, structure, viewerName, roundLive,
    games: { tripId: savedTrip.trip.id, meId: viewer.profileId, group: tripGamesGroup(savedTrip.members, live?.groups, viewer.profileId),
      organizerGames: setup.gameRounds as Record<string, GameId[]> | undefined },
    predict: predictSettingsFrom(setup),
    mine: mySnapshot(myDay),
    golf: golfBox({ ...myDay, values: setup, basis: data.setupSnapshot.basis, myTeam: competition?.yourTeam ?? null,
      // Owner 2026-12-24: an accepted player is in every round until its matches are picked (the box is never blank).
      isPlayer: accepted.some((m) => m.profileId === viewer.profileId), liveRound: live && live.groups.length ? live.roundNumber : null, roundTees: roundTeeTimes(setup, data.setupSnapshot.basis, accepted.map((m) => m.displayName), competitive),
      seatedRound: live && live.groups.some((g) => g.players.some((p) => p.profileId === viewer.profileId)) ? live.roundNumber : null,
      // Round Moments: Post Round hold, Between Rounds note, "Round 2 is live" while my card is out.
      moments: { nowMs: Date.parse(`${now}:00`), turnedOn: savedTrip.rounds.filter((r) => !!r.turnedOnAt).map((r) => r.roundNumber),
        myRound: (() => { const me = live?.groups.flatMap((g) => g.players).find((p) => p.profileId === viewer.profileId); return live && me ? { number: live.roundNumber, submittedAt: me.submittedAt } : null; })(),
        // Two rounds in one day (owner 2026-12-24): my cards already in on the other rounds (the morning round, once the page is on the afternoon one).
        submitted: (data.played ?? []).filter((r) => r.roundNumber !== live?.roundNumber).flatMap((r) => { const at = r.groups.flatMap((g) => g.players).find((p) => p.profileId === viewer.profileId)?.submittedAt; return at ? [{ number: r.roundNumber, submittedAt: at }] : []; }) } }),
  };
}

/** The trip's rounds with each one's saved team format ("Alternate Shot"; the individual type when there's no team format), for the "My Day" label. */
function mySnapshotRounds(rounds: MomRound[], setup: Record<string, unknown>, basis: SetupBasis): MomRound[] {
  const formats = new Map(tripSchedule(setup, basis).slots.map((slot) => { const parts = roundCompParts(setup, slot.key); return [slot.number, parts && !parts.out ? parts.team ?? parts.indi : null] as const; }));
  return rounds.map((round) => ({ ...round, format: formats.get(round.number) ?? round.format }));
}

/** Each round's first tee time ("HH:mm", null = none set) and whether any tee group has a player's name in it yet. */
function roundTeeTimes(setup: Record<string, unknown>, basis: SetupBasis, names: string[], competitive: boolean): { round: number; first: string | null; named: boolean }[] {
  try {
    return tripTeeSheet(setup, basis, names, competitive).map((slot) => ({ round: slot.number,
      first: slot.groups.find((g) => g.time)?.time ?? null, named: slot.groups.some((g) => g.players.length > 0) }));
  } catch { return []; }
}

/** The rounds I'm on the tee sheet for, with my tee time ("HH:mm", null = none set yet). */
function myTeeTimes(setup: Record<string, unknown>, basis: SetupBasis, names: string[], competitive: boolean, me: string | null): { round: number; time: string | null }[] {
  if (!me) return [];
  try {
    return tripTeeSheet(setup, basis, names, competitive).flatMap((slot) => {
      const group = slot.groups.find((g) => g.players.includes(me));
      return group ? [{ round: slot.number, time: group.time }] : [];
    });
  } catch { return []; }
}
