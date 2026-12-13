/** Pure reminder planning: schedule changes generate different claim keys so a rescheduled round can remind again. */
export type ScheduledPlayMember = { profileId: string; status: "invited" | "joined" | "declined" | "removed" };
export type ScheduledPlayReminder = { profileId: string; kind: "player" | "invite"; minutes: 30 | 5; key: string };
export function scheduledPlayReminders(lobbyId: string, hostId: string, teeAt: string, members: ScheduledPlayMember[], now: Date): ScheduledPlayReminder[] {
  const tee = Date.parse(teeAt), delta = tee - now.getTime();
  if (!Number.isFinite(tee) || !Number.isFinite(delta)) return [];
  // The scheduler runs every five minutes. Never announce 30 minutes when the tee time is farther away.
  const minutes: 30 | 5 | null = delta > 25 * 60_000 && delta <= 30 * 60_000 ? 30 : delta > 0 && delta <= 5 * 60_000 ? 5 : null;
  if (minutes === null) return [];
  const stamp = String(tee);
  const unique = new Map<string, "player" | "invite">();
  if (hostId) unique.set(hostId, "player");
  for (const member of members) {
    if (!member.profileId || member.profileId === hostId) continue;
    if (member.status === "joined") unique.set(member.profileId, "player");
    else if (member.status === "invited" && !unique.has(member.profileId)) unique.set(member.profileId, "invite");
  }
  return [...unique].map(([profileId, kind]) => ({ profileId, kind, minutes, key: `play-tee:${lobbyId}:${stamp}:${minutes}:${profileId}` }));
}
