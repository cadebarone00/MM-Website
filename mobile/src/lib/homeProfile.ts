import type { ApiResult } from "./apiReply.ts";
import type { MyProfileReply, ProfileModel } from "./profileTypes.ts";

/**
 * My profile for the Play home's Avg Score / Handicap / Rounds, asked for while the loading screen is up
 * (project_specs.md "Loading screen waits for my numbers"). Kept for the signed-in account only.
 */
export const HOME_WAIT_MS = 3000;
let saved: { userId: string; profile: ProfileModel } | null = null;

/** The profile loaded at launch, or null when it didn't arrive in time. */
export const homeProfile = (userId: string | undefined): ProfileModel | null => saved && saved.userId === userId ? saved.profile : null;

/** Starts loading. Settles when the answer is in (good or bad); never throws. */
export async function loadHomeProfile(userId: string, ask: () => Promise<ApiResult<MyProfileReply>>): Promise<void> {
  saved = null;
  const reply = await ask().catch(() => null);
  if (reply?.ok && reply.data?.page?.status === "ok") saved = { userId, profile: reply.data.page.profile };
}

/** Waits for `work`, but never longer than `ms`, so a slow connection can't hold the app on the loading screen. */
export async function waitAtMost(work: Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([work, new Promise<void>((done) => { timer = setTimeout(done, ms); })]);
  clearTimeout(timer);
}
