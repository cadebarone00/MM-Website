/**
 * Round sheet top bar rules (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md, owner 2026-12-23):
 * Like + Follow Round on ONE golfer's round. Follow only while the round is live; after the card is submitted the
 * Followed list stays and a follower can still remove themselves. The golfer sees counts and lists, never likes or
 * follows their own round. Shared by the server and the app.
 */
export type SocialPhase = "live" | "after";
export type SocialPerson = { profileId: string; name: string; username: string | null; photoUrl: string | null };
export type RoundSocial = { phase: SocialPhase; mine: boolean; signedIn: boolean; likes: number; liked: boolean; follows: number; following: boolean;
  /** How many different people it's been sent to in Messages (the paper plane, owner 2026-12-24). */ sends: number;
  /** The golfer made this round Private: only they see it, and it can't be sent (the plane hides). */ privateRound: boolean;
  /** A trip round on the schedule that hasn't started: like / follow yes, send no (no score for a card yet). */ upcoming?: boolean };
export type SocialAction = "like" | "unlike" | "follow" | "unfollow";
export type SocialList = "likes" | "follows";

const ACTIONS: readonly SocialAction[] = ["like", "unlike", "follow", "unfollow"];
export const parseSocialAction = (value: unknown): SocialAction | null =>
  (ACTIONS as readonly unknown[]).includes(value) ? value as SocialAction : null;

/** "live" only when this key is the golfer's current round and it isn't final yet. */
export const phaseFor = (round: { status: "live" | "final" } | null, isCurrent: boolean): SocialPhase =>
  isCurrent && round?.status === "live" ? "live" : "after";

export function actionAllowed(action: SocialAction, s: { phase: SocialPhase; mine: boolean }): boolean {
  if (s.mine) return false;
  if (action === "follow") return s.phase === "live";
  return true;
}

export function followLabel(s: { phase: SocialPhase; mine: boolean; following: boolean }): string {
  if (s.phase === "after") return "Followed";
  if (s.mine) return "Followers";
  return s.following ? "Following" : "Follow"; // just "Follow" (owner 2026-12-24): the round tabs say which round
}

/** What the app shows signed out: the buttons, no counts; a tap says to create an account. */
export const SIGNED_OUT_SOCIAL: RoundSocial = { phase: "live", mine: false, signedIn: false, likes: 0, liked: false, follows: 0, following: false, sends: 0, privateRound: false };
