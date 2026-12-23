import { useCallback, useEffect, useRef, useState } from "react";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { SHARE_ICON } from "~/lib/shareLink.ts";
import { router, useFocusEffect } from "expo-router";
import { Animated, Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "~/components/Avatar.tsx";
import { FeedbackForm } from "~/components/FeedbackForm.tsx";
import { apiGet } from "~/lib/api.ts";
import { supabase } from "~/lib/supabase.ts";
import { useMessageBadge } from "~/lib/useMessages.ts";
import { useActivityBadge } from "~/lib/useActivityBadge.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, motion, radius } from "~/lib/theme.ts";
import { useReduceMotion } from "~/lib/motion.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import Settings, { type SettingsArea } from "~/components/settings/SettingsScreen.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { showToast, ToastHost } from "~/components/Toast.tsx";

/** Older trip shortcut names (vector icons) still passed by callers, drawn as the closest SF Symbol. */
const SHORTCUT_SYMBOLS = {
  "people-outline": "person.2", "calendar-outline": "calendar", "trophy-outline": "trophy", "sparkles-outline": "sparkles", "newspaper-outline": "newspaper",
} as const satisfies Record<string, SFSymbol>;
type ShortcutIcon = SFSymbol | keyof typeof SHORTCUT_SYMBOLS;
const shortcutSymbol = (icon: ShortcutIcon): SFSymbol => (icon in SHORTCUT_SYMBOLS ? SHORTCUT_SYMBOLS[icon as keyof typeof SHORTCUT_SYMBOLS] : icon as SFSymbol);

type Identity = { displayName: string; username: string; avatarSrc: string | null };
type Reply = { page?: { status: string; profile?: { identity: Identity } } };

export function PlayMenu({ visible, onClose, exit, leave, tripShortcuts }: { visible: boolean; onClose: () => void; exit?: { label: string; onPress: () => void }; leave?: { label: string; onPress: () => void }; tripShortcuts?: { label: string; icon: ShortcutIcon; onPress: () => void; card?: boolean }[] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [identity, setIdentity] = useState<Identity | null>(null);
  const unread = useMessageBadge();
  const newActivity = useActivityBadge(visible);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsArea, setSettingsArea] = useState<SettingsArea | "feedback">("app");
  const progress = useRef(new Animated.Value(0)).current;
  const drawerProgress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.87, 400);
  // Reduce Motion: the menu and its pages appear and go instantly (no slide).
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(drawerProgress, { toValue: 1, duration: reduceMotion ? 0 : motion.slow, useNativeDriver: true }).start();
    } else {
      Animated.timing(drawerProgress, { toValue: 0, duration: reduceMotion ? 0 : motion.base, useNativeDriver: true }).start(({ finished }) => {
        if (finished) { setMounted(false); setShowSettings(false); }
      });
    }
  }, [visible, drawerProgress, reduceMotion]);
  useFocusEffect(useCallback(() => {
    if (!visible) return;
    let active = true;
    void apiGet<Reply>("/api/app/profile").then((reply) => {
      if (active) setIdentity(reply.ok && reply.data?.page?.status === "ok" ? reply.data.page.profile?.identity ?? null : null);
    });
    return () => { active = false; };
  }, [visible]));
  // Drills moved from this menu to Play home's Drills box (owner 2026-12-12).
  const open = (destination: SettingsArea | "feedback" | "/activity" | "/profile" | "/messages") => {
    if (destination === "/profile") { onClose(); router.navigate(destination); return; }
    if (destination === "/messages") { onClose(); router.push(destination); return; }
    if (destination === "/activity") { onClose(); router.push(destination); return; }
    progress.setValue(0);
    setSettingsArea(destination);
    setShowSettings(true);
    Animated.timing(progress, { toValue: 1, duration: reduceMotion ? 0 : motion.slow, useNativeDriver: true }).start();
  };
  // Back from a settings page (owner 2026-12-17: "no way to get back to home"): straight to the page under the menu.
  const home = () => { setShowSettings(false); onClose(); };
  const items: { label: string; icon: SFSymbol; action: () => void }[] = [
    { label: "App Settings", icon: "gearshape", action: () => open("app") },
    { label: "Golf Settings", icon: "figure.golf", action: () => open("golf") },
    { label: "Account & Security", icon: "checkmark.shield", action: () => open("account") },
    { label: "Resources", icon: "book", action: () => open("resources") },
    { label: "Help", icon: "questionmark.circle", action: () => open("help") },
    { label: "Feedback", icon: "ellipsis.bubble", action: () => open("feedback") },
  ];
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={showSettings ? home : onClose}>
      <SafeAreaProvider>
        <View style={styles.overlay}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: drawerProgress }]} />
          <Pressable accessibilityRole="button" accessibilityLabel="Close Menu" onPress={onClose} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: drawerProgress.interpolate({ inputRange: [0, 1], outputRange: [-drawerWidth, 0] }) }] }]}>
            <SafeAreaView style={styles.page}>
              <ScrollView contentContainerStyle={styles.content}>
                {/* Profile box, then Messages + Activity side by side in their own boxes, icon next to the word. Friends left
                    the menu (the header icon opens it); Messages moved here from the Profile paper plane and Activity from
                    the list below (owner 2026-12-10). */}
                <GoldBox>
                  <Pressable accessibilityRole="button" accessibilityLabel="Open Your Profile" onPress={() => open("/profile")} style={({ pressed }) => [styles.identity, pressed && { opacity: 0.6 }]}>
                    <Avatar name={identity?.displayName ?? ""} photoUrl={identity?.avatarSrc ?? null} size={54} blank={!identity} />
                    <View style={styles.identityText}><Text style={styles.username} numberOfLines={1}>{identity?.displayName || identity?.username || "Your Profile"}</Text>{!!identity?.username && <Text style={styles.handle} numberOfLines={1}>@{identity.username}</Text>}</View>
                    <SymbolView name="chevron.right" size={20} tintColor={colors.gold} />
                  </Pressable>
                </GoldBox>
                <View style={styles.quickRow}>
                  <Pressable accessibilityRole="button" accessibilityLabel={unread ? `Messages, ${unread} new` : "Messages"} onPress={() => open("/messages")} style={({ pressed }) => [styles.quickCell, pressed && { opacity: 0.6 }]}>
                    <LiftedBox outline="none" contentStyle={styles.quickBox}>
                      <SymbolView name="paperplane" size={20} tintColor={colors.goldBright} />
                      <Text style={styles.quickText} numberOfLines={1}>Messages</Text>
                    </LiftedBox>
                    {unread > 0 && <View style={styles.quickBadge}><Text style={styles.quickBadgeText}>{unread > 9 ? "9+" : unread}</Text></View>}
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={newActivity ? `Activity, ${newActivity} new` : "Activity"} onPress={() => open("/activity")} style={({ pressed }) => [styles.quickCell, pressed && { opacity: 0.6 }]}>
                    <LiftedBox outline="none" contentStyle={styles.quickBox}>
                      <SymbolView name="bell" size={20} tintColor={colors.goldBright} />
                      <Text style={styles.quickText} numberOfLines={1}>Activity</Text>
                    </LiftedBox>
                    {newActivity > 0 && <View style={styles.quickBadge}><Text style={styles.quickBadgeText}>{newActivity > 9 ? "9+" : newActivity}</Text></View>}
                  </Pressable>
                </View>
                {/* Card shortcuts (owner 2026-12-14: Lobby): a full-width card, icon left of the label, like Messages / Activity. */}
                {tripShortcuts?.filter((shortcut) => shortcut.card).map((shortcut) => <Pressable key={shortcut.label} accessibilityRole="button" accessibilityLabel={shortcut.label} onPress={shortcut.onPress} style={({ pressed }) => [styles.cardShortcut, pressed && { opacity: 0.6 }]}>
                  <LiftedBox outline="none" contentStyle={[styles.quickBox, styles.cardShortcutBox]}>
                    <SymbolView name={shortcutSymbol(shortcut.icon)} size={20} tintColor={colors.goldBright} />
                    <Text style={styles.quickText} numberOfLines={1}>{shortcut.label}</Text>
                  </LiftedBox>
                </Pressable>)}
                {!!tripShortcuts?.filter((shortcut) => !shortcut.card).length && <View style={styles.shortcuts}>{tripShortcuts.filter((shortcut) => !shortcut.card).map((shortcut) => <Pressable key={shortcut.label} accessibilityRole="button" accessibilityLabel={shortcut.label} onPress={shortcut.onPress} style={({ pressed }) => [styles.shortcut, pressed && { opacity: 0.6 }]}><SymbolView name={shortcutSymbol(shortcut.icon)} size={26} tintColor={colors.avatarGold} /><Text style={styles.shortcutText} numberOfLines={1}>{shortcut.label}</Text></Pressable>)}</View>}
                <View style={styles.listGap} />
                {items.map(({ label, icon, action }) => <Pressable key={label} accessibilityRole="button" onPress={action} style={styles.item}>
                  <SymbolView name={icon} size={24} tintColor={colors.goldBright} /><Text style={styles.itemText}>{label}</Text>
                </Pressable>)}
                {/* A player (not the organizer) can take themselves out of a tourney or league for good (project_specs.md, "Leave a Tourney or League"). */}
                {leave && <Pressable accessibilityRole="button" onPress={leave.onPress} style={styles.leave}><Text style={styles.leaveText}>{leave.label}</Text></Pressable>}
              </ScrollView>
              <View style={styles.footer}>
                {exit && <Pressable accessibilityRole="button" onPress={exit.onPress} style={styles.logout}><Text style={styles.logoutText}>{exit.label}</Text></Pressable>}
                <Pressable accessibilityRole="button" accessibilityLabel="Share Balata" onPress={() => showToast("Sharing will be available after app release")} style={({ pressed }) => [styles.shareOuter, pressed && { opacity: 0.6 }]}>
                  <LiftedBox outline="none" corner={radius.control} contentStyle={styles.share}>
                    <SymbolView name={SHARE_ICON} size={20} weight="semibold" tintColor={colors.goldBright} /><Text style={styles.shareText}>Share Balata</Text>
                  </LiftedBox>
                </Pressable>
              </View>
            </SafeAreaView>
          </Animated.View>
          {showSettings && <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }] }]}>{settingsArea === "feedback" ? <FeedbackForm onBack={home} /> : <Settings area={settingsArea} onBack={home} onLeave={() => { setShowSettings(false); onClose(); }} />}</Animated.View>}
          <ToastHost />
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  overlay: { flex: 1 },
  backdrop: { backgroundColor: colors.sheetBackdrop },
  drawer: { flex: 1, backgroundColor: colors.darkBackground },
  page: { flex: 1 },
  content: { paddingHorizontal: gutter, paddingTop: 18, paddingBottom: 16 },
  footer: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 12 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  quickRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  quickCell: { flex: 1 },
  cardShortcut: { marginTop: 12 },
  cardShortcutBox: { justifyContent: "flex-start", paddingHorizontal: 16 },
  // Match-card lift (no outline) filled with the light green: control is the lighter green in the normal palette, raised the darker maroon in The Maroon Masters (owner 2026-12-10).
  quickBox: { minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 10, backgroundColor: colors === defaultColors ? colors.control : colors.raised },
  quickText: { flexShrink: 1, color: colors.cream, fontFamily: fonts.semibold, fontSize: 15 },
  // New messages / activity: gold circle, dark green number, on the box's top-left corner (owner 2026-12-10).
  quickBadge: { position: "absolute", top: -6, left: -6, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  quickBadgeText: { color: colors.darkBackground, fontFamily: fonts.bold, fontSize: 11 },
  identityText: { flex: 1 },
  username: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 20 },
  handle: { color: colors.wizardMuted, fontFamily: fonts.regular, fontSize: 14 },
  shortcuts: { flexDirection: "row", gap: 8, marginTop: 12 },
  // Trip shortcuts (owner 2026-11-27): an icon with a very small word under it, no boxes.
  shortcut: { flex: 1, minHeight: 56, paddingVertical: 6, alignItems: "center", justifyContent: "center", gap: 5 },
  shortcutText: { color: colors.cream, fontFamily: fonts.semibold, fontSize: 11, textAlign: "center" },
  listGap: { height: 30 }, // 16 points more space above App Settings through Feedback.
  item: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 14 },
  itemText: { flex: 1, color: colors.cream, fontFamily: fonts.semibold, fontSize: 16 },
  logout: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: colors.wizardFill },
  logoutText: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 16 },
  leave: { marginTop: 10, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: colors.errorOnMaroon },
  leaveText: { color: colors.errorOnMaroon, fontFamily: fonts.semibold, fontSize: 16 },
  shareOuter: { marginTop: 10 },
  share: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "rgba(212, 175, 95, 0.12)" },
  shareText: { color: colors.goldBright, fontFamily: fonts.semibold, fontSize: 16 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
