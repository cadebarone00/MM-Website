import type { SavedGolfTrip } from "./golfTripCreate";

/**
 * Golf Trip members as each viewer may see them. A member row is one profile's participation in the trip
 * (golf_trip_members.profile_id = the golfer; NULL while it's still an invitation). Applied on the server, before
 * anything reaches the page: the organizer and co-organizers (owner 2027-01-02: they can do everything the organizer
 * can) get invite emails (to manage invitations); everyone else gets only their own. Never hide emails in the screen instead.
 */
type Member = SavedGolfTrip["members"][number];

export function membersForViewer(members: Member[], viewerProfileId: string, coOrganizerIds: readonly string[] = []): Member[] {
  const isOrganizer = members.some((m) => m.profileId === viewerProfileId && (m.role === "organizer" || (m.invitationStatus === "accepted" && coOrganizerIds.includes(m.id))));
  return members.map((m) => isOrganizer || m.profileId === viewerProfileId ? m : { ...m, email: null });
}

export type MemberState = "organizer" | "accepted" | "pending" | "declined";

export function memberState(member: Pick<Member, "role" | "invitationStatus">): MemberState {
  if (member.role === "organizer") return "organizer";
  return member.invitationStatus === "accepted" ? "accepted" : member.invitationStatus === "declined" ? "declined" : "pending";
}

/** The trip's players: accepted members with a profile. Pending / declined invitations are never players. */
export const acceptedMembers = (members: Member[]) => members.filter((m) => m.profileId !== null && m.invitationStatus === "accepted");

/**
 * Whether a trip member's profile photo shows. On the trip: always, Private profiles too, like the profile page (owner
 * 2026-10-26: a Private profile still shows its photo). `viewerId` "" = someone outside the trip, watching by its share
 * link: only Public profiles.
 */
export const showsMemberPhoto = (viewerId: string, visibility: string | null): boolean => viewerId !== "" || visibility === "public";
