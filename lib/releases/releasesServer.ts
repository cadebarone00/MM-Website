import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { changeFrom, type BuildEvent, type Change } from "./releases.ts";

/**
 * Releases on the server (owner 2026-12-21; supabase/app_releases.sql). Expo calls /api/internal/eas-build when a build
 * ends; we save it with the changes since the build before it (read from GitHub). HQ → Releases lists them; the app
 * asks for its build's highlights.
 *
 * Settings (Vercel): EAS_WEBHOOK_SECRET (the secret given to `eas webhook:create`), GITHUB_RELEASES_TOKEN (read-only
 * GitHub key for the repo), GITHUB_REPO (default cadebarone00/MM-Website).
 */
const db = () => createSupabaseServiceRoleClient();
const MAX_COMMITS = 200;
const FIRST_BUILD_COMMITS = 60;

async function github<T>(path: string): Promise<T | null> {
  const token = process.env.GITHUB_RELEASES_TOKEN;
  if (!token) return null;
  const repo = process.env.GITHUB_REPO || "cadebarone00/MM-Website";
  const reply = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  }).catch(() => null);
  if (!reply?.ok) { if (reply) console.error("Releases: GitHub", reply.status, path.split("?")[0]); return null; }
  return reply.json() as Promise<T>;
}

type GhCommit = { sha: string; commit: { message: string; author?: { date?: string } }; parents?: unknown[] };

/** The changes from `base` (exclusive) to `head`, newest first, each marked player-facing or not by its files. */
async function changesBetween(base: string | null, head: string): Promise<{ changes: Change[]; note: string | null }> {
  if (!process.env.GITHUB_RELEASES_TOKEN) return { changes: [], note: "Add GITHUB_RELEASES_TOKEN in Vercel to fill in the changes." };
  let commits: GhCommit[] | null;
  let note: string | null = null;
  if (base) {
    commits = (await github<{ commits: GhCommit[] }>(`/compare/${base}...${head}`))?.commits ?? null;
  } else {
    commits = await github<GhCommit[]>(`/commits?sha=${head}&per_page=${FIRST_BUILD_COMMITS}`);
    note = `First build we tracked: its latest ${FIRST_BUILD_COMMITS} changes.`;
  }
  if (!commits) return { changes: [], note: "Couldn't read the changes from GitHub (check GITHUB_RELEASES_TOKEN)." };
  const list = commits.filter((c) => (c.parents?.length ?? 1) <= 1).slice(base ? -MAX_COMMITS : 0);
  if (base && commits.length > MAX_COMMITS) note = `Showing the latest ${MAX_COMMITS} of ${commits.length} changes.`;
  // Which files each change touched (to tell player-facing work from behind-the-scenes), 10 at a time.
  const files = new Map<string, string[] | null>();
  for (let i = 0; i < list.length; i += 10) {
    await Promise.all(list.slice(i, i + 10).map(async (c) => {
      const full = await github<{ files?: { filename: string }[] }>(`/commits/${c.sha}`);
      files.set(c.sha, full?.files ? full.files.map((f) => f.filename) : null);
    }));
  }
  const changes = list.map((c) => changeFrom(c.sha, c.commit.message, c.commit.author?.date ?? null, files.get(c.sha) ?? null));
  // compare lists oldest first; show newest first.
  return { changes: base ? changes.reverse() : changes, note };
}

/** Save a finished (or failed) build. A finished build also gets its changes since the last finished build of that phone type. */
export async function recordBuild(event: BuildEvent): Promise<{ ok: boolean; error?: string }> {
  const row = {
    eas_build_id: event.easBuildId, platform: event.platform, version: event.version, build_number: event.buildNumber, profile: event.profile,
    status: event.status, git_commit: event.gitCommit, dirty: event.dirty, build_url: event.buildUrl, finished_at: event.finishedAt, updated_at: new Date().toISOString(),
  };
  const saved = await db().from("app_releases").upsert(row, { onConflict: "eas_build_id" }).select("id").maybeSingle();
  if (saved.error || !saved.data) return { ok: false, error: "Couldn't save the build. Has supabase/app_releases.sql been run?" };
  if (event.status !== "finished" || !event.gitCommit) return { ok: true };
  const before = await db().from("app_releases").select("git_commit").eq("platform", event.platform).eq("status", "finished")
    .not("git_commit", "is", null).neq("eas_build_id", event.easBuildId).neq("git_commit", event.gitCommit)
    .order("finished_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  const base = (before.data as { git_commit?: string } | null)?.git_commit ?? null;
  const { changes, note } = await changesBetween(base, event.gitCommit);
  const dirtyNote = event.dirty ? "Built with changes that weren't committed yet, so this list may miss some." : null;
  await db().from("app_releases").update({ previous_commit: base, changes, changes_note: [note, dirtyNote].filter(Boolean).join(" ") || null })
    .eq("id", (saved.data as { id: string }).id);
  return { ok: true };
}

export type ReleaseRow = {
  id: string; platform: "ios" | "android"; version: string | null; buildNumber: string | null; profile: string | null; status: string;
  gitCommit: string | null; previousCommit: string | null; dirty: boolean; buildUrl: string | null; finishedAt: string | null; createdAt: string;
  changes: Change[]; changesNote: string | null; highlightTitle: string | null; highlights: string[];
};
type DbRow = { id: string; platform: "ios" | "android"; version: string | null; build_number: string | null; profile: string | null; status: string;
  git_commit: string | null; previous_commit: string | null; dirty: boolean; build_url: string | null; finished_at: string | null; created_at: string;
  changes: Change[] | null; changes_note: string | null; highlight_title: string | null; highlights: string[] | null };
const toRow = (r: DbRow): ReleaseRow => ({ id: r.id, platform: r.platform, version: r.version, buildNumber: r.build_number, profile: r.profile, status: r.status,
  gitCommit: r.git_commit, previousCommit: r.previous_commit, dirty: r.dirty, buildUrl: r.build_url, finishedAt: r.finished_at, createdAt: r.created_at,
  changes: r.changes ?? [], changesNote: r.changes_note, highlightTitle: r.highlight_title, highlights: r.highlights ?? [] });

/** Every build, newest first (null = the table isn't there yet). */
export async function listReleases(): Promise<ReleaseRow[] | null> {
  const { data, error } = await db().from("app_releases").select("*").order("finished_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(200);
  return error ? null : ((data ?? []) as DbRow[]).map(toRow);
}

/** HQ saves what players see for one build. */
export async function saveHighlights(id: string, title: string | null, lines: string[]): Promise<boolean> {
  const { error } = await db().from("app_releases").update({ highlight_title: title, highlights: lines, updated_at: new Date().toISOString() }).eq("id", id);
  return !error;
}

/** The highlights for the build a phone is running (null = none picked, or not found). */
export async function whatsNewFor(platform: "ios" | "android", buildNumber: string): Promise<{ id: string; title: string; lines: string[] } | null> {
  const { data, error } = await db().from("app_releases").select("id, highlight_title, highlights").eq("platform", platform).eq("build_number", buildNumber)
    .eq("status", "finished").order("finished_at", { ascending: false }).limit(1).maybeSingle();
  const row = data as { id: string; highlight_title: string | null; highlights: string[] | null } | null;
  if (error || !row || !row.highlight_title || !row.highlights?.length) return null;
  return { id: row.id, title: row.highlight_title, lines: row.highlights };
}
