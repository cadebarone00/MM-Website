/**
 * What one trip round's box shows besides round / date / course (owner 2026-12-16, project_specs.md "One round box
 * everywhere"): the tees, "rating / slope", and the comp word, which follows the trip (Team / Indi / Team & Indi), never the format.
 */
export type RoundBoxInfo = { tee: string | null; ratingSlope: string | null; comp: string | null };

const num = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

/** One trip round's line on the player's round sheet (owner 2026-12-23), same as Play's: date, tee, yardage, rating, slope. */
export type RoundSheetTee = { date: string | null; tee: string | null; yards: number | null; rating: number | null; slope: number | null };

/** The sheet line for the round saved under `key` on `date` ("YYYY-MM-DD"): whatever Trip Settings saved for its tee. */
export function roundSheetTee(values: Record<string, unknown>, key: string, date: string | null): RoundSheetTee {
  const saved = (values.roundTees as Record<string, { rating?: unknown; slope?: unknown; yards?: unknown }> | undefined)?.[key];
  return { date: date || null, tee: roundBoxInfo(values, key).tee, yards: num(saved?.yards), rating: num(saved?.rating), slope: num(saved?.slope) };
}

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
