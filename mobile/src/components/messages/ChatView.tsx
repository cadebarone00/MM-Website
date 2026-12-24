import { useEffect, useRef, useState, type ReactNode } from "react";
import { HoldMenu, holdMenusBuilt } from "~/components/HoldMenu.tsx";
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { DM_MAX_LENGTH, type DmMessage, type DmThread } from "@/lib/platform/directMessages";
import { ScrollView } from "~/components/ScrollView.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap, withAlpha } from "~/lib/theme.ts";
import { showToast } from "~/components/Toast.tsx";
import { RoundCard } from "./RoundCard.tsx";

/**
 * One chat (project_specs.md "Feature: Messages", 2026-12-01): my bubbles on the right (gold), theirs on the left,
 * "Seen" under my last one, older messages at the top, and the text box. A Message Request shows Accept / Delete /
 * Block instead of the text box. Long-press one of their messages to report it.
 */
export function ChatView({ thread, send, loadOlder, act, onGone, renderInvite }: {
  thread: DmThread;
  send: (text: string) => Promise<string | null>;
  loadOlder: () => Promise<void>;
  act: (action: "accept" | "delete" | "block" | "unblock") => Promise<string | null>;
  onGone: () => void;
  renderInvite?: (message: DmMessage) => ReactNode;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [olderBusy, setOlderBusy] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const lastId = thread.messages.at(-1)?.id;
  const isRequest = thread.myBox === "request";
  const lastMine = [...thread.messages].reverse().find((m) => m.fromMe)?.id;

  // Jump to the newest message when one arrives (not when older ones load at the top).
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [lastId]);

  async function submit() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setProblem(null);
    const error = await send(text);
    setSending(false);
    if (error) setProblem(error); else setDraft("");
  }

  async function older() {
    if (olderBusy) return;
    setOlderBusy(true);
    await loadOlder();
    setOlderBusy(false);
  }

  async function run(action: "accept" | "delete" | "block") {
    setProblem(null);
    const error = await act(action);
    if (error) { setProblem(error); return; }
    if (action !== "accept") onGone();
  }

  const report = (message: DmMessage) => Alert.alert("Report this message?", "Balata will review it.", [
    { text: "Cancel", style: "cancel" },
    { text: "Report", style: "destructive", onPress: async () => {
      const reply = await apiJson("/api/app/messages/report", { method: "POST", body: { messageId: message.id } });
      showToast(reply.ok ? "Thanks. We'll take a look." : reply.error || "Couldn't report. Try again.");
    } },
  ]);

  return (
    <View style={styles.wrap}>
      <ScrollView ref={scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {thread.hasMore && <Pressable accessibilityRole="button" onPress={() => void older()} style={styles.older}>
          {olderBusy ? <ActivityIndicator color={colors.cream} /> : <Text style={styles.olderText}>Load older messages</Text>}
        </Pressable>}
        {thread.messages.length === 0 && <Text style={styles.empty}>Say hi to {thread.other.name}.</Text>}
        {thread.messages.map((m) => (
          <View key={m.id} style={[styles.row, m.fromMe && styles.rowMine]}>
            {m.round ? (
              <HoldMenu actions={m.fromMe ? [] : [{ label: "Report", icon: "exclamationmark.bubble", destructive: true, onPress: () => report(m) }]}>
                <RoundCard card={m.round} />
              </HoldMenu>
            ) : m.invite && renderInvite ? renderInvite(m) : (
              <HoldMenu actions={m.fromMe ? [] : [{ label: "Report", icon: "exclamationmark.bubble", destructive: true, onPress: () => report(m) }]}>
                <Pressable onLongPress={m.fromMe || holdMenusBuilt ? undefined : () => report(m)} delayLongPress={400}
                  accessibilityHint={m.fromMe ? undefined : "Long-press to report"} style={[styles.bubble, m.fromMe ? styles.mine : styles.theirs]}>
                  <Text style={[styles.text, m.fromMe && styles.textMine]} selectable>{m.text}</Text>
                </Pressable>
              </HoldMenu>
            )}
            {m.id === lastMine && thread.seen && <Text style={styles.seen}>Seen</Text>}
          </View>
        ))}
      </ScrollView>
      {problem ? <Text accessibilityRole="alert" style={styles.problem}>{problem}</Text> : null}
      {isRequest ? (
        <View style={styles.requestBar}>
          <Text style={styles.requestText}>{thread.other.name} wants to message you. They won't know you've seen it until you accept.</Text>
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={() => void run("accept")} style={[styles.button, styles.accept]}><Text style={[styles.buttonText, styles.acceptText]}>Accept</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => void run("delete")} style={styles.button}><Text style={styles.buttonText}>Delete</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => Alert.alert(`Block ${thread.other.name}?`, "They won't be able to message or invite you.", [
              { text: "Cancel", style: "cancel" }, { text: "Block", style: "destructive", onPress: () => void run("block") }])} style={styles.button}>
              <Text style={[styles.buttonText, styles.bad]}>Block</Text>
            </Pressable>
          </View>
        </View>
      ) : thread.blocked !== "none" ? (
        <View style={styles.requestBar}>
          <Text style={styles.requestText}>{thread.blocked === "byMe" ? `You blocked ${thread.other.name}.` : "You can't message this golfer."}</Text>
          {thread.blocked === "byMe" && <Pressable accessibilityRole="button" onPress={async () => { const e = await act("unblock"); if (e) setProblem(e); }} style={styles.button}><Text style={styles.buttonText}>Unblock</Text></Pressable>}
        </View>
      ) : (
        <View style={styles.composer}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="Message" placeholderTextColor={colors.searchFaint} multiline maxLength={DM_MAX_LENGTH}
            accessibilityLabel="Message" style={styles.input} />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!draft.trim() || sending} onPress={() => void submit()}
            style={[styles.send, (!draft.trim() || sending) && styles.dim]}>
            {sending ? <ActivityIndicator color={colors.page} /> : <Text style={styles.sendText}>Send</Text>}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  list: { paddingHorizontal: gutter, paddingVertical: 12, gap: 6 },
  older: { alignSelf: "center", minHeight: minTap, justifyContent: "center", paddingHorizontal: 12 },
  olderText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.goldBright },
  empty: { fontFamily: fonts.regular, fontSize: 15, color: colors.searchFaint, textAlign: "center", paddingVertical: 24 },
  row: { alignItems: "flex-start" },
  rowMine: { alignItems: "flex-end" },
  bubble: { maxWidth: "80%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  mine: { backgroundColor: colors.goldBright, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: withAlpha(colors.cream, 0.12), borderBottomLeftRadius: 6 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.cream },
  textMine: { color: colors.page },
  seen: { fontFamily: fonts.regular, fontSize: 12, color: colors.searchFaint, paddingTop: 2, paddingRight: 4 },
  problem: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon, paddingHorizontal: gutter, paddingBottom: 6 },
  requestBar: { gap: 10, paddingHorizontal: gutter, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.searchFaint },
  requestText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.cream },
  buttons: { flexDirection: "row", gap: 8 },
  button: { flex: 1, minHeight: minTap, borderRadius: 10, borderWidth: 1, borderColor: colors.searchFaint, alignItems: "center", justifyContent: "center" },
  accept: { backgroundColor: colors.cream, borderColor: colors.cream },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  acceptText: { color: colors.page },
  bad: { color: colors.errorOnMaroon },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: gutter, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.searchFaint },
  input: { flex: 1, maxHeight: 120, minHeight: minTap, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, backgroundColor: withAlpha(colors.cream, 0.1), color: colors.cream, fontFamily: fonts.regular, fontSize: 16 },
  send: { minHeight: minTap, minWidth: 64, borderRadius: 20, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  sendText: { fontFamily: fonts.bold, fontSize: 15, color: colors.page },
  dim: { opacity: 0.4 },
});
