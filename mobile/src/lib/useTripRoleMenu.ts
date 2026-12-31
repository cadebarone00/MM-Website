import { useEffect, useState } from "react";
import * as Crypto from "expo-crypto";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { acceptedMembers } from "@/lib/platform/golfTripMembers";
import { draftBoardFor, type TeamDraftResponse } from "@/lib/platform/teamDraftPicks";
import { teamsAreSaved } from "@/lib/platform/teamsSaved";
import { teamDraftTeamCount } from "@/lib/platform/teamDraft";
import type { HoldAction } from "~/components/HoldMenu.tsx";
import { showToast } from "~/components/Toast.tsx";
import { apiRaw } from "./api.ts";
import { captainPatch, tripRoleOptions, type RoleAction } from "./tripRoleOptions.ts";

/**
 * Trip Home press-and-hold (spec "Trip roles from press-and-hold on Trip Home", 2026-12-13): the Assign / Remove Captain,
 * Co-captain and Co-Organizer items for a player, by the same rules as Trip Settings → Players (lib/tripRoleOptions.ts).
 * Returns the menu items for a player's trip name; nothing for people with no say (most players).
 */
export function useTripRoleMenu({ trip, values, viewer, coCaptains, onChanged }: {
  trip: SavedGolfTrip | null; values: Record<string, unknown> | null;
  viewer: { profileId: string; isOrganizer: boolean; isOwner?: boolean } | null;
  coCaptains: { team: number; profileId: string }[]; onChanged: () => void;
}): (name: string, withCaptains?: boolean) => HoldAction[] {
  const tripId = trip?.trip.id ?? null;
  const [coOrganizers, setCoOrganizers] = useState<string[] | null>(null);
  const [draftRoom, setDraftRoom] = useState<TeamDraftResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const drafting = values?.teamSelection === "Draft";
  const loadCoOrganizers = () => { if (tripId) void apiRaw<{ memberIds?: string[] }>(`/api/app/golf-trips/${tripId}/co-organizers`).then(r => setCoOrganizers(r.status === 200 ? r.body?.memberIds ?? [] : null)).catch(() => {}); };
  useEffect(loadCoOrganizers, [tripId]);
  useEffect(() => {
    if (!tripId || !drafting) { setDraftRoom(null); return; }
    let active = true;
    void apiRaw<TeamDraftResponse>(`/api/golf-trips/${tripId}/team-draft`).then(r => { if (active && r.status === 200 && r.body?.draft) setDraftRoom(r.body); }).catch(() => {});
    return () => { active = false; };
  }, [tripId, drafting]);

  if (!trip || !values || !viewer || !tripId) return () => [];
  const captains = values.draftCaptains && typeof values.draftCaptains === "object" && !Array.isArray(values.draftCaptains) ? values.draftCaptains as Record<string, string> : {};
  // Most players have no say: skip the work unless you're the organizer or a captain.
  if (!viewer.isOrganizer && !Object.values(captains).includes(viewer.profileId)) return () => [];

  const joined = acceptedMembers(trip.members);
  const teamNames = Array.isArray(values.teamNames) ? values.teamNames : [];
  const teamName = (i: number) => typeof teamNames[i] === "string" && teamNames[i].trim() ? teamNames[i].trim() : `Team ${String.fromCharCode(65 + i)}`;
  const teamType = (values.localCompetitionType as { team?: string } | undefined)?.team ?? null;
  const teamCount = teamType ? Math.max(2, teamDraftTeamCount(teamType, Number(values.playerTotal) || joined.length)) : 0;
  const submitted = Array.isArray(values.submittedTeams) ? values.submittedTeams as number[][] : [];
  const draftRunning = drafting && !!draftRoom?.draft.startedAt && !draftRoom.draft.completedAt;
  const board = draftRunning && draftRoom ? draftBoardFor(draftRoom.members, Object.fromEntries(draftRoom.captains.flatMap((id, i) => id ? [[String(i), id]] : [])), draftRoom.settings, draftRoom.draft.picks) : null;
  const onTeam = (profileId: string, team: number) => draftRunning ? !!board?.teams[team]?.includes(profileId) : !!submitted[team]?.some(i => joined[i]?.profileId === profileId);

  const run = async (action: RoleAction, member: SavedGolfTrip["members"][number]) => {
    if (busy) return;
    setBusy(true);
    let error: string | null = null;
    try {
      if (action.kind === "captain") error = await saveCaptain(tripId, action.team, member.profileId!);
      else {
        const r = action.kind === "coCaptain"
          ? await apiRaw<{ ok?: boolean; error?: string }>(`/api/app/golf-trips/${tripId}/co-captains`, { method: "POST", body: { team: action.team, profileId: action.assign ? member.profileId : null } })
          : await apiRaw<{ ok?: boolean; error?: string }>(`/api/app/golf-trips/${tripId}/co-organizers`, { method: "POST", body: { memberId: member.id, enabled: action.assign } });
        if (!(r.status >= 200 && r.status < 300 && r.body?.ok)) error = r.status === 0 ? "You're offline. Try again." : r.body?.error ?? `Could not update ${action.kind === "coCaptain" ? "co-captain" : "co-organizer"}.`;
      }
    } finally { setBusy(false); }
    if (error) { showToast(`Couldn't change that. ${error}`); return; }
    if (action.kind === "coOrganizer") loadCoOrganizers();
    onChanged();
  };

  // `withCaptains` false (Trip Home, owner 2026-12-31): Captain / Co-captain are set in Trip Settings → Team Selection only.
  return (name: string, withCaptains = true) => {
    const member = joined.find(m => m.displayName === name);
    if (!member) return [];
    return tripRoleOptions({
      viewer, member: { id: member.id, profileId: member.profileId, isOrganizer: member.role === "organizer", unaccepted: false },
      captains, coCaptains, coOrganizers, teamCount, teamName, teamsSaved: teamsAreSaved(values), onTeam,
      players: joined.flatMap(p => p.profileId ? [p.profileId] : []),
      draft: { locked: drafting && (!draftRoom || draftRunning), before: drafting && !!draftRoom && !draftRoom.draft.startedAt },
    }).flatMap((option): HoldAction[] => {
      const action = option.action;
      if (!action) return []; // notes ("once the teams are locked") stay in Trip Settings
      if (!withCaptains && action.kind !== "coOrganizer") return [];
      const icon = action.kind === "coOrganizer" ? (action.assign ? "person.badge.plus" : "person.badge.minus") : action.assign ? "star" : "star.slash";
      return [{ label: option.label, icon, destructive: !action.assign, onPress: () => void run(action, member) }];
    });
  };
}

/** Captain save, the same way Trip Settings saves: read the latest settings, change only `draftCaptains`, save with that revision. */
async function saveCaptain(tripId: string, team: number, profileId: string): Promise<string | null> {
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
  const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number; error?: string }>(path);
  if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) return latest.status === 0 ? "You're offline. Try again." : latest.body?.error ?? "Couldn't load the trip's settings.";
  const next = { ...latest.body.values, ...captainPatch(latest.body.values, team, profileId) };
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values: next, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
  if (reply.status === 200 && reply.body?.ok) return null;
  return reply.status === 409 ? "Settings changed on another device. Try again." : reply.body?.error ?? "Could not update captain. Try again.";
}
