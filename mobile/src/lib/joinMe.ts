import { useEffect, useState } from "react";
import type { JoinMe } from "~/components/join/JoinInvitePage.tsx";
import type { MyProfileReply } from "~/lib/profileTypes.ts";
import { apiGet } from "~/lib/api.ts";

/** A handicap index as golfers write it: 8.4, or +2.1 for a plus handicap. */
export const handicapText = (h: number) => (h < 0 ? `+${Math.abs(h).toFixed(1)}` : h.toFixed(1));

/** My card's lines from my profile: name, photo, "Handicap 8.4" (or "No handicap yet"). */
export function joinMeFromProfile(reply: MyProfileReply | undefined): JoinMe | null {
  const page = reply?.page;
  if (page?.status !== "ok") return null;
  const h = page.profile.modernStats?.handicapIndex;
  return { name: page.profile.identity.displayName || "You", photo: page.profile.identity.avatarSrc ?? null,
    line: typeof h === "number" && Number.isFinite(h) ? `Handicap ${handicapText(h)}` : "No handicap yet" };
}

/** My card at the bottom of every Join page (spec "Join pages", owner 2026-12-16). null while loading / if it fails. */
export function useJoinMe(): JoinMe | null {
  const [me, setMe] = useState<JoinMe | null>(null);
  useEffect(() => {
    let live = true;
    void apiGet<MyProfileReply>("/api/app/profile").then((reply) => { if (live && reply.ok) setMe(joinMeFromProfile(reply.data)); });
    return () => { live = false; };
  }, []);
  return me;
}
