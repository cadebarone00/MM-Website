/**
 * What one trip round's box shows besides round / date / course (owner 2026-12-16, project_specs.md "One round box
 * everywhere"): the tees, "rating / slope", and the comp word, which follows the trip (Team / Indi / Team & Indi), never the format.
 */
export type RoundBoxInfo = { tee: string | null; ratingSlope: string | null; comp: string | null };

const num = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

export function roundBoxInfo(values: Record<string, unknown>, key: string): RoundBoxInfo {
  const saved = (values.roundTees as Record<string, { tee?: unknown; rating?: unknown; slope?: unknown }> | undefined)?.[key];
  const picked = (values.pickedCourses as Record<string, { settings?: { tees?: unknown } }> | undefined)?.[key];
  const teeName = typeof saved?.tee === "string" && saved.tee ? saved.tee : typeof picked?.settings?.tees === "string" && picked.settings.tees ? picked.settings.tees : null;
  const rating = num(saved?.rating), slope = num(saved?.slope);
  const ratingSlope = [rating !== null ? rating.toFixed(1) : null, slope !== null ? String(slope) : null].filter(Boolean).join(" / ") || null;
  const types = (values.localCompetitionType ?? {}) as { team?: unknown; individual?: unknown };
  const kinds = [types.team ? "Team" : null, types.individual ? "Indi" : null].filter(Boolean);
  const out = (values.compRounds as Record<string, boolean> | undefined)?.[key] === false;
  return { tee: teeName, ratingSlope, comp: !kinds.length ? null : out ? "Not in comp" : kinds.join(" & ") };
}
