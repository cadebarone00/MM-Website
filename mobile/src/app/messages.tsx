import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SearchBar, SearchNote, SearchRow } from "~/components/Search.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { chatTime } from "~/lib/messagesUi.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";
import { useInbox } from "~/lib/useMessages.ts";

/**
 * Messages (project_specs.md "Feature: Messages", 2026-12-01), from the paper plane on Profile: my one-on-one chats,
 * newest first, with a Requests (n) row when people who aren't my friends have written. ?box=request shows Message
 * Requests instead. Checks for new messages every 15 s while shown.
 */
export default function MessagesScreen() {
  useLightStatusBar();
  const { box: boxParam } = useLocalSearchParams<{ box?: string }>();
  const box = boxParam === "request" ? "request" : "inbox";
  const { threads, counts, state, error, reload } = useInbox(box);
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().replace(/^@/, "");
  const shown = words ? threads.filter((t) => t.other.name.toLowerCase().includes(words) || (t.other.username ?? "").toLowerCase().includes(words)) : threads;

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <SymbolView name="arrow.left" size={20} tintColor={colors.cream} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">{box === "request" ? "Message Requests" : "Messages"}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {box === "inbox" && counts.requests > 0 && (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/messages", params: { box: "request" } })} style={styles.requests}>
            <Text style={styles.requestsText}>Requests ({counts.requests})</Text>
            <SymbolView name="chevron.right" size={14} tintColor={colors.goldBright} />
          </Pressable>
        )}
        {box === "request" && <Text style={styles.note}>People who aren't your friends. They won't know you've seen their message until you accept.</Text>}
        {threads.length > 0 && <SearchBar value={query} onChange={setQuery} placeholder="Search messages" />}
        {state === "loading" ? <StateSlot height={160} tone="dark" state={{ kind: "loading" }} />
          : state === "error" ? <StateSlot height={160} tone="dark" state={{ kind: "error", message: error ?? "Couldn't load your messages.", onRetry: () => void reload() }} />
          : threads.length === 0 ? <SearchNote>{box === "request" ? "No message requests." : "No messages yet. Message a golfer from their profile."}</SearchNote>
          : shown.length === 0 ? <SearchNote>No chats match.</SearchNote>
          : shown.map((t) => (
            <SearchRow key={t.other.id} title={t.other.name} person={{ name: t.other.name, photoUrl: t.other.photoUrl }}
              subtitle={`${t.lastFromMe ? "You: " : ""}${t.lastText} · ${chatTime(t.lastAt)}`}
              onPress={() => router.push({ pathname: "/messages/[id]", params: { id: t.other.id } })}
              end={t.unread ? <View style={styles.dot} accessibilityLabel="Unread" /> : undefined} />
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.cream },
  content: { paddingHorizontal: gutter, paddingBottom: 48, gap: 8 },
  requests: { minHeight: minTap, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.searchFaint },
  requestsText: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchFaint, paddingBottom: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.goldBright },
});
