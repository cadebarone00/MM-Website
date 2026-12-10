import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { canEditStats } from "@/lib/platform/playerRoundStatEdits";
import { savedRoundAsLive } from "@/lib/platform/liveRoundProfile";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import type { RoundSettingsChange } from "@/lib/platform/liveRoundSettings";
import { useRoundSettingsSheet } from "~/components/friends/RoundSettings.tsx";
import { LiveRoundSheetView } from "~/components/friends/LiveRoundSheet.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useEngagement } from "~/lib/useEngagement.ts";
import { holdRoundForStats } from "~/lib/statsEditStore.ts";
import { colors } from "~/lib/theme.ts";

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
    const reply = await apiGet<Post>(`/api/app/rounds/${encodeURIComponent(round.id)}/post`);
    if (reply.ok) setPost(reply.data);
  }, [round.id]);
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
  const { settingsButton, innerSheet } = useRoundSettingsSheet(post?.isOwner
    ? { value: { private: post.private, engagementOn: post.engagementOn }, saving, problem, change: (body) => void change(body) } : null);
  // Unlock stats (owner 2026-12-10): my scores stay locked; my stats open on THE scorecard to fix or fill in.
  const unlock = post?.isOwner && canEditStats(round) ? <Pressable accessibilityRole="button" accessibilityLabel="Unlock stats" accessibilityHint="Edit your putts, fairways, greens and penalties"
    onPress={() => { holdRoundForStats(round); onClose(); setTimeout(() => router.push("/rounds/edit-stats"), 350); /* after the sheet slides away (iOS drops a push mid-dismiss) */ }} style={styles.icon}>
    <SymbolView name="lock.open" size={21} tintColor={colors.cream} />
  </Pressable> : null;
  const topRight = unlock || settingsButton ? <View style={styles.row}>{unlock}{settingsButton}</View> : undefined;
  return <LiveRoundSheetView state={{ status: "live", round: live, problem: null, open: null }} event={null} engagement={post ? engagement : undefined}
    settingsButton={topRight} innerSheet={innerSheet} onClose={onClose} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});

