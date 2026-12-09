import type { TripMod } from "./tripMods.ts";

/**
 * Board videos (project_specs.md "Maroon Masters board video", owner 2026-12-08): a trip Mod can come with a video that
 * plays on the Play tab's course video board for members of that trip. The file sits in a PRIVATE Supabase Storage
 * bucket; members get a short-lived link (scripts/upload-board-video.mjs makes the bucket + uploads).
 */
export type BoardVideo = {
  /** Stable name; a new id = a new video, so it auto-plays once again. */
  id: string;
  title: string;
  /** Path inside the board-videos bucket. */
  path: string;
  /** The first (automatic) play can't be paused or stopped for this long. */
  lockSeconds: number;
};

export const BOARD_VIDEO_BUCKET = "board-videos";
/** How long a member's link works (the app asks again each time the Play tab opens). */
export const BOARD_VIDEO_LINK_SECONDS = 6 * 60 * 60;

export const BOARD_VIDEOS: Readonly<Partial<Record<TripMod, BoardVideo>>> = {
  "maroon-masters": { id: "mm-2024-hype", title: "MM 2024 Hype", path: "maroon-masters/mm-2024-hype.mp4", lockSeconds: 120 },
};

/** The board video for the Mods of the trips someone is in (first match wins); null = normal board. */
export function boardVideoForMods(mods: readonly (TripMod | null)[], videos = BOARD_VIDEOS): BoardVideo | null {
  for (const mod of mods) {
    const video = mod ? videos[mod] : undefined;
    if (video) return video;
  }
  return null;
}

/** What the app gets: the link plus the per-account key that remembers "already auto-played". */
export type BoardVideoReply = { id: string; title: string; url: string; lockSeconds: number; seenKey: string } | null;

export function boardVideoReply(video: BoardVideo | null, url: string | null, profileId: string): BoardVideoReply {
  if (!video || !url) return null;
  return { id: video.id, title: video.title, url, lockSeconds: video.lockSeconds, seenKey: `${profileId}:${video.id}` };
}
