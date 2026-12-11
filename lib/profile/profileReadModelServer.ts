import { profilePhotoUrl } from "./profilePhoto";
import { privateRoundIds } from "@/lib/platform/roundPostsServer";
import { getProfileLinks } from "./profileEditServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getPlayerSlug } from "@/lib/data/players";
import { getCatalogTournament, getSeasonCatalog } from "@/lib/data/seasonCatalog";
import { getPlayerScorecard } from "@/lib/data";
import { getHandicapSummaryForPlayer } from "@/lib/handicap/data";
import { getArchivedHandicapRounds, getScorecardsForTournament, getShotVideoUrls } from "@/lib/data/archivedScorecards";
import { combinedHandicapIndexes } from "@/lib/handicap/archiveIndex";
import { legacyAdapterFor } from "@/lib/platform/legacyTournaments";
import { profileHistoryFromJson } from "@/lib/platform/playerRoundsRows";
import type { ProfileId } from "./profileIdentity";
import { legacyMaroonYears } from "./myProfile";
import { areFriends } from "./friendsServer";
import { assembleProfileReadModel, type LegacyMaroonProfile, type ProfileReadModel, type ProfileSources, type ProfileSubjectRow } from "./profileReadModel";

/**
 * The profile read model's Supabase side (lib/profile/profileReadModel.ts). Server only — never import this from a
 * client component. The viewer id must come from the session (getCurrentProfile), never from the request; the subject
 * is whose profile is being shown. Every read uses the service-role key and the functions below decide what the viewer
 * gets; a read that fails leaves its section "unavailable" instead of breaking the page.
 */

const SUBJECT_COLUMNS = "id, display_name, username, created_at, player_slug";

async function subject(subjectId: ProfileId): Promise<ProfileSubjectRow | null> {
  const db = createSupabaseServiceRoleClient();
  // bio comes with profile_v1.sql, rounds_visibility with player_rounds.sql and avatar_path with profile_photos.sql;
  // until they're run, read without them.
  let data: unknown = null;
  for (const columns of [`${SUBJECT_COLUMNS}, rounds_visibility, bio, avatar_path`, `${SUBJECT_COLUMNS}, rounds_visibility, bio`, `${SUBJECT_COLUMNS}, rounds_visibility`, SUBJECT_COLUMNS]) {
    const reply = await db.from("profiles").select(columns).eq("id", subjectId).maybeSingle();
    if (!reply.error) { data = reply.data; break; }
  }
  if (!data) return null;
  const row = data as Record<string, unknown>;
  const text = (v: unknown) => typeof v === "string" ? v : "";
  return {
    id: text(row.id), displayName: text(row.display_name), username: text(row.username), createdAt: text(row.created_at) || null,
    legacyMaroonPlayerSlug: text(row.player_slug) || null, roundsVisibility: row.rounds_visibility === "public" ? "public" : "private",
    bio: text(row.bio) || null, avatarUrl: profilePhotoUrl(text(row.avatar_path) || null),
    // buildProfileReadModel drops them for someone else's Private profile.
    links: await getProfileLinks(subjectId) ?? [],
  };
}

async function rpc(fn: string, args: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc(fn, args);
  if (error) {
    console.error(`${fn} failed:`, error.message);
    return null;
  }
  return data;
}

/**
 * LEGACY HISTORY: original Maroon golf data found through the old player slot (archived years with their team,
 * handicap history, latest scorecard). Read-only; only ever called for a profile that has a slug. The old profile
 * (name, bio, photo, player details) is retired and never read. "public" (someone else viewing a Public profile) is
 * the archive years only.
 */
async function legacy(playerSlug: string, detail: "full" | "public"): Promise<LegacyMaroonProfile> {
  const full = detail === "full";
  const [handicap, latestScorecard] = await Promise.all([
    !full ? null : Promise.all([getHandicapSummaryForPlayer(playerSlug), getArchivedHandicapRounds(playerSlug)])
      .then(([summary, archivedRounds]) => ({ summary: { ...summary, ...combinedHandicapIndexes(summary.rounds, archivedRounds) }, archivedRounds }))
      .catch(() => { console.error("Profile round history could not be loaded."); return null; }),
    !full ? null : latestLegacyScorecard(playerSlug).catch(() => { console.error("Profile player page could not be loaded."); return null; }),
  ]);
  return { playerSlug, years: legacyMaroonYears(playerSlug), handicap, latestScorecard };
}

/** The newest Maroon edition this player has a scorecard in. */
async function latestLegacyScorecard(playerSlug: string): Promise<LegacyMaroonProfile["latestScorecard"]> {
  const catalog = await getSeasonCatalog("teams");
  const editions = [catalog.nextTournament, ...catalog.pastTournaments].sort((a, b) => b.year - a.year);
  for (const candidate of editions) {
    const edition = await getCatalogTournament(candidate.slug);
    if (!edition) continue;
    const team = edition.roster.maroon.some((name) => getPlayerSlug(name) === playerSlug) ? "maroon"
      : edition.roster.white.some((name) => getPlayerSlug(name) === playerSlug) ? "white" : null;
    if (!team) continue;
    const tournament = { ...edition, scorecards: await getScorecardsForTournament(edition) };
    const scorecard = getPlayerScorecard(tournament, playerSlug);
    if (!scorecard?.rounds.length) continue;
    const shotVideos = Object.fromEntries(await Promise.all(scorecard.rounds.map(async (round) =>
      [round.round, await getShotVideoUrls(edition.slug, playerSlug, round.round)] as const)));
    return { tournament, scorecard, team, shotVideos };
  }
  return null;
}

const SOURCES: ProfileSources = {
  subject,
  history: (viewerId, subjectId) => rpc("get_profile_history", { p_viewer: viewerId, p_subject: subjectId }),
  // Modern rounds plus historical rounds read through linked participants (supabase/historical_import.sql) — never
  // copies. Until historical_import.sql is run there are simply no historical rounds.
  rounds: async (viewerId, subjectId) => {
    const [data, historical] = await Promise.all([
      rpc("list_profile_rounds", { p_viewer: viewerId, p_owner: subjectId }),
      rpc("list_profile_historical_rounds", { p_viewer: viewerId, p_owner: subjectId }),
    ]);
    if (!Array.isArray(data)) return null;
    const linked = profileHistoryFromJson(Array.isArray(historical) ? historical : []);
    // The superseded legacy import (source 'legacy', DEV test data) holds copies of the same real rounds; once linked
    // history exists it is the record, so the old copies never show twice.
    // Private rounds (round posts, owner 2026-12-07): only the owner sees them.
    const hidden = viewerId === subjectId ? new Set<string>() : await privateRoundIds(subjectId).catch(() => null);
    if (!hidden) return null; // Never expose rounds when their privacy could not be verified.
    const own = profileHistoryFromJson(data).filter((round) => (!linked.length || round.source !== "legacy") && !hidden.has(round.id));
    return [...own, ...linked]
      .sort((a, b) => b.datePlayed.localeCompare(a.datePlayed) || a.id.localeCompare(b.id));
  },
  legacy,
  isLegacyTournament: (slug) => legacyAdapterFor(slug) !== null,
  isFriend: areFriends,
};

/** username → profile id (ignoring case), on the server only; null when there's no such profile. */
export async function profileIdForUsername(username: string): Promise<ProfileId | null> {
  const data = await rpc("profile_id_for_username", { p_username: username });
  return typeof data === "string" ? data : null;
}

/** The subject's profile as this viewer may see it, or null when the subject has no profile. */
export function loadProfileReadModel(viewerId: ProfileId | null, subjectId: ProfileId): Promise<ProfileReadModel | null> {
  return assembleProfileReadModel(viewerId, subjectId, SOURCES, new Date().toISOString().slice(0, 10));
}
