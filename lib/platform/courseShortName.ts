/**
 * Short course names for tight spots (Live Activity, Dynamic Island, Android chip). Spec: project_specs.md → "Short
 * course names". The full name still shows wherever there's room; the organizer can type their own short name.
 */

import { courseDisplayName as ownerCourseRule } from "./courseDisplayName";

/** Longest short name the organizer can type (and what the automatic one aims for). */
export const COURSE_SHORT_NAME_MAX = 24;

/** Roomier overview labels retain the club and layout instead of applying the 24-character short-name limit. */
export function courseOverviewName(course: string, venue?: string): string {
  let name = course.replace(/\s+/g, " ").trim();
  const layouts: Record<string, string> = { "pete dye": "Pete Dye", "pete dye challenge": "Pete Dye", "pete dye challenge course": "Pete Dye", palmer: "Palmer", tournament: "Dinah Shore Tournament", "dinah shore": "Dinah Shore Tournament" };
  if (/\bmission hills\b/i.test(venue ?? "") && layouts[name.toLowerCase()]) name = `Mission Hills CC ${layouts[name.toLowerCase()]}`;
  return ownerCourseRule(name.replace(/\b(Pete Dye)\s+Challenge(?:\s+Course)?\b/gi, "$1")
    .replace(/\s*[·|]\s*/g, " ")) || "Course not set";
}

// Filler that adds nothing at a glance, longest first so "Golf & Country Club" goes before "Country Club".
const FILLER = [
  "golf and country club", "golf & country club", "golf resort and spa", "golf resort & spa", "resort and spa", "resort & spa",
  "country club", "golf club", "golf course", "golf links", "golf resort", "golf & spa", "golf center", "golf centre",
  "tournament course", "championship course", "resort", "course", "golf", "club", "cc", "gc",
];
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FILLER_PATTERN = new RegExp(`(^|\\s)(${FILLER.map(escape).join("|")})(?=\\s|$)`, "gi");

/** A club word with more name after it ("… Country Club Pete Dye …", "… CC Dinah Shore …"), longest first. */
const CLUB_IN_MIDDLE = "\\s+(?:golf (?:and|&) country club|country club|golf club|cc|gc)\\s+(?=\\S)";

/** ALL-CAPS words read as shouting: "THE PLAYERS" → "Players"; short acronyms (TPC, PGA, GC) stay as they are. */
const calmCaps = (text: string) => text.replace(/\b[A-Z]{4,}\b/g, word => word[0] + word.slice(1).toLowerCase());

function tidy(part: string): string {
  let text = calmCaps(part).replace(FILLER_PATTERN, " ").replace(/\s+/g, " ").trim();
  text = text.replace(/^the\s+/i, "").replace(/[\s,&-]+$/, "").trim();
  return text;
}

/**
 * The automatic short name: filler words removed ("Golf Club", "Country Club", "Resort & Spa", a leading "The" …).
 * "Club – Course" names keep both parts when they fit 24 letters ("Pinehurst No. 2"), otherwise the named course alone
 * ("Pacific Dunes"). Never longer than the full name; falls back to the full name when nothing is left.
 */
export function courseShortName(fullName: string): string {
  const full = fullName.replace(/\s+/g, " ").trim();
  if (!full) return "";
  // A club word in the middle splits club from course like a dash does (owner 2026-12-31):
  // "Mission Hills CC Dinah Shore Tournament" → club "Mission Hills", course "Dinah Shore Tournament".
  const [club, ...rest] = full.split(new RegExp(`\\s+[–—-]\\s+|\\s*[:,]\\s+|${CLUB_IN_MIDDLE}`, "i")).map(tidy).filter(Boolean);
  const course = rest.join(" ");
  const together = [club, course].filter(Boolean).join(" ");
  const candidates = [together, course.split(" ").length >= 2 ? course : "", club ?? ""].filter(Boolean);
  const fits = candidates.find(name => name.length <= COURSE_SHORT_NAME_MAX);
  return noDashes(fits ?? candidates[0] ?? full);
}

/**
 * One-line spots (owner 2026-12-19, the round sheet): the same course name from longest to shortest. The screen shows the
 * first one that fits on one line. Starts at the everyday name ("Riviera GC"), then drops the filler words ("Riviera"),
 * then a "Club – Course" name's course alone, then its club alone. Each step is shorter than the one before.
 */
export function courseNameSteps(fullName: string | null | undefined): string[] {
  const full = (fullName ?? "").replace(/\s+/g, " ").trim();
  if (!full) return [];
  const [club, ...rest] = full.split(/\s+[–—-]\s+|\s*[:,]\s+/).map(tidy).filter(Boolean);
  const course = rest.join(" ");
  const steps: string[] = [];
  for (const name of [ownerCourseRule(full), [club, course].filter(Boolean).join(" "), course.split(" ").length >= 2 ? course : "", club ?? ""].map(noDashes)) {
    if (name && (!steps.length || name.length < steps[steps.length - 1].length)) steps.push(name);
  }
  return steps;
}

/** Owner rule 2026-12-16: no course name ever shows a dash. */
function noDashes(text: string): string {
  return text.replace(/[-‐-―]/g, " ").replace(/\s+/g, " ").trim();
}

/** What tight spots show: the organizer's short name when set, otherwise the automatic one. */
export function courseDisplayName(fullName: string, shortName?: string | null): string {
  const typed = noDashes(shortName ?? "").slice(0, COURSE_SHORT_NAME_MAX);
  return typed || courseShortName(fullName);
}
