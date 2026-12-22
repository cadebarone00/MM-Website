/**
 * Releases (owner 2026-12-21): every finished app build is saved with the changes since the build before it (HQ →
 * Releases), and the owner can tick up to 5 "highlights" that players see once after updating. Pure, unit-tested:
 * reading Expo's build message, deciding which changes players would notice, grouping them, and checking highlights.
 * The database + GitHub work is in releasesServer.ts (supabase/app_releases.sql).
 */

export type BuildEvent = {
  easBuildId: string; platform: "ios" | "android"; status: string; version: string | null; buildNumber: string | null;
  profile: string | null; gitCommit: string | null; dirty: boolean; buildUrl: string | null; finishedAt: string | null;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Expo's BUILD webhook body → what we keep, or null when it isn't a build we can use. */
export function buildEventFrom(body: unknown): BuildEvent | null {
  const r = body && typeof body === "object" ? body as Record<string, unknown> : null;
  if (!r) return null;
  const meta = r.metadata && typeof r.metadata === "object" ? r.metadata as Record<string, unknown> : {};
  const id = str(r.id), platform = r.platform === "ios" || r.platform === "android" ? r.platform : null, status = str(r.status);
  if (!id || !platform || !status) return null;
  const commit = str(meta.gitCommitHash);
  return {
    easBuildId: id, platform, status, version: str(meta.appVersion), buildNumber: str(meta.appBuildVersion), profile: str(meta.buildProfile),
    gitCommit: commit && /^[0-9a-f]{7,40}$/i.test(commit) ? commit.toLowerCase() : null, dirty: meta.isGitWorkingTreeDirty === true,
    buildUrl: str(r.buildDetailsPageUrl), finishedAt: str(r.completedAt) ?? str(r.updatedAt),
  };
}

export type Change = { sha: string; subject: string; area: string; date: string | null; player: boolean };

/** Commit subjects that are never release notes. */
const NEVER = /^(Specs?|Lint|Merge|SQL|Tests?|Docs?|Chore|WIP)\b/i;
/** Files players can notice: the app's screens (not its developer screens), the app's server routes, and the shared game logic. */
const PLAYER_FILE = /^(mobile\/src\/(?!app\/dev\/|components\/dev\/)|mobile\/app\.json$|app\/api\/app\/|lib\/(platform|notifications|highlights|games|moderation)\/)/;
const TEST_FILE = /\.test\.tsx?$/;

/** "Trips: slide to submit…" → area "Trips". No prefix → "Other". */
export function areaOf(subject: string): string {
  const head = subject.split(":")[0]?.trim() ?? "";
  return subject.includes(":") && head.length > 0 && head.length <= 40 ? head : "Other";
}

/** One commit → a change, marking whether players would notice it (by the files it touched). */
export function changeFrom(sha: string, subject: string, date: string | null, files: string[] | null): Change {
  const first = subject.split("\n")[0].trim();
  const touchesPlayers = files === null ? true : files.some((f) => PLAYER_FILE.test(f) && !TEST_FILE.test(f));
  return { sha: sha.slice(0, 12), subject: first, area: areaOf(first), date, player: !NEVER.test(first) && touchesPlayers };
}

/** Changes grouped by area, biggest areas first; `playersOnly` hides behind-the-scenes work. */
export function groupChanges(changes: Change[], playersOnly: boolean): { area: string; changes: Change[] }[] {
  const groups = new Map<string, Change[]>();
  for (const c of changes) if (!playersOnly || c.player) groups.set(c.area, [...(groups.get(c.area) ?? []), c]);
  return [...groups].map(([area, list]) => ({ area, changes: list })).sort((a, b) => b.changes.length - a.changes.length || a.area.localeCompare(b.area));
}

export const HIGHLIGHT_MAX = 5;
export const HIGHLIGHT_CHARS = 120;
export const TITLE_CHARS = 60;

/** What HQ saves for players: a title and up to 5 short lines (the owner may edit a change's words). */
export function highlightsFrom(body: unknown): { ok: true; title: string | null; lines: string[] } | { ok: false; error: string } {
  const r = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const title = typeof r.title === "string" ? r.title.trim() : "";
  if (title.length > TITLE_CHARS) return { ok: false, error: `The title can be ${TITLE_CHARS} characters at most.` };
  const raw = Array.isArray(r.lines) ? r.lines : [];
  const lines = raw.map((l) => (typeof l === "string" ? l.trim() : "")).filter(Boolean);
  if (lines.length > HIGHLIGHT_MAX) return { ok: false, error: `Pick up to ${HIGHLIGHT_MAX} for players.` };
  if (lines.some((l) => l.length > HIGHLIGHT_CHARS)) return { ok: false, error: `Each line can be ${HIGHLIGHT_CHARS} characters at most.` };
  if (lines.some((l) => l.includes("·"))) return { ok: false, error: "No \"·\" dot separators." };
  if (lines.length && !title) return { ok: false, error: "Add a title players will see, like \"Ready for Palm Springs\"." };
  return { ok: true, title: title || null, lines };
}

/** App Store "What's New in This Version" text (Apple requires it for every update; max 4,000 characters): the title, then one bullet per line. */
export function appStoreText(title: string | null, lines: string[]): string {
  const kept = lines.map((l) => l.trim()).filter(Boolean);
  if (!kept.length) return "";
  const text = [title?.trim(), ...kept.map((l) => `• ${/[.!?]$/.test(l) ? l : `${l}.`}`)].filter(Boolean).join("\n");
  return text.slice(0, 4000);
}

/** A change's words as a player line: drop the "Area:" prefix and start with a capital. */
export function playerLine(change: Pick<Change, "subject" | "area">): string {
  const words = change.area !== "Other" ? change.subject.slice(change.subject.indexOf(":") + 1).trim() : change.subject;
  const line = words.charAt(0).toUpperCase() + words.slice(1);
  return line.length > HIGHLIGHT_CHARS ? `${line.slice(0, HIGHLIGHT_CHARS - 1)}…` : line;
}
