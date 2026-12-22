/**
 * "What's new" after an update (owner 2026-12-21): every app build is saved in HQ → Releases automatically, where the
 * owner picks up to 5 lines for players (supabase/app_releases.sql, /api/app/whats-new). The first open on a new build
 * asks the server; if lines were picked, they show once, full screen. A brand-new install never sees them.
 * Pure, unit-tested; WhatsNewGate.tsx shows it.
 */

export type WhatsNew = { id: string; title: string; lines: string[] };

/**
 * Before asking the server. `build` = this phone's build number; `seen` = the build it last showed notes for (or
 * started on); null = never opened before. `ask` = look the build up; `remember` = store this now (new install).
 */
export function whatsNewStep(build: string | null, seen: string | null): { ask: boolean; remember: string | null } {
  if (!build) return { ask: false, remember: null };
  if (seen === null) return { ask: false, remember: build }; // a new install: nothing is "new" to them
  return { ask: seen !== build, remember: null };
}

/** After the server answers: show it (and remember the build) only when lines were picked; otherwise ask again next open, in case they're added later. */
export const whatsNewToShow = (answer: WhatsNew | null | undefined): WhatsNew | null =>
  answer && answer.title && answer.lines.some((l) => l.trim()) ? { ...answer, lines: answer.lines.map((l) => l.trim()).filter(Boolean) } : null;

/** The words under the title: one line per change. */
export const whatsNewBody = (note: Pick<WhatsNew, "lines">) => note.lines.join("\n");
