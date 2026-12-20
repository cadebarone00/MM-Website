import { NETWORK_ERROR } from "./apiReply.ts";

/**
 * Dev only: the Profile Photo simulator's pretend server (project_specs.md "Profile Photo simulator"). Nothing is sent;
 * SIM → Problem picks the answer. The words are the real ones a player sees (app/api/account/photo/route.ts,
 * lib/profile/profilePhoto.ts, lib/api.ts, lib/shrinkPhoto.ts), so keep them in step when those change.
 */

export type PhotoSimProblem = "none" | "signed_out" | "offline" | "too_big" | "bad_type" | "server";
export type PhotoSimScreen = "signup" | "edit";

export const PHOTO_SIM_PROBLEMS: [PhotoSimProblem, string][] = [
  ["none", "None (works)"], ["signed_out", "Logged out (build 14)"], ["offline", "Offline"],
  ["too_big", "Too big"], ["bad_type", "Wrong file type"], ["server", "Server error"],
];

export const PHOTO_SIM_SCREENS: [PhotoSimScreen, string][] = [["signup", "Sign-up photo step"], ["edit", "Edit profile"]];

/** What the player sees for each problem. */
export const PHOTO_SIM_MESSAGES: Record<Exclude<PhotoSimProblem, "none">, string> = {
  signed_out: "Log in to change your photo.",
  offline: NETWORK_ERROR,
  too_big: "That photo is too big. Use one under 3 MB.",
  bad_type: "Use a JPG, PNG or WebP photo.",
  server: "Couldn't upload that photo. Try again.",
};

/** The pretend upload's answer: worked, or the message for the chosen problem. */
export function simUpload(problem: PhotoSimProblem): { ok: true } | { ok: false; error: string } {
  return problem === "none" ? { ok: true } : { ok: false, error: PHOTO_SIM_MESSAGES[problem] };
}

/** A file size the way people say it: "48 KB", "2.4 MB"; unknown → "?". */
export function photoSize(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return "?";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
