import * as Crypto from "expo-crypto";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { acceptedMembers } from "@/lib/platform/golfTripMembers";
import { lockTeamsPatch, moveToTeamPatch, teamOf, teamIdentityLockError } from "@/lib/platform/teamsSaved";
import { apiRaw } from "./api.ts";

/** Trip Home's team changes (owner 2026-12-20). Each reads the latest settings, changes only its part and saves with that revision. Null = saved, else why not. */
async function saveTeams(tripId: string, build: (latest: Record<string, unknown>) => Promise<Record<string, unknown> | string>): Promise<string | null> {
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
  const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number; error?: string }>(path);
  if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) return latest.status === 0 ? "You're offline. Try again." : latest.body?.error ?? "Couldn't load the teams. Try again.";
  const patch = await build(latest.body.values);
  if (typeof patch === "string") return patch;
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values: { ...latest.body.values, ...patch }, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
  if (reply.status === 200 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Try again." : reply.body?.error ?? (reply.status === 409 ? "The teams changed on another device. Try again." : "Couldn't save. Try again.");
}

/** Puts a joined player on a team, or takes them off theirs (`team` null). Their co-captain role goes with the old team. */
export async function placeOnTeam(trip: SavedGolfTrip, name: string, team: 0 | 1 | null, coCaptains: { team: number; profileId: string }[]): Promise<string | null> {
  const joined = acceptedMembers(trip.members);
  const spots = joined.flatMap((m, i) => m.displayName === name ? [i] : []);
  if (spots.length !== 1) return "Two players have this name. Use Team Settings.";
  const profileId = joined[spots[0]].profileId;
  const tripId = trip.trip.id;
  let dropCoCaptain: number | null = null;
  const error = await saveTeams(tripId, async (latest) => {
    const patch = moveToTeamPatch(latest, spots[0], team, profileId);
    if (!patch) return "The teams changed on another device. Try again.";
    // A co-captain goes when they leave the team, or when its captain does (the same rule as Team Settings).
    const from = teamOf(latest, spots[0]);
    if (from !== null && coCaptains.some((c) => c.team === from && (c.profileId === profileId || "draftCaptains" in patch))) dropCoCaptain = from;
    return patch;
  });
  if (!error && dropCoCaptain !== null) await apiRaw(`/api/app/golf-trips/${encodeURIComponent(tripId)}/co-captains`, { method: "POST", body: { team: dropCoCaptain, profileId: null } });
  return error;
}

/** Changes a team's name and / or color (#rrggbb); an empty name puts Team A / Team B back. */
export const editTeam = (tripId: string, team: 0 | 1, edit: { name?: string; color?: string }): Promise<string | null> => saveTeams(tripId, async (latest) => {
  const names = Array.isArray(latest.teamNames) ? latest.teamNames : [], colors = Array.isArray(latest.teamColors) ? latest.teamColors : [];
  const patch = {
    ...(edit.name !== undefined ? { teamNames: [0, 1].map((t) => t === team ? edit.name : typeof names[t] === "string" ? names[t] : "") } : {}),
    ...(edit.color ? { teamColors: [0, 1].map((t) => t === team ? edit.color : typeof colors[t] === "string" ? colors[t] : null) } : {}),
  };
  return teamIdentityLockError(latest, { ...latest, ...patch }) ?? patch;
});

/** Locks or unlocks the teams. Locking tells each player their team (the server sends it). */
export const lockTeams = (trip: SavedGolfTrip, lock: boolean): Promise<string | null> => saveTeams(trip.trip.id, async (latest) =>
  lockTeamsPatch(latest, acceptedMembers(trip.members), lock) ?? "The teams changed on another device. Try again.");
