/**
 * The word filter (owner 2026-12-21, choice A: "block only the really bad stuff"). Apple requires apps where people
 * post to filter objectionable content (App Review Guideline 1.2). Normal swearing and golf trash talk get through;
 * slurs and hate, threats and self-harm baiting, and sexual content are blocked.
 *
 * Pure, unit-tested, shared by every place people write (Messages, round comments, names, usernames, bios). The server
 * runs it on save; the app shows the plain-words message it returns.
 */

/** What the person sees when a message is stopped. */
export const BLOCKED_MESSAGE = "That has words we don't allow on Balata. Trash talk is fine, slurs, threats and sexual stuff aren't.";

/** Slurs and hate words (matched as whole words, with stretched letters and look-alike numbers). */
const HATE = [
  "nigger", "niggers", "nigga", "niggas", "nigg3r", "faggot", "faggots", "fag", "fags", "dyke", "dykes", "tranny", "trannies",
  "retard", "retards", "retarded", "kike", "kikes", "kyke", "spic", "spics", "chink", "chinks", "gook", "gooks", "wetback",
  "wetbacks", "beaner", "beaners", "raghead", "ragheads", "towelhead", "towelheads", "coon", "coons", "jigaboo", "sandnigger",
  "zipperhead", "shemale", "heeb", "paki", "pakis",
];
/** Threats and self-harm baiting. */
const THREAT_WORDS = ["kys"];
const THREAT_PHRASES = [
  "kill yourself", "kill urself", "kill ur self", "go kill yourself", "hope you die", "hope u die", "i will kill you",
  "ill kill you", "i'll kill you", "im going to kill you", "i'm going to kill you", "gonna kill you", "i will shoot you",
  "gonna shoot you", "hang yourself", "slit your wrists", "porch monkey",
];
/** Sexual content. */
const SEXUAL_WORDS = [
  "rape", "raped", "raping", "rapist", "porn", "porno", "blowjob", "blowjobs", "handjob", "handjobs", "nudes", "cumshot",
  "molest", "molested", "molester", "pedo", "pedophile", "paedophile", "incest", "bestiality",
];
const SEXUAL_PHRASES = ["suck my dick", "suck my cock", "send nudes", "child porn"];

/** Words that are never allowed anywhere inside a username (no spaces there, so no whole-word check). */
// Not "rapist" here: it sits inside "therapist" (the whole-word check still blocks it in writing).
const NEVER_INSIDE = ["nigger", "nigga", "faggot", "kike", "tranny", "retard", "wetback", "porn", "pedophile"];

const LOOK_ALIKES: Record<string, string> = { "0": "o", "1": "i", "!": "i", "|": "i", "3": "e", "4": "a", "@": "a", "5": "s", "$": "s", "7": "t", "8": "b", "9": "g" };

/** Lower case, accents off, look-alike numbers/symbols turned into letters, everything else that isn't a letter = a space. */
export function normalizeForFilter(text: string): string {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[0-9!|@$]/g, (c) => LOOK_ALIKES[c] ?? c)
    .replace(/[’']/g, "'")
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ").trim();
}

/** "nigger" → a pattern that also matches "niiigggerrr" (each letter may repeat), but not a different word like "niger". */
const stretchy = (word: string) => word.split("").map((c) => (/[a-z]/.test(c) ? `${c}+` : c === " " ? " +" : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
const wholeWords = (words: string[]) => new RegExp(`(?:^| )(?:${words.map(stretchy).join("|")})(?= |$)`);
const HATE_RE = wholeWords(HATE);
const THREAT_RE = wholeWords([...THREAT_WORDS, ...THREAT_PHRASES]);
const SEXUAL_RE = wholeWords([...SEXUAL_WORDS, ...SEXUAL_PHRASES]);
const NEVER_INSIDE_RE = new RegExp(NEVER_INSIDE.map(stretchy).join("|"));

/** "n i g g e r" or "n.i.g.g.e.r": runs of single letters are also read joined up. */
function joinSpelledOut(normal: string): string {
  const out: string[] = [];
  let run = "";
  for (const token of normal.split(" ")) {
    if (/^[a-z]$/.test(token)) { run += token; continue; }
    if (run) { out.push(run); run = ""; }
    out.push(token);
  }
  if (run) out.push(run);
  return out.join(" ");
}

export type FilterHit = "hate" | "threat" | "sexual";

/** Why a piece of writing is blocked, or null when it's fine. */
export function filterHit(text: string): FilterHit | null {
  if (!text) return null;
  const normal = normalizeForFilter(text);
  for (const candidate of new Set([normal, joinSpelledOut(normal), normal.replace(/'/g, "")])) {
    if (HATE_RE.test(candidate)) return "hate";
    if (THREAT_RE.test(candidate)) return "threat";
    if (SEXUAL_RE.test(candidate)) return "sexual";
  }
  return null;
}

/** The plain-words problem for a message, comment, name or bio, or null when it's fine. */
export function blockedWordsProblem(text: string): string | null {
  return filterHit(text) ? BLOCKED_MESSAGE : null;
}

/** Usernames have no spaces, so the worst words are blocked anywhere inside them too. */
export function usernameWordsProblem(username: string): string | null {
  const letters = normalizeForFilter(username).replace(/[^a-z]/g, "");
  if (NEVER_INSIDE_RE.test(letters)) return "That username has words we don't allow on Balata.";
  return blockedWordsProblem(username.replace(/[_.]/g, " "));
}
