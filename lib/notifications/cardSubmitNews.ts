import { playersIn, roundFinished, waitingOn, type TripFacts } from "../platform/roundState/state.ts";

/** One seat of the round, as scoring_group_players stores it. */
export interface SeatRow { group_id: string; profile_id: string; submitted_at: string | null }

/** The seats as lib/platform/roundState reads them. `withdrawn` = player id → the round they left the competition in. */
const facts = (seats: SeatRow[], withdrawn: Record<string, number>, roundNumber: number): TripFacts => ({
  rounds: [{ number: roundNumber, date: null, seats: seats.map((r) => ({ id: r.profile_id, startedAt: null, submittedAt: r.submitted_at })) }],
  withdrawn, competitionEndedAt: null, endDate: null,
});

/**
 * A card just went in: who in that group is still waited on, and are the group and the round done?
 * No rule of its own: it asks lib/platform/roundState (the one answer to "is it finished?"), so a withdrawn or No Show
 * player is never waited on.
 */
export function cardSubmitNews(rows: SeatRow[], withdrawn: Record<string, number>, roundNumber: number, groupId: string, golferId: string):
  { waiting: string[]; groupDone: boolean; roundDone: boolean } {
  const group = facts(rows.filter((r) => r.group_id === groupId), withdrawn, roundNumber);
  return {
    waiting: waitingOn(group, roundNumber).filter((id) => id !== golferId),
    groupDone: roundFinished(group, roundNumber),
    roundDone: roundFinished(facts(rows, withdrawn, roundNumber), roundNumber),
  };
}

/** The group's players still in the competition this round: who hears "Your group is done". */
export function groupPlayers(rows: SeatRow[], withdrawn: Record<string, number>, roundNumber: number, groupId: string): string[] {
  return playersIn(facts(rows.filter((r) => r.group_id === groupId), withdrawn, roundNumber), roundNumber).map((s) => s.id);
}
