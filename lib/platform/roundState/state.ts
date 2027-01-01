/**
 * Round state: THE one answer to "is it started / finished / final?" for a Golf Trip
 * (docs/superpowers/specs/2026-12-30-round-state-truth-design.md, owner 2026-12-30).
 *
 * Do not add another "round finished", "day finished" or "competition over" rule anywhere else: ask this module.
 * Every answer is worked out from the facts passed in. No timers, nothing stored.
 *
 * Two levels (owner): the math completes things by itself (a round is finished when its cards are submitted), but the
 * trip's COMPETITION is only final when the organizer ends it. The trip itself is never ended; it just becomes past.
 * "A match is finished" is not here: that is the results engine's (a match can be clinched before any card is in).
 */

/** One seat in a round's playing groups. A player has one seat per round. */
export interface SeatFacts { id: string; startedAt: string | null; submittedAt: string | null }
export interface RoundFacts {
  number: number; date: string | null; deleted?: boolean; endedEarly?: boolean;
  /** The organizer pressed Finish Round (Trip Settings `roundsFinal`), and hasn't reopened it. */
  official?: boolean;
  /** false = the round is played but is not part of the competition (Trip Settings); absent = it counts. */
  inCompetition?: boolean;
  /** Its scoring wasn't loaded, so nothing is known about its seats: asking about it throws (never a silent "not finished"). */
  unknown?: true;
  seats: SeatFacts[];
}
export interface TripFacts {
  rounds: RoundFacts[];
  /** Player id → the round number they withdrew (or were marked No Show) in. Out of the competition from that round on. */
  withdrawn: Record<string, number>;
  /** When the organizer ended the competition; null = not ended (or reopened). */
  competitionEndedAt: string | null;
  /** The trip's last day, "YYYY-MM-DD". */
  endDate: string | null;
}

/** A round that exists and isn't deleted. */
const live = (trip: TripFacts, round: number): RoundFacts | null => trip.rounds.find((r) => r.number === round && !r.deleted) ?? null;
const counted = (trip: TripFacts): RoundFacts[] => trip.rounds.filter((r) => !r.deleted).sort((a, b) => a.number - b.number);
/** The round's seats; a round that wasn't loaded has no answer. */
const seatsOf = (r: RoundFacts): SeatFacts[] => {
  if (r.unknown) throw new Error(`Round ${r.number}'s scoring was not loaded, so its state is not known.`);
  return r.seats;
};
/** Out of the competition in this round: they withdrew (or were a No Show) in it or in an earlier one. */
export const withdrawnBy = (withdrawn: Record<string, number>, round: number, id: string): boolean => { const from = withdrawn[id]; return from !== undefined && from <= round; };
const out = (trip: TripFacts, round: number, id: string) => withdrawnBy(trip.withdrawn, round, id);

/** The players in a round: a seat in one of its groups, and not withdrawn. No seat = sitting out. */
export function playersIn(trip: TripFacts, round: number): SeatFacts[] {
  const r = live(trip, round);
  return r ? seatsOf(r).filter((s) => !out(trip, round, s.id)) : [];
}

/** Pressed Start, or their card is in. */
export const playerStarted = (seat: SeatFacts): boolean => seat.startedAt !== null || seat.submittedAt !== null;
/** Their card is submitted. */
export const playerDone = (seat: SeatFacts): boolean => seat.submittedAt !== null;

/** Whose card the round is still waiting for. Nobody once the organizer has ended it early. */
export function waitingOn(trip: TripFacts, round: number): string[] {
  const players = playersIn(trip, round);
  return live(trip, round)?.endedEarly ? [] : players.filter((s) => !playerDone(s)).map((s) => s.id);
}

/**
 * Some player in it has started. On a database without Start round every seated player counts as started (today's
 * rule), so there a round "has started" as soon as it has groups.
 */
export function roundStarted(trip: TripFacts, round: number): boolean {
  return playersIn(trip, round).some(playerStarted);
}

/**
 * Every player in the round has submitted, or the organizer ended it early. A seated player who never starts IS waited
 * on until the organizer marks them No Show (a withdrawal). Sit-outs and withdrawn players are never waited on.
 */
export function roundFinished(trip: TripFacts, round: number): boolean {
  const r = live(trip, round);
  if (!r) return false;
  const players = playersIn(trip, round);
  return !!r.endedEarly || (players.length > 0 && players.every(playerDone));
}

/**
 * Golf context (owner 2026-12-31): a round, a day and the trip become OFFICIAL when the organizer finishes them, not by
 * themselves. Finished (above) = the cards are in: it moves players on to the next round and never waits on anyone.
 * Official = the organizer pressed Finish Round after that: it locks the round's results and is what Predict pays on.
 * A round whose cards were all in before the rule existed stays official as it was, so old trips keep their results.
 */
export const ORGANIZER_FINISH_FROM = Date.parse("2026-12-31T00:00:00Z");
export function roundOfficial(trip: TripFacts, round: number): boolean {
  const r = live(trip, round);
  if (!r || !roundFinished(trip, round)) return false;
  if (r.official) return true;
  const players = playersIn(trip, round);
  return players.length > 0 && players.every((s) => s.submittedAt !== null && Date.parse(s.submittedAt) < ORGANIZER_FINISH_FROM);
}

/**
 * What finishing this round also finishes (owner 2026-12-31): the day when every other round dated that day is
 * official, the trip when every other round is. Worked out from the schedule as it is now, so a round added or taken
 * away changes the answer by itself.
 */
export function finishStep(trip: TripFacts, round: number): "round" | "day" | "trip" {
  const r = live(trip, round), others = counted(trip).filter((o) => o.number !== round);
  if (others.every((o) => roundOfficial(trip, o.number))) return "trip";
  return r?.date && others.filter((o) => o.date === r.date).every((o) => roundOfficial(trip, o.number)) ? "day" : "round";
}

/** That date's rounds, in round order. */
export function roundsOn(trip: TripFacts, date: string): RoundFacts[] {
  return counted(trip).filter((r) => r.date === date);
}

/** The day has a round, and every round dated that day is finished. */
export function dayFinished(trip: TripFacts, date: string): boolean {
  const rounds = roundsOn(trip, date);
  return rounds.length > 0 && rounds.every((r) => roundFinished(trip, r.number));
}

/** Every round of the trip is finished, in the competition or not. Math only: adding a round makes it false again. */
export function roundsComplete(trip: TripFacts): boolean {
  const rounds = counted(trip);
  return rounds.length > 0 && rounds.every((r) => roundFinished(trip, r.number));
}

/**
 * Every round that counts in the competition is finished (and there is one). What End Competition waits for: a practice
 * round outside the competition never holds it up. Math only: adding a competition round makes it false again.
 */
export function competitionComplete(trip: TripFacts): boolean {
  const rounds = counted(trip).filter((r) => r.inCompetition !== false);
  return rounds.length > 0 && rounds.every((r) => roundFinished(trip, r.number));
}

/**
 * Every round that counts in the competition is OFFICIAL, ended by the organizer (and there is one): what End Trip Comp
 * waits for (owner 2026-12-31). A practice round outside the competition never holds it up.
 */
export function competitionOfficial(trip: TripFacts): boolean {
  const rounds = counted(trip).filter((r) => r.inCompetition !== false);
  return rounds.length > 0 && rounds.every((r) => roundOfficial(trip, r.number));
}

/** The organizer pressed End Competition (and hasn't reopened it). Never by date, never automatic. */
export const competitionFinal = (trip: TripFacts): boolean => trip.competitionEndedAt !== null;

/** The trip's dates have passed (`today` in the trip's own time zone, see today.ts). Lists and the Archive only; says nothing about results. */
export const tripPast = (trip: TripFacts, today: string): boolean => trip.endDate !== null && today > trip.endDate;

/** The trip's round being played right now: the lowest-numbered one that has started and isn't finished. */
export function liveRound(trip: TripFacts): number | null {
  return counted(trip).find((r) => roundStarted(trip, r.number) && !roundFinished(trip, r.number))?.number ?? null;
}

/**
 * My round on a date (two rounds in a day), the same rule as tripScoring's myRoundToday: the latest one I've started
 * (the first before I've started any); once my card is in, the next one; a round I'm not playing is skipped once it's
 * over; after the day's last round it stays there. A morning card reopened for a correction never pulls me out of an
 * afternoon round I've started. A withdrawn player who keeps playing still has a round (their seat counts here, though
 * the round never waits for them). No seat in any of that date's rounds = null.
 */
export function myRound(trip: TripFacts, date: string, id: string): number | null {
  const rounds = roundsOn(trip, date).map((r) => {
    const me = seatsOf(r).find((s) => s.id === id) ?? null;
    return { number: r.number, seated: !!me, started: !!me && playerStarted(me), submitted: !!me && playerDone(me), over: roundFinished(trip, r.number) };
  });
  if (!rounds.some((r) => r.seated)) return null;
  let at = Math.max(0, rounds.map((r) => r.started).lastIndexOf(true));
  while (at < rounds.length - 1 && (rounds[at].submitted || (!rounds[at].started && rounds[at].over))) at += 1;
  return rounds[at].number;
}
