/**
 * Predict notifications (owner 2026-12-21, project_specs.md "Predict notifications, round 2"): at most 3 a person an hour.
 * Extras are dropped, not queued. The hour is the UTC clock hour (simpler than a rolling hour). Each of the 3 places is a
 * claim key in push_reminders_sent, so two servers can't both use the same place. No server-only import, so tests load it;
 * the server passes its real `claim`.
 */
export const CAP_PER_HOUR = 3;

/** The claim keys for one person this hour: predict-cap:<profile>:<YYYY-MM-DDTHH>:<1..3>. */
export function capKeys(profileId: string, now: Date): string[] {
  const hour = now.toISOString().slice(0, 13);
  return Array.from({ length: CAP_PER_HOUR }, (_, i) => `predict-cap:${profileId}:${hour}:${i + 1}`);
}

/** The people still under the cap (each takes one of their places this hour); the rest are dropped. */
export async function underCap(profileIds: string[], claim: (key: string) => Promise<boolean>, now = new Date()): Promise<string[]> {
  const kept = await Promise.all([...new Set(profileIds)].map(async (id) => {
    for (const key of capKeys(id, now)) if (await claim(key)) return id;
    return null;
  }));
  return kept.filter((id): id is string => id !== null);
}
