import type { HoleShots, Shot } from "./model.ts";

/** The parts of a shot other people may get: where it went and how it flew. Never ids or times. */
export type SharedShot = Pick<Shot, "end" | "lie" | "penalty" | "replay" | "drop" | "dropLie" | "holed" | "club" | "apexFeet" | "curve">;

export const sharedShot = ({ end, lie, penalty, replay, drop, dropLie, holed, club, apexFeet, curve }: Shot): SharedShot => ({
  end, lie, ...(penalty ? { penalty } : {}), ...(replay ? { replay } : {}), ...(drop ? { drop } : {}), ...(dropLie ? { dropLie } : {}),
  ...(holed ? { holed } : {}), ...(club ? { club } : {}), ...(apexFeet !== undefined ? { apexFeet } : {}), ...(curve !== undefined ? { curve } : {}) });

/** A finished hole as another player's phone gets it. `edited` = its score was typed on the card after the shots. */
export type SharedHole = Pick<HoleShots, "hole" | "tee" | "pin" | "ending"> & { shots: SharedShot[]; edited?: true };
/** A round's holes to look at in 3D: `course` = the course's 3D folder ("pete-dye"). */
export interface ShotMap { course: string; holes: SharedHole[] }
/** Everyone's holes on one round: the player asked for first, then their group, then the rest. `trip` = a trip round. */
export interface RoundShots { course: string; trip: boolean; players: { name: string; /** Plays in the first player's group. */ group: boolean; holes: SharedHole[] }[] }
