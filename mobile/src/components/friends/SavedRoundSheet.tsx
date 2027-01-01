import { useCallback, useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { canEditStats } from "@/lib/platform/playerRoundStatEdits";
import { savedRoundAsLive } from "@/lib/platform/liveRoundProfile";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import type { RoundSettingsChange } from "@/lib/platform/liveRoundSettings";
import { useRoundSettingsSheet } from "~/components/friends/RoundSettings.tsx";
import { useRoundTopBar } from "~/components/friends/RoundTopBar.tsx";
import { useRoundAppeal } from "~/components/friends/RoundAppeal.tsx";
import { View } from "react-native";
import { LiveRoundSheetView } from "~/components/friends/LiveRoundSheet.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useEngagement } from "~/lib/useEngagement.ts";
import { holdRoundForStats } from "~/lib/statsEditStore.ts";

/**
 * A saved round's page (round posts, spec 2026-12-07 reactions + comments §5b): the live round page for a finished
 * round, opened from Profile → Rounds. It replaces the old plain round pop-up. Comments and reactions keep going (and
 * a round that was live keeps everything people added while they played). My own round: Private round + Comments &
 * reactions switches in the settings sheet; delete / report comments as before.
 */
type Post = { roundId: string; ownerId: string; key: string; isOwner: boolean; private: boolean; engagementOn: boolean };

export function SavedRoundSheet({ round, owner, onClose }: { round: ProfileHistoryRound; owner: { name: string; username: string | null; photoUrl: string | null }; onClose: () => void }) {
  const [post, setPost] = useState<Post | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(async () => {
    const reply = await apiGet<Post>(`/api/app/rounds/${encodeURIComponent(round.id)}/post${owner.username ? `?owner=${encodeURIComponent(owner.username)}` : ""}`);
    if (reply.ok) setPost(reply.data);
  }, [round.id, owner.username]);
  useEffect(() => { void load(); }, [load]);

  const engagement = useEngagement(post?.ownerId ?? "", post?.key ?? null);
  const live = useMemo(() => savedRoundAsLive(round, { profileId: post?.ownerId ?? "", name: owner.name, username: owner.username, photoUrl: owner.photoUrl }), [round, post?.ownerId, owner]);

  // My own round's gear (owner 2026-12-08): the same gear + switches as the live round page (components/friends/RoundSettings.tsx).
  const change = async (body: RoundSettingsChange) => {
    if (!post || saving) return;
    setSaving(true);
    setPost({ ...post, ...(body.private !== undefined ? { private: body.private } : {}), ...(body.engagement !== undefined ? { engagementOn: body.engagement } : {}) });
    const reply = await apiJson(`/api/app/rounds/${encodeURIComponent(round.id)}/post`, { method: "PATCH", body });
    setProblem(reply.ok ? null : reply.error || "Couldn't save that. Try again.");
    await load();
    engagement.refresh?.();
    setSaving(false);
  };
  // Edit stats (owner 2026-12-10, in the gear's sheet): my scores stay locked; my stats open on THE scorecard.
  const editStats = canEditStats(round) ? () => { holdRoundForStats(round); onClose(); setTimeout(() => router.push("/rounds/edit-stats"), 350); /* after the sheets slide away (iOS drops a push mid-dismiss) */ } : undefined;
  const { settingsButton, innerSheet } = useRoundSettingsSheet(post?.isOwner
    ? { value: { private: post.private, engagementOn: post.engagementOn }, saving, problem, change: (body) => void change(body), editStats } : null);
  // Appeal (owner 2026-12-14): my own round from an imported trip gets an Appeal button left of the gear.
  // The appeal routes take the saved round's own id (post.roundId, a uuid), not round.id, which is the round's key.
  const { appealButton, appealSheet } = useRoundAppeal(post?.roundId ?? null, round.source, post?.isOwner === true);
  const topRight = appealButton ? <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>{appealButton}{settingsButton}</View> : settingsButton;
  // Like / Followed / Share row under the top box (owner 2026-12-24); Appeal + my gear stay top right.
  const bar = useRoundTopBar({ profileId: post?.ownerId ?? "", roundKey: post?.key ?? null, username: owner.username, name: owner.name, live: false });
  return <LiveRoundSheetView state={{ status: "live", round: live, problem: null, open: null }} event={null} engagement={post ? engagement : undefined}
    settingsButton={topRight} socialRow={bar.socialRow} innerSheet={appealSheet ?? innerSheet ?? bar.innerSheet} compactTotal={round.total} shotKey={post?.key ?? null} onClose={onClose} />;
}

