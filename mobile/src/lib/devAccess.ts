import { useSyncExternalStore } from "react";

/**
 * Building blocks for developer accounts (project_specs.md, 2026-11-29): the local dev build always shows them; a
 * TestFlight / store build shows them when the server's My profile reply says this login is a developer. The answer is
 * remembered for the login that loaded it, so a different account signing in on the same phone never inherits it.
 */
let current: { userId: string; developer: boolean } | null = null;
const listeners = new Set<() => void>();

export function setDeveloper(userId: string | undefined, developer: boolean): void {
  if (!userId || (current?.userId === userId && current.developer === developer)) return;
  current = { userId, developer };
  listeners.forEach((listener) => listener());
}

export function canSeeBuildingBlocks(userId: string | undefined, devBuild: boolean = __DEV__): boolean {
  return devBuild || (!!userId && current?.userId === userId && current.developer);
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => current;

/** True when this signed-in login may open Building blocks. */
export function useBuildingBlocks(userId: string | undefined): boolean {
  useSyncExternalStore(subscribe, snapshot, snapshot);
  return canSeeBuildingBlocks(userId);
}
