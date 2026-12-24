import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { gutter } from "~/lib/theme.ts";
import { CommentsBox, CommentsSheet, ReactionSpot, type CommentsRound } from "~/components/friends/LiveEngagement.tsx";
import type { EngagementControls } from "~/lib/useEngagement.ts";

/**
 * A round's comments + reactions on the live player sheet (owner 2026-12-07), as the three slots of TripPlayerCardBody:
 * the comments box under the header, the reaction spot by the scorecard, and one next to each stat. On and visible to me:
 * all of them; off or not for me: none. Shared by Play's live sheet and the trip player sheet (owner 2026-12-13: Play's
 * live sheet is the blueprint). `loading` = keep the same room, empty, while the next round's load.
 */
/** `socialRow`: Like / Follow / Share (round sheet, owner 2026-12-24), on the Comments row; on its own when comments are off. */
export function useEngagementUi(engagement?: EngagementControls, loading = false, round: CommentsRound | null = null, socialRow?: ReactNode): {
  headerContent?: ReactNode; cardReaction?: ReactNode; statReaction?: (id: string, label: string) => ReactNode;
} {
  const [thread, setThread] = useState(false);
  const [focusComposer, setFocusComposer] = useState(false);
  const on = engagement?.engagement?.on ? engagement : null;
  // Still loading (opening the sheet, or another round's; owner 2026-12-13): the same box and stat cells, empty, so
  // nothing pops in or changes size.
  if (!on && loading) return { headerContent: <CommentsBox loading comments={[]} onOpen={() => {}} onWrite={() => {}} headRight={socialRow} />, statReaction: () => null };
  if (!on) return socialRow ? { headerContent: <SocialRowAlone>{socialRow}</SocialRowAlone> } : {};
  const openComments = (focus: boolean) => {
    setFocusComposer(focus);
    setThread(true);
  };
  return {
    headerContent: <>
      <CommentsBox comments={on.engagement!.comments} onOpen={() => openComments(false)} onWrite={() => openComments(true)} headRight={socialRow} />
      {thread && <CommentsSheet round={round} focusComposer={focusComposer} comments={on.engagement!.comments} problem={on.problem} onClose={() => setThread(false)} onSend={on.comment} onDelete={on.remove} onReport={on.report} />}
    </>,
    cardReaction: <ReactionSpot label="the round" summary={on.engagement!.reactions.card} onPick={(emoji) => on.react("card", emoji)} />,
    statReaction: (id, label) => <ReactionSpot label={label} summary={on.engagement!.reactions[`stat:${id}`]} onPick={(emoji) => on.react(`stat:${id}`, emoji)} />,
  };
}

/** Comments off: the Like / Follow / Share row still sits where the Comments row would be. */
function SocialRowAlone({ children }: { children: ReactNode }) {
  return <View style={alone.row}>{children}</View>;
}
const alone = StyleSheet.create({ row: { flexDirection: "row", paddingHorizontal: gutter, paddingBottom: 12 } });
