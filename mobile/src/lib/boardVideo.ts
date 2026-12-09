/**
 * The board video's rules (project_specs.md "Maroon Masters board video", owner 2026-12-08). Pure: the player component,
 * the real Play tab and the Leaderboard Sim all read from here.
 *
 * - First time (auto-play): Pause and Stop stay locked until `lockSeconds` have played.
 * - Not playing: ▶ Play Video. Playing: ⏸ Pause + ■ Stop. Paused: ▶ Resume + ■ Stop. Sound works the whole time.
 */
export type VideoPhase = "idle" | "playing" | "paused";
export type VideoButton = "play" | "pause" | "resume" | "stop";

/** Seconds until Pause / Stop unlock; 0 = unlocked. Only the first (automatic) play is ever locked. */
export function lockLeft(firstPlay: boolean, playedSeconds: number, lockSeconds: number): number {
  if (!firstPlay || !(lockSeconds > 0)) return 0;
  const played = Number.isFinite(playedSeconds) && playedSeconds > 0 ? playedSeconds : 0;
  return Math.max(0, Math.ceil(lockSeconds - played));
}

/** 102 → "1:42". */
export function countdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The buttons above the board for each phase (sound control is separate and always there while a video is on screen). */
export function videoButtons(phase: VideoPhase): VideoButton[] {
  if (phase === "playing") return ["pause", "stop"];
  if (phase === "paused") return ["resume", "stop"];
  return ["play"];
}

/** Sound settings remembered on the phone; bad / missing saves fall back to sound on at half volume. */
export type VideoSound = { muted: boolean; volume: number };
export const DEFAULT_SOUND: VideoSound = { muted: false, volume: 0.5 };

export function soundFromSaved(raw: string | null): VideoSound {
  if (!raw) return DEFAULT_SOUND;
  try {
    const value = JSON.parse(raw) as Partial<VideoSound>;
    const volume = typeof value.volume === "number" && Number.isFinite(value.volume) ? Math.min(1, Math.max(0, value.volume)) : DEFAULT_SOUND.volume;
    return { muted: value.muted === true, volume };
  } catch {
    return DEFAULT_SOUND;
  }
}

/** The phone keys: sound is shared by every board video; "already auto-played" is per account + video. */
export const SOUND_KEY = "boardVideo.sound";
export const seenKey = (key: string) => `boardVideo.seen.${key}`;
