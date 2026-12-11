import "server-only";
import { loadMyProfile, type MyProfilePage } from "./myProfileServer";
import { getCurrentProfile } from "./currentProfile";
import { friendCount } from "./friendsServer";
import { getMyProfileForm } from "./profileEditServer";
import { myPhotoPath, profilePhotoUrl } from "./profilePhoto";
import { getMyRoundsVisibility } from "@/lib/platform/playerRoundsServer";
import { watchPlayer } from "@/lib/platform/liveRoundsServer";
import { FINAL_MINUTES } from "@/lib/platform/liveRounds";
import type { LiveRoundDay } from "@/lib/platform/liveRoundDay";
import { getMyPreferences } from "./preferencesServer";
import type { Preferences } from "./preferences";
import { myOrganizerOffers } from "@/lib/account/accountDeletion";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRibbonSampleEnabled } from "@/lib/content/ribbonSample";
import { canPublish, postCounts } from "@/lib/content/ribbon";
import { contentViewer, loadItems, loadTeam } from "@/lib/content/ribbonServer";
import { sampleContentTeam, sampleRibbonItems } from "@/lib/content/ribbonSample";
import { myFriendRequests, listFriends, listFriendsOf, friendshipWith, type FriendRequest, type FriendListItem, type FriendOfItem, type Relation } from "./friendRequestsServer";
import { loadProfileReadModel, profileIdForUsername } from "./profileReadModelServer";
import type { ProfileReadModel } from "./profileReadModel";
import { friendRoundSummary } from "./friendRoundSummary";
import { deletionPreview } from "@/lib/account/accountDeletion";
import type { ContentTeam } from "@/components/settings/ContentTeam";
import type { DeletionPreviewData } from "@/components/settings/DeleteAccountFlow";
import type { OrganizerOfferItem } from "@/components/settings/OrganizerOffers";
import type { EditProfileInitial } from "@/components/profile/EditProfileScreen";

/**
 * Profile, Edit profile and Settings for whoever is signed in — shared by the website's pages (app/profile,
 * app/profile/edit, app/settings) and the iPhone / Android app's data route (/api/app/profile), so both show the same
 * thing. Plain data only, so it can be sent to the app as JSON.
 */
export async function loadMyProfileScreen(): Promise<{ page: MyProfilePage; friends: number | null }> {
  const page = await loadMyProfile();
  if (page.status !== "ok") return { page, friends: null };
  const current = await getCurrentProfile();
  const friends = current.status === "ok" ? await friendCount(current.profile.profileId).catch(() => null) : null;
  return { page, friends };
}

/** Edit profile (Instagram-style, 2026-11-13): the form plus the photo and the Private profile setting. */
export type EditProfileData = { status: "signed-out" } | { status: "no-profile" } | { status: "ok"; form: EditProfileInitial };
export async function loadEditProfile(): Promise<EditProfileData> {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return { status: "signed-out" };
  if (current.status !== "ok") return { status: "no-profile" };
  const profileId = current.profile.profileId;
  const [form, photo, privacy] = await Promise.all([getMyProfileForm(profileId), myPhotoPath(profileId), getMyRoundsVisibility(profileId)]);
  if (!form) return { status: "no-profile" };
  return { status: "ok", form: { ...form, photoUrl: profilePhotoUrl(photo.path), photoAvailable: photo.installed, visibility: privacy.status === "ok" ? privacy.visibility : null } };
}

/** Settings (redo 2026-11-19): Account, Notifications, Golf preferences, Appearance, Organizer, Help & legal. Profile
 *  things (photo, name, bio, Private profile) are in Edit profile, not here. `preferences` null = the SQL isn't run yet. */
export interface SettingsData {
  signedIn: boolean;
  email: string | null;
  /** My display name (the app's Play setup shows it instead of "You"). */
  name?: string | null;
  preferences: Preferences | null;
  contentAdmin: boolean;
  offers: OrganizerOfferItem[];
}
export async function loadSettings(): Promise<SettingsData> {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  const current = await getCurrentProfile();
  const ok = current.status === "ok" ? current.profile : null;
  const [preferences, viewer, offers] = await Promise.all([
    ok ? getMyPreferences(ok.profileId) : null,
    isRibbonSampleEnabled() ? null : contentViewer(),
    ok ? myOrganizerOffers(ok.profileId) : [],
  ]);
  return {
    signedIn: Boolean(user), email: user?.email ?? null, name: ok?.displayName ?? null, preferences,
    contentAdmin: isRibbonSampleEnabled() || (viewer ? canPublish(viewer) : false),
    offers: offers.filter((offer) => !offer.declined),
  };
}

// ---------------------------------------------------------------- Find golfers, Friends, someone's profile, Delete account, Content team

export type FindGolfersData = { status: "signed-out" } | { status: "ok"; incoming: FriendRequest[]; setupMessage: string | null };
export async function loadFindGolfers(): Promise<FindGolfersData> {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return { status: "signed-out" };
  const requests = await myFriendRequests(current.profile.profileId);
  return { status: "ok", incoming: requests.ok ? requests.value.incoming : [], setupMessage: requests.ok ? null : requests.message };
}

export type FriendsData = { status: "signed-out" } | { status: "ok"; friends: (FriendListItem & { lastPlayed: string | null; lastToPar: number | null; lastStrokes: number | null; lastCourse: string | null; handicap: number | null })[] };
export async function loadFriends(): Promise<FriendsData> {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return { status: "signed-out" };
  const friends = await listFriends(current.profile.profileId).catch(() => []);
  const enriched: Extract<FriendsData, { status: "ok" }>["friends"] = [];
  for (let i = 0; i < friends.length; i += 5) {
    enriched.push(...await Promise.all(friends.slice(i, i + 5).map(async (friend) => {
      const profile = await loadProfileReadModel(current.profile.profileId, friend.id).catch(() => null);
      const summary = friendRoundSummary(profile?.rounds.status === "ok" ? profile.rounds.value : []);
      return { ...friend, ...summary, handicap: profile?.modernStats?.handicapIndex ?? null };
    })));
  }
  return { status: "ok", friends: enriched };
}

/** Someone else's profile by username. "self" = it's the viewer's own (the page shows /profile instead). */
export type PublicProfileData = { status: "not-found" } | { status: "self" }
  | { status: "ok"; profile: ProfileReadModel; friends: number | null; friendship?: { profileId: string; relation: Relation; tripMate: boolean };
    /** In a round right now and I may watch it (friends live rounds spec 6d). */ liveNow?: boolean;
    /** Their round today, for red LIVE / gold FINAL until midnight (spec 2026-12-07 live final day status). */
    liveDay?: { status: "live" | "final"; finishedAt: string | null; day?: LiveRoundDay } };
export async function loadPublicProfile(username: string): Promise<PublicProfileData> {
  const subjectId = await profileIdForUsername(username);
  if (!subjectId) return { status: "not-found" };
  const current = await getCurrentProfile();
  const viewerId = current.status === "ok" ? current.profile.profileId : null;
  if (viewerId === subjectId) return { status: "self" };
  const profile = await loadProfileReadModel(viewerId, subjectId);
  if (!profile) return { status: "not-found" };
  const friends = await friendCount(subjectId).catch(() => null);
  // Signed in: the friend button in the corner shows (and switches) where we stand.
  const friendship = viewerId ? { profileId: subjectId, ...await friendshipWith(viewerId, subjectId).catch(() => ({ relation: "none" as const, tripMate: false })) } : undefined;
  const watch = viewerId ? await watchPlayer(viewerId, subjectId, new Date(), { wholeDay: true }).catch(() => ({ status: "not-live" as const })) : { status: "not-live" as const };
  const round = watch.status === "live" ? watch.round : null;
  // liveNow keeps its old meaning for older app builds: playing, or finished in the last hour.
  const liveNow = !!round && (!round.finishedAt || Date.now() - new Date(round.finishedAt).getTime() < FINAL_MINUTES * 60_000);
  // liveDay: the photo's red LIVE / gold FINAL for the rest of the day (the phone checks "today" against its own clock).
  const liveDay = round ? { status: round.status, finishedAt: round.finishedAt, day: round.day } : undefined;
  return { status: "ok", profile, friends, friendship, liveNow, liveDay };
}

/**
 * Someone's Friends list (/profile/<username>/friends). Only a Public profile's list is read: a Private one (or one the
 * viewer can't see) gives "private" and no names. Your own username gives "self" (your list is Search → Friends).
 */
export type UserFriendsData = { status: "not-found" } | { status: "self" } | { status: "private"; username: string }
  | { status: "ok"; username: string; signedIn: boolean; friends: FriendOfItem[] };
export async function loadUserFriends(username: string): Promise<UserFriendsData> {
  const subjectId = await profileIdForUsername(username);
  if (!subjectId) return { status: "not-found" };
  const current = await getCurrentProfile();
  const viewerId = current.status === "ok" ? current.profile.profileId : null;
  if (viewerId === subjectId) return { status: "self" };
  const profile = await loadProfileReadModel(viewerId, subjectId);
  if (!profile) return { status: "not-found" };
  if (profile.access === "private") return { status: "private", username: profile.identity.username };
  return { status: "ok", username: profile.identity.username, signedIn: viewerId !== null, friends: await listFriendsOf(subjectId, viewerId).catch(() => []) };
}

export type DeleteAccountData = { status: "signed-out" } | { status: "ok"; preview: DeletionPreviewData | null };
export async function loadDeleteAccount(): Promise<DeleteAccountData> {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return { status: "signed-out" };
  return { status: "ok", preview: await deletionPreview(current.account.id) as DeletionPreviewData | null };
}

/** Settings → Content team (Content Admins only; the sample team in sample mode). */
export type ContentTeamData = { status: "not-allowed" } | { status: "ok"; members: Parameters<typeof ContentTeam>[0]["initial"]; sample: boolean };
export async function loadContentTeam(): Promise<ContentTeamData> {
  const sample = isRibbonSampleEnabled();
  const viewer = sample ? null : await contentViewer();
  if (viewer && !canPublish(viewer)) return { status: "not-allowed" };
  const items = viewer ? await loadItems(viewer) : sampleRibbonItems();
  const members = viewer ? await loadTeam(items) : sampleContentTeam().map((member) => ({ ...member, counts: postCounts(items, member.profileId) }));
  return { status: "ok", members, sample };
}
