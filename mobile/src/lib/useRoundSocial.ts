import { useCallback, useEffect, useRef, useState } from "react";
import { SIGNED_OUT_SOCIAL, type RoundSocial, type SocialAction, type SocialList, type SocialPerson } from "@/lib/platform/roundSocial";
import { sentToast } from "@/lib/platform/roundSend";
import * as Haptics from "expo-haptics";
import { showToast } from "~/components/Toast.tsx";
import { apiRaw } from "./api.ts";
import { useCheckWhileOpen } from "./liveSignal.ts";
import { socialOrder } from "./roundSocialOrder.ts";

/** Counts don't need to be second-by-second (docs/architecture/scaling.md): on open, after my taps, then every 30s. */
export const SOCIAL_POLL_MS = 30_000;

/**
 * Like + Follow Round on one golfer's round (round sheet top bar, docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md).
 * `social`: null = loading / no key; "off" = not switched on yet (503) or not allowed (403): the bar shows Share only.
 * Taps show at once; a failure shows a toast and reloads the real state. Replies and refreshes that arrive out of order
 * are dropped (roundSocialOrder.ts).
 */
export type RoundSocialControls = {
  social: RoundSocial | "off" | null;
  toggleLike: () => void;
  toggleFollow: () => void;
  people: (list: SocialList) => Promise<SocialPerson[] | null>;
  removeMe: () => void;
  /** Send the round in Messages (the paper plane): true when it went to someone. */
  send: (to: string[]) => Promise<boolean>;
};
type Wire = { ok?: boolean; data?: unknown; error?: string };

export function useRoundSocial(profileId: string, key: string | null): RoundSocialControls {
  const [social, setSocial] = useState<RoundSocial | "off" | null>(null);
  const base = `/api/app/live-rounds/${encodeURIComponent(profileId)}/social`;
  const identity = `${profileId}:${key ?? ""}`;
  const keyRef = useRef(identity);
  keyRef.current = identity;
  const order = useRef(socialOrder()).current;

  const load = useCallback(async () => {
    if (!key || !profileId) return;
    const seen = order.loadStart();
    const r = await apiRaw<Wire>(`${base}?key=${encodeURIComponent(key)}`);
    if (keyRef.current !== identity || !order.loadFresh(seen)) return;
    if (r.status === 200 && r.body?.ok) setSocial(r.body.data as RoundSocial);
    else if (r.status === 401) setSocial(SIGNED_OUT_SOCIAL);
    else if (r.status === 403 || r.status === 503) setSocial("off");
  }, [base, key, profileId, identity, order]);

  useEffect(() => { setSocial(null); void load(); }, [identity]); // eslint-disable-line react-hooks/exhaustive-deps
  useCheckWhileOpen(load, SOCIAL_POLL_MS, key !== null);

  const send = useCallback(async (action: SocialAction) => {
    const mine = order.tap();
    const r = await apiRaw<Wire>(base, { method: "POST", body: { key, action } });
    order.done();
    if (keyRef.current !== identity) return;
    if (r.status === 200 && r.body?.ok) { if (order.replyFresh(mine)) setSocial(r.body.data as RoundSocial); return; }
    void load();
    showToast(r.status === 401 ? r.body?.error || (action.endsWith("like") ? "Create an account to like." : "Create an account to follow.") : r.body?.error || "Couldn't save that. Try again.");
  }, [base, key, identity, load, order]);

  const act = useCallback((action: SocialAction) => {
    if (!social || social === "off") return;
    if (!social.signedIn) { showToast(action.endsWith("like") ? "Create an account to like." : "Create an account to follow."); return; }
    const next: RoundSocial = action === "like" || action === "unlike"
      ? { ...social, liked: action === "like", likes: Math.max(0, social.likes + (action === "like" ? 1 : -1)) }
      : { ...social, following: action === "follow", follows: Math.max(0, social.follows + (action === "follow" ? 1 : -1)) };
    setSocial(next);
    void send(action);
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

  const sendRound = useCallback(async (to: string[]) => {
    if (!key || !to.length) return false;
    const mine = order.tap();
    const r = await apiRaw<Wire>(base, { method: "POST", body: { key, action: "send", to } });
    order.done();
    const data = r.body?.data as { sent: number; leftOut: number; social: RoundSocial } | undefined;
    if (r.status === 200 && r.body?.ok && data) {
      if (keyRef.current === identity && order.replyFresh(mine)) setSocial(data.social);
      if (data.sent) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      showToast(sentToast(data.sent, data.leftOut));
      return data.sent > 0;
    }
    showToast(r.body?.error || (r.status === 401 ? "Create an account to send." : "Couldn't send. Try again."));
    return false;
  }, [base, key, identity, order]);

  return { social, toggleLike, toggleFollow, people, removeMe, send: sendRound };
}
