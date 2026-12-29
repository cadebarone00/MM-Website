import { AppModal as Modal } from "~/components/AppModal.tsx";
import { HoldMenu, holdMenusBuilt } from "~/components/HoldMenu.tsx";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { commentsAtStop, momentTag, scrubStops, type GraphHole } from "@/lib/platform/roundCommentMoments";
import { RoundCommentsGraph } from "~/components/friends/RoundCommentsGraph.tsx";
import { showActionSheet } from "~/lib/actionSheet";
import { Keyboard, LayoutAnimation, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { MAX_FONT_SCALE, Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { COMMENT_MAX, REACTIONS, topReactions, type LiveComment, type Reaction, type ReactionSummary } from "@/lib/platform/liveRoundEngagement";
import { Avatar } from "~/components/Avatar.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/**
 * Live round reactions + comments on the live round sheet (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md):
 * a reaction spot (top emojis + count; tap → the 6 to pick from), the short comments box, and the full thread.
 */
const cream = (alpha: number) => `rgba(251,248,241,${alpha})`;

/** A small spot: the top emojis and the total, or a faint "+" smile when nobody has reacted. Tap → the row of 6. */
export function ReactionSpot({ summary, onPick, label }: { summary: ReactionSummary | undefined; onPick: (emoji: Reaction) => void; label: string }) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const top = topReactions(summary);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`React to ${label}${summary?.total ? `, ${summary.total} reactions` : ""}`} hitSlop={6}
        onPress={() => setOpen(true)} style={({ pressed }) => [styles.spot, summary?.mine && styles.spotMine, pressed && { opacity: 0.7 }]}>
        {top.length ? <Text style={styles.spotEmoji}>{top.join("")}</Text> : <Text style={styles.spotAdd}>☺︎+</Text>}
        {summary?.total ? <Text style={styles.spotCount}>{summary.total}</Text> : null}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close reactions" style={styles.pickerBackdrop} onPress={() => setOpen(false)}>
          <View style={styles.picker} accessibilityRole="radiogroup" accessibilityLabel={`React to ${label}`}>
            {REACTIONS.map((emoji) => {
              const mine = summary?.mine === emoji;
              return <Pressable key={emoji} accessibilityRole="radio" accessibilityState={{ checked: mine }} accessibilityLabel={emoji}
                onPress={() => { onPick(emoji); setOpen(false); }} style={[styles.pick, mine && styles.pickMine]}>
                <Text style={styles.pickEmoji}>{emoji}</Text>
                {summary?.counts[emoji] ? <Text style={styles.pickCount}>{summary.counts[emoji]}</Text> : null}
              </Pressable>;
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

/** The short box between the top snapshot and the scorecard: the newest 1–2 comments and "Say something…". */
/** Always room for the 4 newest lines (owner 2026-12-13: the box never changes size); `loading` = that room, empty. */
/** `headRight`: Like / Follow / Share on the same row as "Comments 3" (owner 2026-12-24). */
export function CommentsBox({ comments, onOpen, onWrite, loading = false, headRight }: { comments: LiveComment[]; onOpen: () => void; onWrite: () => void; loading?: boolean; headRight?: ReactNode }) {
  const styles = useStyles();
  // Newest first: the box is filled from its bottom up, and an older comment that doesn't fit whole is left out.
  const newest = comments.slice(-4).reverse();
  const glass = useGlass();
  const textScale = Math.min(useWindowDimensions().fontScale, MAX_FONT_SCALE); // the lines grow with Larger Text, so the room does too
  return (
    <View style={styles.box}>
      <View style={styles.boxHead}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Comments, ${comments.length}. Open the thread`} onPress={onOpen} hitSlop={8} style={styles.boxHeadWords}>
          <Text style={styles.boxTitle}>Comments</Text>
          {/* Every count shows, 0 included (owner 2026-12-24). */}
          <Text style={styles.boxCount}>{loading ? "" : comments.length}</Text>
        </Pressable>
        {headRight}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open the comments" onPress={onOpen}>
        <View style={[styles.boxLines, { height: Math.ceil(BOX_LINE * 4 * textScale) + 1 }]}>
          {loading ? null : newest.length ? newest.map((c) => (
            <View key={c.id} style={styles.boxRow}>
              <Text style={[styles.boxLine, styles.boxName]} numberOfLines={1}>{firstName(c.name)}</Text>
              <MomentChip comment={c} />
              <Text style={[styles.boxLine, { flex: 1 }]} numberOfLines={4}>{c.body}</Text>
            </View>
          )) : <Text style={styles.boxEmpty}>No comments yet.</Text>}
        </View>
      </Pressable>
      {/* Owner 2026-12-13: a thin Liquid Glass "Say something?" bar, no Send (the thread has it). */}
      <Pressable accessibilityRole="button" accessibilityLabel="Write a comment" onPress={onWrite} style={({ pressed }) => [styles.sayBar, !glass && styles.sayBarPlain, pressed && { opacity: 0.7 }]}>
        <GlassBacking radius={16} />
        <Text style={styles.inlinePlaceholder}>Say something?</Text>
      </Pressable>
    </View>
  );
}

/** The hole a comment was written on, next to the name (owner 2026-12-20): PRE, H4, POST. Always the same width; empty for old comments. */
function MomentChip({ comment }: { comment: LiveComment }) {
  const styles = useStyles();
  const tag = momentTag(comment);
  return <Text style={styles.chip} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} accessibilityLabel={tag ? chipLabel(comment) : undefined}>{tag ?? ""}</Text>;
}
const chipLabel = (c: LiveComment) => (c.phase === "pre" ? "Before the round" : c.phase === "post" ? "After the round" : `Hole ${c.hole}`);

/** The round a comments page belongs to: its holes in play order, for the graph. No pars = no graph. */
export type CommentsRound = { holes: GraphHole[]; final: boolean; parsKnown: boolean };
type CommentsTab = "round" | "pre" | "post" | "all";
const TAB_LABEL: Record<CommentsTab, string> = { round: "Round", pre: "Pre-round", post: "Post-round", all: "All" };

/**
 * The full thread, full screen (owner 2026-12-13): newest at the bottom, the write bar right on top of the keyboard
 * (280 max), long-press a comment to delete or report it. From "Say something?" it opens with the keyboard up.
 * Owner 2026-12-20 (docs/superpowers/specs/2026-12-20-round-comments-graph-design.md): tabs Round / Pre-round /
 * Post-round / All. Round = the round graph with a line you drag; the comments up to that hole show under it.
 */
export function CommentsSheet({ comments, onClose, onSend, onDelete, onReport, problem, focusComposer = false, round = null }: {
  comments: LiveComment[]; focusComposer?: boolean; onClose: () => void; onSend: (body: string) => Promise<boolean>; onDelete: (id: string) => void; onReport: (id: string) => void; problem: string | null;
  round?: CommentsRound | null;
}) {
  const styles = useStyles();
  const hasGraph = !!round && round.parsKnown && round.holes.length > 0;
  const hasPre = comments.some((c) => c.phase === "pre");
  const tabs: CommentsTab[] = [...(hasGraph ? ["round" as const] : []), ...(hasPre ? ["pre" as const] : []), "post", "all"];
  // Until a tab is tapped it's Round when there's a graph (also when the round only loads a moment after the page opens).
  const [picked, setPicked] = useState<CommentsTab | null>(null);
  // Each comment gets a set width: inside Apple's press-and-hold menu a long one could stretch past the screen edge.
  const [threadWidth, setThreadWidth] = useState(useWindowDimensions().width);
  const tab = picked && tabs.includes(picked) ? picked : hasGraph ? "round" : "all";
  const stops = useMemo(() => (hasGraph ? scrubStops(round!.holes, comments, round!.final) : []), [hasGraph, round, comments]);
  // The drag line starts at the far right (everything so far) and stays there as the round goes on, until it's dragged back.
  const [stopAt, setStopAt] = useState<number | null>(null);
  const stopIndex = stopAt === null ? stops.length - 1 : Math.min(stopAt, stops.length - 1);
  const onStop = (index: number) => setStopAt(index >= stops.length - 1 ? null : index);
  // Parked at the far right = everything, like the page always was: old comments with no hole too, and a comment the
  // server saved without one (its SQL not run yet), so nothing ever looks lost. Dragged back = only up to that stop.
  const shown = tab === "round" ? (stopAt === null || !stops.length ? comments : commentsAtStop(comments, stops[stopIndex], round!.holes))
    : tab === "all" ? comments : comments.filter((c) => c.phase === tab);
  const [text, setText] = useState("");
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const [sending, setSending] = useState(false);
  const lift = useKeyboardLift();
  const typing = useKeyboardUp();
  const glass = useGlass();
  const thread = useRef<React.ElementRef<typeof ScrollView>>(null);
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    // Sent: back to the far right so my comment is in view.
    if (await onSend(body)) { setText(""); setStopAt(null); }
    setSending(false);
  };
  const more = (c: LiveComment) => showActionSheet({ title: "Comment", message: c.body, choices: [
    ...(c.canDelete ? [{ label: "Delete", destructive: true, onPress: () => onDelete(c.id) }] : []),
    ...(!c.mine ? [{ label: "Report", onPress: () => onReport(c.id) }] : []),
  ] });
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={styles.sheet}>
      {/* Keyboard up: the bar sits on the keyboard, so no home-bar gap under it. */}
      <SafeAreaView style={{ flex: 1 }} edges={lift ? ["top"] : ["top", "bottom"]}>
        <View style={{ flex: 1, paddingBottom: lift }}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle} accessibilityRole="header">Comments</Text>
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8}><Text style={styles.done}>Done</Text></Pressable>
          </View>
          <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Choose comments">
            {tabs.map((key) => (
              <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: tab === key }} onPress={() => setPicked(key)} style={[styles.tab, tab === key && styles.tabOn]}>
                <Text style={[styles.tabText, tab === key && styles.tabTextOn]}>{TAB_LABEL[key]}</Text>
              </Pressable>
            ))}
          </View>
          {/* Typing: the graph steps aside so the comments still fit above the keyboard on a small phone. */}
          {tab === "round" && !typing && <RoundCommentsGraph holes={round!.holes} comments={comments} stops={stops} stopIndex={stopIndex} onStop={onStop} />}
          <ScrollView ref={thread} onLayout={(e) => setThreadWidth(e.nativeEvent.layout.width)} contentContainerStyle={styles.thread} keyboardDismissMode="interactive" onContentSizeChange={() => thread.current?.scrollToEnd({ animated: false })}>
            {shown.length ? shown.map((c) => (
              <HoldMenu key={c.id} actions={[
                ...(c.canDelete ? [{ label: "Delete", icon: "trash" as const, destructive: true, onPress: () => onDelete(c.id) }] : []),
                ...(!c.mine ? [{ label: "Report", icon: "exclamationmark.bubble" as const, onPress: () => onReport(c.id) }] : []),
              ]}>
              <Pressable onLongPress={holdMenusBuilt ? undefined : () => more(c)} accessibilityHint="Long press to delete or report" style={[styles.comment, { width: threadWidth - gutter * 2 }]}>
                <Avatar name={c.name} photoUrl={c.photoUrl} size={32} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.commentHead}>
                    <Text style={[styles.commentName, { flexShrink: 1 }]} numberOfLines={1}>{c.name}</Text>
                    <MomentChip comment={c} />
                    <Text style={styles.commentTime}>{ago(c.at)}</Text>
                  </View>
                  <Text style={styles.commentBody}>{c.body}</Text>
                </View>
              </Pressable>
              </HoldMenu>
            )) : <Text style={styles.boxEmpty}>{tab === "pre" || tab === "post" ? "No comments yet." : tab === "round" && comments.length && stopAt !== null ? "No comments yet at this point." : "No comments yet. Be the first."}</Text>}
          </ScrollView>
          {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
          <View style={styles.compose}>
            <View style={[styles.field, !glass && styles.fieldPlain]}>
              <GlassBacking radius={18} />
              <TextInput ref={inputRef} autoFocus={focusComposer} value={text} onChangeText={(t) => setText(t.slice(0, COMMENT_MAX))} placeholder="Say something?" placeholderTextColor={cream(0.5)}
                style={styles.fieldInput} multiline maxLength={COMMENT_MAX} accessibilityLabel="Write a comment" />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text.trim() || sending} onPress={() => void send()}
              style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}><Text style={styles.sendText}>Send</Text></Pressable>
          </View>
        </View>
      </SafeAreaView>
      </View>
    </Modal>
  );
}

/** iOS page sheets can report window-relative measurements, while keyboard coordinates are screen-relative.
 * Use the keyboard's own height instead. Android resizes the modal for the keyboard. */
function useKeyboardLift() {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const show = Keyboard.addListener("keyboardWillShow", (event) => {
      LayoutAnimation.configureNext({ duration: event.duration || 250, update: { type: LayoutAnimation.Types.keyboard } });
      setLift(Math.max(0, event.endCoordinates.height));
    });
    const hide = Keyboard.addListener("keyboardWillHide", (event) => {
      LayoutAnimation.configureNext({ duration: event.duration || 250, update: { type: LayoutAnimation.Types.keyboard } });
      setLift(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, []);
  return lift;
}

/** Is the keyboard up? (iPhone and Android.) */
function useKeyboardUp() {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setUp(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return up;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
function ago(at: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000));
  return minutes < 1 ? "now" : minutes < 60 ? `${minutes}m` : `${Math.round(minutes / 60)}h`;
}

/** One line in the comments box (it has room for 4). */
const BOX_LINE = 18;
/** The Maroon Masters mod keeps its own colors here too (owner 2026-12-13): comments, reactions and the thread. */
const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  spot: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingHorizontal: 8, borderRadius: 13, borderWidth: 1, borderColor: cream(0.2), backgroundColor: cream(0.06) },
  spotMine: { borderColor: colors.avatarGold },
  spotEmoji: { fontSize: 13, letterSpacing: -2 },
  spotAdd: { fontSize: 12, color: cream(0.7) },
  spotCount: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pickerBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.35)" },
  picker: { flexDirection: "row", gap: 4, padding: 8, borderRadius: 30, backgroundColor: colors.page, borderWidth: 1, borderColor: cream(0.2) },
  pick: { width: 48, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 24 },
  pickMine: { backgroundColor: cream(0.14) },
  pickEmoji: { fontSize: 28 },
  pickCount: { fontFamily: fonts.semibold, fontSize: 11, color: cream(0.7) },
  // Full width like the card's other boxes (scorecard, snapshot); short.
  box: { paddingHorizontal: gutter, paddingBottom: 12, gap: 2 },
  boxHead: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 2 },
  boxHeadWords: { flexDirection: "row", alignItems: "center", gap: 6 },
  // Same size and font as Follow and its number on this row (owner 2026-12-24, RoundTopBar.tsx word / count).
  boxTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  boxCount: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  // A long comment goes on to the next line (owner 2026-12-29). The box stays one size: what doesn't fit wraps to a second
  // column, which is off the side and hidden.
  boxLines: { flexDirection: "column-reverse", justifyContent: "flex-end", flexWrap: "wrap", overflow: "hidden" },
  boxLine: { fontFamily: fonts.regular, fontSize: 13, lineHeight: BOX_LINE, color: colors.cream },
  boxName: { fontFamily: fonts.bold, maxWidth: 96 },
  boxRow: { width: "100%", flexDirection: "row", alignItems: "flex-start" },
  // The hole tag: one fixed width (fits "POST") so names and comments line up whatever the tag, or with none.
  chip: { width: 38, textAlign: "center", fontFamily: fonts.bold, fontSize: 11, lineHeight: BOX_LINE, letterSpacing: 0.4, color: colors.avatarGold },
  tabs: { flexDirection: "row", gap: 6, paddingHorizontal: gutter, paddingBottom: 10 },
  tab: { height: 30, paddingHorizontal: 12, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth, borderColor: cream(0.22) },
  tabOn: { backgroundColor: colors.avatarGold, borderColor: colors.avatarGold },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, color: cream(0.75) },
  tabTextOn: { color: colors.page },
  commentHead: { flexDirection: "row", alignItems: "center" },
  boxEmpty: { fontFamily: fonts.regular, fontSize: 13, lineHeight: BOX_LINE, color: cream(0.7) },
  sayBar: { height: 32, marginTop: 6, paddingHorizontal: 12, borderRadius: 16, overflow: "hidden", justifyContent: "center" },
  sayBarPlain: { borderWidth: StyleSheet.hairlineWidth, borderColor: cream(0.22), backgroundColor: cream(0.05) },
  inlinePlaceholder: { fontFamily: fonts.regular, fontSize: 14, color: cream(0.62) },
  sheet: { flex: 1, backgroundColor: colors.page },
  field: { flex: 1, minHeight: 36, maxHeight: 120, borderRadius: 18, overflow: "hidden", justifyContent: "center" },
  fieldPlain: { borderWidth: StyleSheet.hairlineWidth, borderColor: cream(0.22), backgroundColor: cream(0.05) },
  fieldInput: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 8, color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 2, paddingBottom: 14 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.avatarGold },
  done: { fontFamily: fonts.semibold, fontSize: 16, color: colors.avatarGold },
  thread: { padding: gutter, gap: 14 },
  comment: { flexDirection: "row", gap: 10 },
  commentName: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  commentTime: { fontFamily: fonts.regular, fontSize: 12, color: cream(0.7) },
  commentBody: { marginTop: 2, fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.cream },
  problem: { paddingHorizontal: gutter, paddingBottom: 6, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  compose: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: gutter, paddingVertical: 10, borderTopWidth: 1, borderTopColor: cream(0.12) },
  send: { height: 36, paddingHorizontal: 16, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.avatarGold },
  sendText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
const useStyles = () => useTripColors() === defaultColors ? defaultStyles : modStyles;
