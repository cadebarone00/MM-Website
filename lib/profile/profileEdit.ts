/**
 * Profile V1 forms (Finish profile setup, Edit profile): the shape checks shared by the screens and the route. The
 * database (supabase/profile_v1.sql) has the final say on usernames (uniqueness, reserved names) and lengths.
 * Only display name, username and bio are ever read from a request — nothing else about a profile is editable here.
 */
import { blockedWordsProblem, usernameWordsProblem } from "../moderation/wordFilter.ts";

export const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.]{2,29}$/;
export const USERNAME_RULE = "3–30 letters, numbers, _ or . — starting with a letter or number.";
export const NAME_MAX = 60;
/** Bio (owner rule 2026-11-30): it must always fit the app's About strip, which is 4 lines of 12.5px Spectral in 65% of
 *  the profile top (≈194px on a 375pt iPhone, the smallest we support). That's 28 characters a line of real writing
 *  (capitals included), so a bio is at most 4 lines of 28, word-wrapped the way the screen wraps it (whole words move
 *  to the next line; a typed line break starts a new one). The database still allows up to 1000
 *  (supabase/profile_v1.sql), so older, longer bios stay valid until they're edited. */
export const BIO_LINE_CHARS = 28;
export const BIO_MAX_LINES = 4;
export const BIO_MAX = BIO_LINE_CHARS * BIO_MAX_LINES;

/** How many lines a bio takes when word-wrapped at BIO_LINE_CHARS (a word longer than a line is split across lines). */
export function bioLineCount(text: string): number {
  let count = 0;
  for (const typed of text.split("\n")) {
    let used = 0;
    count += 1;
    for (const word of typed.split(" ")) {
      // Each word after the first on a line needs a space before it.
      const need = used === 0 ? word.length : used + 1 + word.length;
      if (need <= BIO_LINE_CHARS) { used = need; continue; }
      if (used > 0) count += 1;
      // A word too long for one line fills whole lines, and the rest starts the next one.
      count += Math.max(0, Math.ceil(word.length / BIO_LINE_CHARS) - 1);
      used = word.length % BIO_LINE_CHARS || (word.length ? BIO_LINE_CHARS : 0);
    }
  }
  return count;
}

/** Keeps a bio being typed inside the strip: anything that would need a 5th line (or pass BIO_MAX) is cut off the end. */
export function limitBio(text: string): string {
  let out = text.slice(0, BIO_MAX);
  while (out.length > 0 && bioLineCount(out) > BIO_MAX_LINES) out = out.slice(0, -1);
  return out;
}
export function bioProblem(bio: string): string | null {
  if (bio.length > BIO_MAX || bioLineCount(bio) > BIO_MAX_LINES) return `Bios are ${BIO_MAX_LINES} lines of ${BIO_LINE_CHARS} characters at most.`;
  return blockedWordsProblem(bio);
}

/** Gender (supabase/profile_edit_v2.sql): private, only ever shown on your own Edit profile. "" = not set. */
export const GENDERS = [{ value: "man", label: "Man" }, { value: "woman", label: "Woman" }, { value: "prefer_not_to_say", label: "Prefer not to say" }] as const;
export type Gender = (typeof GENDERS)[number]["value"];
export const genderLabel = (gender: Gender | "") => GENDERS.find((g) => g.value === gender)?.label ?? "";
const isGender = (v: unknown): v is Gender | "" => v === "" || GENDERS.some((g) => g.value === v);

export interface ProfileSetupInput { displayName: string; username: string }
export interface ProfileEditInput { displayName?: string; username?: string; bio?: string; gender?: Gender | "" }
type Problem = { ok: false; field: "displayName" | "username" | "bio" | "gender" | "body"; error: string };

const record = (body: unknown): Record<string, unknown> | null => body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null;

/** A username the person is choosing now (a new one, or a change). Null = looks fine; the database still checks it's free. */
export function usernameProblem(username: string): string | null {
  return USERNAME_PATTERN.test(username) ? usernameWordsProblem(username) : `Usernames are ${USERNAME_RULE}`;
}

export function nameProblem(name: string): string | null {
  return name.trim().length >= 1 && name.trim().length <= NAME_MAX ? blockedWordsProblem(name) : `Your name needs 1–${NAME_MAX} characters.`;
}

export function profileSetupFromBody(body: unknown): { ok: true; input: ProfileSetupInput } | Problem {
  const r = record(body);
  if (!r) return { ok: false, field: "body", error: "Fill in your name and a username." };
  const displayName = typeof r.displayName === "string" ? r.displayName.trim() : "";
  const username = typeof r.username === "string" ? r.username.trim() : "";
  const problem = nameProblem(displayName);
  if (problem) return { ok: false, field: "displayName", error: problem };
  const usernameIssue = usernameProblem(username);
  if (usernameIssue) return { ok: false, field: "username", error: usernameIssue };
  return { ok: true, input: { displayName, username } };
}

/**
 * Edit profile: any of displayName / username / bio. A username is sent only when it changes, so an older username
 * (e.g. the one made at signup) can be kept as it is. Any other field in the body is ignored.
 */
export function profileEditFromBody(body: unknown): { ok: true; input: ProfileEditInput } | Problem {
  const r = record(body);
  if (!r) return { ok: false, field: "body", error: "Nothing to save." };
  const input: ProfileEditInput = {};
  if (r.displayName !== undefined) {
    if (typeof r.displayName !== "string" || nameProblem(r.displayName)) return { ok: false, field: "displayName", error: nameProblem(String(r.displayName ?? "")) ?? "Your name needs 1–60 characters." };
    input.displayName = r.displayName.trim();
  }
  if (r.username !== undefined) {
    const username = typeof r.username === "string" ? r.username.trim() : "";
    const problem = usernameProblem(username);
    if (problem) return { ok: false, field: "username", error: problem };
    input.username = username;
  }
  if (r.bio !== undefined) {
    if (typeof r.bio !== "string") return { ok: false, field: "bio", error: `Bios are ${BIO_MAX} characters at most.` };
    const problem = bioProblem(r.bio.trim());
    if (problem) return { ok: false, field: "bio", error: problem };
    input.bio = r.bio.trim();
  }
  if (r.gender !== undefined) {
    if (!isGender(r.gender)) return { ok: false, field: "gender", error: "Choose Man, Woman or Prefer not to say." };
    input.gender = r.gender;
  }
  if (!Object.keys(input).length) return { ok: false, field: "body", error: "Nothing to save." };
  return { ok: true, input };
}

/** /profile/<username> for a claimed profile's username; null when there's no username to link (never link otherwise). */
export function profileHref(username: string | null | undefined): string | null {
  return username && username.trim() ? `/profile/${encodeURIComponent(username.trim())}` : null;
}

/** "Alex" + "Smith" → "alexsmith": letters and numbers only, 30 max (the username rules above). Sign-up's Name step
 *  fills the username with this until the person edits it (website onboarding + the phone app). */
export function suggestUsername(first: string, last: string) {
  return (first + last).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
}
