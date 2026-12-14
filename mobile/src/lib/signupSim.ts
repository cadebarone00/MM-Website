/**
 * Account Creation simulator (dev only, project_specs.md "Account Creation simulator"): the pretend server behind
 * mobile/src/app/dev/signup-sim.tsx. Pure, no network. Its words come from the same helpers the real server and
 * screens use, so the simulator says exactly what a real person would see.
 */
import { ACCOUNT_EXISTS } from "@/lib/auth/signup";
import { isOldEnough } from "@/lib/account/age";
import { NETWORK_ERROR } from "./apiReply.ts";
import { CODE_LENGTH } from "./onboardingFlow.ts";

/** Every screen of the real sign-up / log-in flow, in order, plus the pretend "you're in" end card. */
export const SIM_SCREENS = [
  ["welcome", "Welcome"], ["sign-up", "Sign up"], ["verify", "Email code"], ["password", "Create password"], ["name", "Name"],
  ["birthday", "Birthday"], ["photo", "Photo"], ["settings", "Last step"], ["created", "Profile Created"], ["play", "Play (end)"],
  ["log-in", "Log in"], ["forgot", "Forgot password"], ["reset-code", "Reset code"], ["reset-password", "New password"],
] as const;
export type SimScreen = (typeof SIM_SCREENS)[number][0];

/** Who is signing up, and what goes wrong (SIM controls). */
export type SimPerson = "new" | "exists" | "under13" | "unverified";
export type SimProblem = "none" | "wrong-code" | "offline";
export const SIM_PEOPLE: [SimPerson, string][] = [["new", "New person"], ["exists", "Email has an account"], ["under13", "Under 13"], ["unverified", "Not verified yet"]];
export const SIM_PROBLEMS: [SimProblem, string][] = [["none", "None"], ["wrong-code", "Wrong code"], ["offline", "No internet"]];

/** The pretend emailed code. */
export const SIM_CODE = "123456";
/** The one pretend password: it creates the password and logs in (owner 2026-12-13: simple, so we can see it work). */
export const SIM_PASSWORD = "1234567890!";
export const SIM_WRONG_PASSWORD = `Simulator: use ${SIM_PASSWORD} as the password.`;
/** Same words as the server's WRONG_CODE (lib/auth/verifyCode.ts; that file can't load on a phone). A test keeps them equal. */
export const SIM_WRONG_CODE = "That code is wrong or has expired. Check your email, or send a new code.";
export const SIM_BAD_LOGIN = "That email and password don't match.";

export type SimReply = { ok: true } | { ok: false; error: string; code?: "account_exists" | "unverified" };

/** Sign up → Continue. */
export function simSignUp(person: SimPerson, problem: SimProblem): SimReply {
  if (problem === "offline") return { ok: false, error: NETWORK_ERROR };
  if (person === "exists") return { ok: false, code: "account_exists", error: ACCOUNT_EXISTS };
  return { ok: true };
}

/** Email Verification / Enter Code To Reset → Verify. "Wrong code" makes every code wrong, otherwise only 123456 works. */
export function simCode(code: string, problem: SimProblem): SimReply {
  if (code.length !== CODE_LENGTH) return { ok: false, error: `Enter the ${CODE_LENGTH}-digit code.` };
  if (problem === "offline") return { ok: false, error: NETWORK_ERROR };
  if (problem === "wrong-code" || code !== SIM_CODE) return { ok: false, error: SIM_WRONG_CODE };
  return { ok: true };
}

/** Log in: 1234567890! works (any email); anything else doesn't match. "Not verified yet" gets a fresh code instead. */
export function simLogIn(person: SimPerson, problem: SimProblem, password: string): SimReply {
  if (problem === "offline") return { ok: false, error: NETWORK_ERROR };
  if (password !== SIM_PASSWORD) return { ok: false, error: SIM_BAD_LOGIN };
  if (person === "unverified") return { ok: false, code: "unverified", error: "" };
  return { ok: true };
}

/** Create a password / Set a new password: only 1234567890! is accepted (it already meets the real rules). */
export function simPassword(password: string, problem: SimProblem): SimReply {
  if (problem === "offline") return { ok: false, error: NETWORK_ERROR };
  return password === SIM_PASSWORD ? { ok: true } : { ok: false, error: SIM_WRONG_PASSWORD };
}

/** Any other save (password, name, photo, Finish, Forgot password's Send code): only "No internet" fails. */
export const simSave = (problem: SimProblem): SimReply => problem === "offline" ? { ok: false, error: NETWORK_ERROR } : { ok: true };

/** Birthday → Continue: the real 13+ rule on the picked date. */
export function simBirthday(birth: Date, problem: SimProblem, today = new Date()): SimReply | { ok: true; eligible: boolean } {
  if (problem === "offline") return { ok: false, error: NETWORK_ERROR };
  const day = (d: Date) => ({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });
  return { ok: true, eligible: isOldEnough(day(birth), day(today)) };
}

/** Where the birthday wheel starts: the real app's Jan 1 2000, or (Under 13 picked) a date 10 years ago so Continue closes the account. */
export function simStartBirthday(person: SimPerson, today = new Date()): Date {
  return person === "under13" ? new Date(today.getFullYear() - 10, 0, 1) : new Date(2000, 0, 1);
}

/** The sign-up progress line's step for a screen (the same names AuthFrame uses), or none. */
export function simProgress(screen: SimScreen) {
  switch (screen) {
    case "sign-up": case "verify": case "password": case "name": case "birthday": case "photo": case "settings": case "created": return screen;
    default: return undefined;
  }
}

/** Back arrow: where each screen goes back to (the real stack order). Screens without one have no back arrow. */
export function simBack(screen: SimScreen): SimScreen | null {
  switch (screen) {
    case "sign-up": case "log-in": return "welcome";
    case "verify": return "sign-up";
    case "forgot": return "log-in";
    case "reset-code": return "forgot";
    default: return null;
  }
}
