import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActionSheetIOS, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { ChatView } from "~/components/messages/ChatView.tsx";
import { InviteCard } from "~/components/messages/InviteCard.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiJson } from "~/lib/api.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";
import { useChat } from "~/lib/useMessages.ts";

/**
 * My chat with one golfer (project_specs.md "Feature: Messages", 2026-12-01). The route id is the other person's profile
 * id. ☰: View profile, Block / Unblock. Checks for new messages every 3 s while open.
 */
export default function ChatScreen() {
  useLightStatusBar();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { thread, state, error, send, loadOlder, act, reload } = useChat(id ?? "");
  const leave = () => router.canGoBack() ? router.back() : router.replace("/messages");

  function menu() {
    if (!thread) return;
    const blocking = thread.blocked === "byMe" ? "Unblock" : "Block";
    // Report: their latest message (any single message can also be reported with a long-press).
    const theirLast = [...thread.messages].reverse().find((m) => !m.fromMe);
    const options = [...(thread.other.username ? ["View profile"] : []), ...(theirLast ? ["Report"] : []), blocking];
    const pick = async (label: string) => {
      if (label === "View profile" && thread.other.username) router.push({ pathname: "/profile/[username]", params: { username: thread.other.username } });
      if (label === "Report" && theirLast) Alert.alert(`Report ${thread.other.name}?`, "Balata will review their latest message. To report a different one, long-press it.", [
        { text: "Cancel", style: "cancel" },
        { text: "Report", style: "destructive", onPress: async () => {
          const reply = await apiJson("/api/app/messages/report", { method: "POST", body: { messageId: theirLast.id } });
          Alert.alert(reply.ok ? "Thanks. We'll take a look." : reply.error || "Couldn't report. Try again.");
        } },
      ]);
      if (label === "Unblock") { const e = await act("unblock"); if (e) Alert.alert(e); }
      if (label === "Block") Alert.alert(`Block ${thread.other.name}?`, "They won't be able to message or invite you. You can unblock them in Settings.", [
        { text: "Cancel", style: "cancel" },
        { text: "Block", style: "destructive", onPress: async () => { const e = await act("block"); if (e) Alert.alert(e); else leave(); } },
      ]);
    };
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions({ options: [...options, "Cancel"], cancelButtonIndex: options.length, destructiveButtonIndex: options.indexOf("Block") },
        (i) => { if (i < options.length) void pick(options[i]); });
    } else {
      Alert.alert(thread.other.name, undefined, [...options.map((text) => ({ text, onPress: () => void pick(text) })), { text: "Cancel", style: "cancel" as const }]);
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={leave} style={styles.icon}>
          <SymbolView name="arrow.left" size={20} tintColor={colors.cream} />
        </Pressable>
        {thread && <Avatar name={thread.other.name} photoUrl={thread.other.photoUrl} size={34} />}
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{thread?.other.name ?? ""}</Text>
        {thread && <Pressable accessibilityRole="button" accessibilityLabel="Chat options" onPress={menu} style={styles.icon}>
          <SymbolView name="line.3.horizontal" size={20} tintColor={colors.cream} />
        </Pressable>}
      </View>
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={8}>
        {state === "loading" ? <StateSlot height={200} tone="dark" state={{ kind: "loading" }} />
          : !thread ? <StateSlot height={200} tone="dark" state={{ kind: "error", message: error ?? "Couldn't open this chat.", onRetry: () => void reload() }} />
          : <ChatView thread={thread} send={send} loadOlder={loadOlder} act={act} onGone={leave}
              renderInvite={(m) => m.invite && <InviteCard card={m.invite} fromMe={m.fromMe} onAnswered={() => void reload()} />} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.searchFaint },
  icon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  body: { flex: 1 },
});
