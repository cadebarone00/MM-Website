/**
 * QC score out of 100 from a fixed points list (docs/superpowers/specs/2026-12-21-ai-csuite-design.md 6.1).
 * The same facts always give the same score. Every lost point gets a sentence a person can act on.
 */
export type ChecklistItem = { slug: string; grp: "apple" | "launch"; label: string; dueDate: string | null; done: boolean };
export type QcInput = { today: string; checklist: ChecklistItem[]; errors24h: number | null; releaseLines: { total: number; confirmed: number } | null };
export type ScoreGroup = { key: "apple" | "launch" | "errors" | "dates" | "releases"; label: string; points: number; max: number; needsNumber: boolean; lost: string[] };
export type QcScore = { score: number; max: 100; groups: ScoreGroup[]; toHundred: string[] };

const share = (max: number, done: number, total: number) => (total === 0 ? max : Math.round((max * done) / total));

function checklistGroup(key: "apple" | "launch", label: string, max: number, items: ChecklistItem[]): ScoreGroup {
  const open = items.filter((i) => !i.done);
  return {
    key, label, max, needsNumber: false,
    points: share(max, items.length - open.length, items.length),
    lost: open.map((i) => `${i.label} isn't done yet.`),
  };
}

function errorsGroup(errors: number | null): ScoreGroup {
  const base = { key: "errors" as const, label: "Crashes and errors", max: 20 };
  if (errors === null) return { ...base, points: 0, needsNumber: true, lost: ["The error count needs a number, so it scores 0 until the Vercel connection is set up."] };
  const points = errors <= 5 ? 20 : errors <= 25 ? 10 : 0;
  const lost = points === 20 ? [] : [`There were ${errors} website or server errors in the last day, so this lost ${20 - points} points.`];
  return { ...base, points, needsNumber: false, lost };
}

function datesGroup(today: string, items: ChecklistItem[]): ScoreGroup {
  const late = items.filter((i) => !i.done && i.dueDate !== null && i.dueDate < today);
  return {
    key: "dates", label: "Dates met", max: 10, needsNumber: false,
    points: Math.max(0, 10 - 2 * late.length),
    lost: late.map((i) => `${i.label} was due ${i.dueDate} and is late.`),
  };
}

function releasesGroup(lines: QcInput["releaseLines"]): ScoreGroup {
  const base = { key: "releases" as const, label: "Release notes accurate", max: 10, needsNumber: false };
  if (lines === null) return { ...base, points: 10, lost: ["There's no finished app build to check yet."] };
  const missing = lines.total - lines.confirmed;
  return {
    ...base,
    points: share(10, lines.confirmed, lines.total),
    lost: missing > 0 ? [`${missing} of ${lines.total} lines in the latest release notes aren't confirmed as shipped yet.`] : [],
  };
}

export function scoreQc(input: QcInput): QcScore {
  const apple = input.checklist.filter((i) => i.grp === "apple");
  const launch = input.checklist.filter((i) => i.grp === "launch");
  const groups = [
    checklistGroup("apple", "Apple must-haves", 35, apple),
    checklistGroup("launch", "Launch checklist", 25, launch),
    errorsGroup(input.errors24h),
    datesGroup(input.today, input.checklist),
    releasesGroup(input.releaseLines),
  ];
  const toHundred: string[] = [];
  for (const i of apple.filter((x) => !x.done)) toHundred.push(`Finish this Apple must-have: ${i.label}.`);
  for (const i of launch.filter((x) => !x.done)) toHundred.push(`Finish this launch item: ${i.label}.`);
  const errors = groups[2];
  if (errors.points < errors.max) toHundred.push(errors.needsNumber ? "Connect Vercel so the error count can be checked." : "Fix the errors showing up on the website and server.");
  const releases = groups[4];
  if (input.releaseLines && releases.points < releases.max) toHundred.push("Tick each release note line as confirmed shipped in HQ Releases.");
  return { score: groups.reduce((sum, g) => sum + g.points, 0), max: 100, groups, toHundred: toHundred.slice(0, 5) };
}
