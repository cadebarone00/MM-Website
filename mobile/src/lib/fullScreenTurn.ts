/**
 * One full-screen message at a time (announcements, "You're missing the action", …): whoever takes the turn shows,
 * anyone else waits for the next app open. Module state on this phone only. Pure enough to test.
 */
let holder: string | null = null;

/** Take the turn; false when another full-screen message is up. */
export function takeFullScreen(who: string): boolean {
  if (holder && holder !== who) return false;
  holder = who;
  return true;
}
export function releaseFullScreen(who: string) {
  if (holder === who) holder = null;
}
export const fullScreenHolder = () => holder;
