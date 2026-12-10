import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { SymbolView } from "expo-symbols";
import { SlideUp } from "~/components/SlideUp.tsx";
import { savedRoundAsLive } from "@/lib/platform/liveRoundProfile";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { PillToggle } from "~/components/PillToggle.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { LiveRoundSheetView } from "~/components/friends/LiveRoundSheet.tsx";
import { apiGet, apiJson } from "~/lib/api.ts";
import { useEngagement } from "~/lib/useEngagement.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * A saved round's page (round posts, spec 2026-12-07 reactions + comments §5b): the live round page for a finished
 * round, opened from Profile → Rounds. It replaces the old plain round pop-up. Comments and reactions keep going (and
 * a round that was live keeps everything people added while they played). My own round: Private round + Comments &
 * reactions switches in the settings sheet; delete / report comments as before.
 */
type Post = { roundId: string; ownerId: string; key: string; isOwner: boolean; private: boolean; engagementOn: boolean };

export function SavedRoundSheet({ round, owner, onClose }: { round: ProfileHistoryRound; owner: { name: string; username: string | null; photoUrl: string | null }; onClose: () => void }) {
  const [post, setPost] = useState<Post | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(async () => {
    const reply = await apiGet<Post>(`/api/app/rounds/${encodeURIComponent(round.id)}/post`);
    if (reply.ok) setPost(reply.data);
  }, [round.id]);
  useEffect(() => { void load(); }, [load]);

  const engagement = useEngagement(post?.ownerId ?? "", post?.key ?? null);
  const live = useMemo(() => savedRoundAsLive(round, { profileId: post?.ownerId ?? "", name: owner.name, username: owner.username, photoUrl: owner.photoUrl }), [round, post?.ownerId, owner]);

  const change = async (body: { private?: boolean; engagement?: boolean }) => {
    if (!post || saving) return;
    setSaving(true);
    setPost({ ...post, ...(body.private !== undefined ? { private: body.private } : {}), ...(body.engagement !== undefined ? { engagementOn: body.engagement } : {}) });
    const reply = await apiJson(`/api/app/rounds/${encodeURIComponent(round.id)}/post`, { method: "PATCH", body });
    setProblem(reply.ok ? null : reply.error || "Couldn't save that. Try again.");
    await load();
    setSaving(false);
  };

  const controls = post?.isOwner ? (
    <GoldBox outline="none" style={styles.owner}>
      <Text style={styles.ownerTitle}>Your round</Text>
      <PillToggle disabled={saving} tone="dark" label="Private round" note="Only you can see it. It still counts for your stats and handicap." value={post.private} onChange={(on) => void change({ private: on })} />
      <PillToggle disabled={saving} tone="dark" label="Comments & reactions" note="People who can see this round can react and comment." value={post.engagementOn} onChange={(on) => void change({ engagement: on })} />
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
    </GoldBox>
  ) : undefined;

  const settingsButton = post?.isOwner ? <Pressable accessibilityRole="button" accessibilityLabel="Round settings" onPress={() => setSettingsOpen(true)} style={styles.settingsButton}><SymbolView name="gearshape" size={22} tintColor={colors.cream} /></Pressable> : undefined;
  // The settings sheet opens inside the round sheet (iOS shows nothing for a second pop-up opened beside it).
  const settingsSheet = settingsOpen ? <SlideUp onClose={() => setSettingsOpen(false)}>{controls}</SlideUp> : null;
  return <LiveRoundSheetView state={{ status: "live", round: live, problem: null, open: null }} event={null} engagement={post ? engagement : undefined}
    settingsButton={settingsButton} innerSheet={settingsSheet} onClose={onClose} />;
}

const styles = StyleSheet.create({
  settingsButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  owner: { paddingHorizontal: gutter, paddingVertical: 14, gap: 10 },
  ownerTitle: { fontFamily: fonts.capsBold, fontSize: 13, color: colors.avatarGold },
  problem: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
});
