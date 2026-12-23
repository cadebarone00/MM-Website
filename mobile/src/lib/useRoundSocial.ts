import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SIGNED_OUT_SOCIAL, type RoundSocial, type SocialAction, type SocialList, type SocialPerson } from "@/lib/platform/roundSocial";
import { checkEveryMs, liveTalkChannel } from "@/lib/platform/liveSignals";
import { showToast } from "~/components/Toast.tsx";
import { apiRaw } from "./api.ts";
import { useCheckWhileOpen, useLiveSignal } from "./liveSignal.ts";
import { POLL_MS } from "./useLiveRound.ts";

/**
 * Like + Follow Round on one golfer's round (round sheet top bar, docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md).
 * `social`: null = loading / no key; "off" = not switched on yet (503) or not allowed (403): the bar shows Share only.
 * Taps show at once and are put back with a toast if the server says no. Reloads on the same signal + slow check as reactions.
 */
export type RoundSocialControls = {
  social: RoundSocial | "off" | null;
  toggleLike: () => void;
  toggleFollow: () => void;
  people: (list: SocialList) => Promise<SocialPerson[] | null>;
  removeMe: () => void;
};
type Wire = { ok?: boolean; data?: unknown; error?: string };

export function useRoundSocial(profileId: string, key: string | null): RoundSocialControls {
  const [social, setSocial] = useState<RoundSocial | "off" | null>(null);
  const base = `/api/app/live-rounds/${encodeURIComponent(profileId)}/social`;
  const identity = `${profileId}:${key ?? ""}`;
  const keyRef = useRef(identity);
  keyRef.current = identity;

  const load = useCallback(async () => {
    if (!key || !profileId) return;
    const r = await apiRaw<Wire>(`${base}?key=${encodeURIComponent(key)}`);
    if (keyRef.current !== identity) return;
    if (r.status === 200 && r.body?.ok) setSocial(r.body.data as RoundSocial);
    else if (r.status === 401) setSocial(SIGNED_OUT_SOCIAL);
    else if (r.status === 403 || r.status === 503) setSocial("off");
  }, [base, key, profileId, identity]);

  useEffect(() => { setSocial(null); void load(); }, [identity]); // eslint-disable-line react-hooks/exhaustive-deps
  const signalled = useLiveSignal(useMemo(() => key ? { channel: liveTalkChannel(profileId), event: "talk" as const } : null, [key, profileId]), () => void load());
  useCheckWhileOpen(load, checkEveryMs(signalled, POLL_MS), key !== null);

  const send = useCallback(async (action: SocialAction, before: RoundSocial) => {
    const r = await apiRaw<Wire>(base, { method: "POST", body: { key, action } });
    if (keyRef.current !== identity) return;
    if (r.status === 200 && r.body?.ok) { setSocial(r.body.data as RoundSocial); return; }
    setSocial(before);
    showToast(r.status === 401 ? r.body?.error || (action.endsWith("like") ? "Create an account to like." : "Create an account to follow.") : r.body?.error || "Couldn't save that. Try again.");
  }, [base, key, identity]);

  const act = useCallback((action: SocialAction) => {
    if (!social || social === "off") return;
    if (!social.signedIn) { showToast(action.endsWith("like") ? "Create an account to like." : "Create an account to follow."); return; }
    const next: RoundSocial = action === "like" || action === "unlike"
      ? { ...social, liked: action === "like", likes: Math.max(0, social.likes + (action === "like" ? 1 : -1)) }
      : { ...social, following: action === "follow", follows: Math.max(0, social.follows + (action === "follow" ? 1 : -1)) };
    setSocial(next);
    void send(action, social);
  }, [social, send]);

  const toggleLike = useCallback(() => {
    if (social && social !== "off") act(social.liked ? "unlike" : "like");
  }, [social, act]);
  const toggleFollow = useCallback(() => {
    if (social && social !== "off") act(social.following ? "unfollow" : "follow");
  }, [social, act]);
  const removeMe = useCallback(() => act("unfollow"), [act]);

  const people = useCallback(async (list: SocialList) => {
    if (!key) return null;
    const r = await apiRaw<Wire>(`${base}?key=${encodeURIComponent(key)}&list=${list}`);
    return r.status === 200 && r.body?.ok ? r.body.data as SocialPerson[] : null;
  }, [base, key]);

  return { social, toggleLike, toggleFollow, people, removeMe };
}
