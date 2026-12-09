import { useEffect, useRef, useState } from "react";
import { Alert, Keyboard, LayoutAnimation, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COMMENT_MAX, REACTIONS, topReactions, type LiveComment, type Reaction, type ReactionSummary } from "@/lib/platform/liveRoundEngagement";
import { Avatar } from "~/components/Avatar.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { colors, fonts, gutter } from "~/lib/theme.ts";

/**
 * Live round reactions + comments on the live round sheet (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md):
 * a reaction spot (top emojis + count; tap → the 6 to pick from), the short comments box, and the full thread.
 */
const cream = (alpha: number) => `rgba(251,248,241,${alpha})`;

/** A small spot: the top emojis and the total, or a faint "+" smile when nobody has reacted. Tap → the row of 6. */
export function ReactionSpot({ summary, onPick, label }: { summary: ReactionSummary | undefined; onPick: (emoji: Reaction) => void; label: string }) {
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
export function CommentsBox({ comments, onOpen }: { comments: LiveComment[]; onOpen: () => void }) {
  const newest = comments.slice(-2);
  return (
    <GoldBox outline="none" style={styles.box}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Comments, ${comments.length}. Open the thread`} onPress={onOpen}>
        <View style={styles.boxHead}>
          <Text style={styles.boxTitle}>Comments</Text>
          {comments.length ? <Text style={styles.boxCount}>{comments.length}</Text> : null}
        </View>
        {newest.length ? newest.map((c) => (
          <Text key={c.id} style={styles.boxLine} numberOfLines={1}><Text style={styles.boxName}>{firstName(c.name)} </Text>{c.body}</Text>
        )) : <Text style={styles.boxEmpty}>No comments yet.</Text>}
        <Text style={styles.say}>Say something…</Text>
      </Pressable>
    </GoldBox>
  );
}

/** The full thread: newest at the bottom, a box to write (280 max), long-press a comment to delete or report it. */
export function CommentsSheet({ comments, onClose, onSend, onDelete, onReport, problem }: {
  comments: LiveComment[]; onClose: () => void; onSend: (body: string) => Promise<boolean>; onDelete: (id: string) => void; onReport: (id: string) => void; problem: string | null;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const { lift, sheetRef } = useKeyboardLift();
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    if (await onSend(body)) setText("");
    setSending(false);
  };
  const more = (c: LiveComment) => Alert.alert("Comment", c.body, [
    ...(c.canDelete ? [{ text: "Delete", style: "destructive" as const, onPress: () => onDelete(c.id) }] : []),
    ...(!c.mine ? [{ text: "Report", onPress: () => onReport(c.id) }] : []),
    { text: "Cancel", style: "cancel" as const },
  ]);
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View ref={sheetRef} style={styles.sheet}>
      {/* Keyboard up: the bar sits on the keyboard, so no home-bar gap under it. */}
      <SafeAreaView style={{ flex: 1 }} edges={lift ? [] : ["bottom"]}>
        <View style={{ flex: 1, paddingBottom: lift }}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle} accessibilityRole="header">Comments</Text>
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8}><Text style={styles.done}>Done</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.thread}>
            {comments.length ? comments.map((c) => (
              <Pressable key={c.id} onLongPress={() => more(c)} accessibilityHint="Long press to delete or report" style={styles.comment}>
                <Avatar name={c.name} photoUrl={c.photoUrl} size={32} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.commentName}>{c.name} <Text style={styles.commentTime}>{ago(c.at)}</Text></Text>
                  <Text style={styles.commentBody}>{c.body}</Text>
                </View>
              </Pressable>
            )) : <Text style={styles.boxEmpty}>No comments yet. Be the first.</Text>}
          </ScrollView>
          {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
          <View style={styles.compose}>
            <TextInput value={text} onChangeText={(t) => setText(t.slice(0, COMMENT_MAX))} placeholder="Say something…" placeholderTextColor={cream(0.45)}
              style={styles.input} multiline maxLength={COMMENT_MAX} accessibilityLabel="Write a comment" />
            <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text.trim() || sending} onPress={() => void send()}
              style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}><Text style={styles.sendText}>Send</Text></Pressable>
          </View>
        </View>
      </SafeAreaView>
      </View>
    </Modal>
  );
}

/**
 * The typing bar sits right on top of the keyboard (owner 2026-12-08). KeyboardAvoidingView guesses wrong inside an
 * iOS page sheet (the sheet starts lower than the screen top), so measure how much of the sheet the keyboard
 * actually covers and lift by that, moving with the keyboard's own timing. 0 when nothing is covered (e.g. Android
 * already resized the window).
 */
function useKeyboardLift() {
  const sheetRef = useRef<React.ComponentRef<typeof View>>(null);
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const animate = (duration?: number) => {
      if (Platform.OS === "ios") LayoutAnimation.configureNext({ duration: duration || 250, update: { type: LayoutAnimation.Types.keyboard } });
    };
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) => {
      sheetRef.current?.measureInWindow((_x, y, _w, height) => {
        animate(e.duration);
        setLift(Math.max(0, Math.round(y + height - e.endCoordinates.screenY)));
      });
    });
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", (e) => { animate(e.duration); setLift(0); });
    return () => { show.remove(); hide.remove(); };
  }, []);
  return { lift, sheetRef };
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
function ago(at: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000));
  return minutes < 1 ? "now" : minutes < 60 ? `${minutes}m` : `${Math.round(minutes / 60)}h`;
}

const styles = StyleSheet.create({
  spot: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 26, paddingHorizontal: 8, borderRadius: 13, borderWidth: 1, borderColor: cream(0.2), backgroundColor: cream(0.06) },
  spotMine: { borderColor: colors.avatarGold },
  spotEmoji: { fontSize: 13, letterSpacing: -2 },
  spotAdd: { fontSize: 12, color: cream(0.55) },
  spotCount: { fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  pickerBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.35)" },
  picker: { flexDirection: "row", gap: 4, padding: 8, borderRadius: 30, backgroundColor: colors.maroon900, borderWidth: 1, borderColor: cream(0.2) },
  pick: { width: 48, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 24 },
  pickMine: { backgroundColor: cream(0.14) },
  pickEmoji: { fontSize: 28 },
  pickCount: { fontFamily: fonts.semibold, fontSize: 10, color: cream(0.7) },
  // Full width like the card's other boxes (scorecard, snapshot); short.
  box: { paddingHorizontal: gutter, paddingVertical: 12, gap: 3 },
  boxHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  boxTitle: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 0.6, color: colors.avatarGold },
  boxCount: { fontFamily: fonts.semibold, fontSize: 12, color: cream(0.6) },
  boxLine: { fontFamily: fonts.regular, fontSize: 14, color: colors.cream, marginBottom: 2 },
  boxName: { fontFamily: fonts.bold },
  boxEmpty: { fontFamily: fonts.regular, fontSize: 14, color: cream(0.55) },
  say: { marginTop: 6, fontFamily: fonts.regular, fontSize: 14, color: cream(0.45) },
  sheet: { flex: 1, backgroundColor: colors.maroon900 },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: cream(0.12) },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  done: { fontFamily: fonts.semibold, fontSize: 16, color: colors.avatarGold },
  thread: { padding: gutter, gap: 14 },
  comment: { flexDirection: "row", gap: 10 },
  commentName: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  commentTime: { fontFamily: fonts.regular, fontSize: 12, color: cream(0.5) },
  commentBody: { marginTop: 2, fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.cream },
  problem: { paddingHorizontal: gutter, paddingBottom: 6, fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  compose: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: gutter, paddingVertical: 10, borderTopWidth: 1, borderTopColor: cream(0.12) },
  input: { flex: 1, minHeight: 40, maxHeight: 120, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: cream(0.2), color: colors.cream, fontFamily: fonts.regular, fontSize: 15 },
  send: { height: 40, paddingHorizontal: 16, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.avatarGold },
  sendText: { fontFamily: fonts.bold, fontSize: 15, color: colors.maroon900 },
});
