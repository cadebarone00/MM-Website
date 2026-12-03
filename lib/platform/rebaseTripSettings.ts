/** Preserve staged map edits while merging an immediate save into the same setting. */
export function rebaseTripSetting(staged: unknown, before: unknown, after: unknown): unknown {
  const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v) && !("$set" in v);
  if (!isMap(staged) || (before !== undefined && !isMap(before)) || !isMap(after)) return staged;
  const base = isMap(before) ? before : {};
  const rebased = { ...after };
  for (const entry of new Set([...Object.keys(base), ...Object.keys(staged)])) {
    if (JSON.stringify(base[entry]) !== JSON.stringify(staged[entry])) {
      if (entry in staged) rebased[entry] = staged[entry]; else delete rebased[entry];
    }
  }
  return rebased;
}
