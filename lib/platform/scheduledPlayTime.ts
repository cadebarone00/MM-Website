/** Convert a chosen local calendar day and clock time to a durable UTC instant.
 * Reject impossible dates and local times skipped by daylight-saving changes. */
export function scheduledPlayInstant(day: string, time: string): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const year = Number(d[1]), month = Number(d[2]), date = Number(d[3]);
  const hour = Number(t[1]), minute = Number(t[2]);
  if (year < 100 || month < 1 || month > 12 || date < 1 || date > 31 || hour > 23 || minute > 59) return null;
  const value = new Date(year, month - 1, date, hour, minute, 0, 0);
  if (value.getFullYear() !== year || value.getMonth() !== month - 1 || value.getDate() !== date || value.getHours() !== hour || value.getMinutes() !== minute) return null;
  return value.toISOString();
}

/** Now is explicit; invalid or past scheduled values cannot be saved as upcoming. */
export function scheduledPlayState(instant: string | null, now: number = Date.now()): "now" | "upcoming" | "invalid" {
  if (instant === null) return "now";
  const parsed = Date.parse(instant);
  return Number.isFinite(parsed) && parsed > now ? "upcoming" : "invalid";
}
