import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useEffect, useState } from "react";
import { ScrollView as RNScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RoundsTab, StatsTab } from "~/components/profile/ProfileTabs.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet } from "~/lib/api.ts";
import type { MyProfileReply, ProfileModel } from "~/lib/profileTypes.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type UserReply = { status: "not-found" } | { status: "self" } | { status: "ok"; profile: ProfileModel };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; profile: ProfileModel };

const PAGES = ["Scores", "Stats"] as const;

/**
 * Predict → tap a player's name (owner 2026-12-02, project_specs.md "Predict: tap a player's name"): their past scores,
 * then swipe for every stat. The same profile reply (and privacy) as their profile page; my own name loads my profile.
 */
export function PredictPlayerSheet({ name, username, onClose }: { name: string; username: string; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let live = true;
    void (async () => {
      const user = await apiGet<UserReply>(`/api/app/profile?view=user&username=${encodeURIComponent(username)}`);
      if (!live) return;
      if (!user.ok) { setLoad({ status: "error", message: user.error }); return; }
      if (user.data.status === "ok") { setLoad({ status: "ok", profile: user.data.profile }); return; }
      if (user.data.status === "not-found") { setLoad({ status: "error", message: "That profile wasn't found." }); return; }
      const mine = await apiGet<MyProfileReply>("/api/app/profile");
      if (!live) return;
      setLoad(mine.ok && mine.data.page?.status === "ok" ? { status: "ok", profile: mine.data.page.profile } : { status: "error", message: "Couldn't load your profile." });
    })();
    return () => { live = false; };
  }, [username]);

  const profile = load.status === "ok" ? load.profile : null;
  const hidden = profile && profile.access === "private" && !profile.isOwner;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <SheetClose onPress={onClose} />
        </View>
        {!profile ? (
          <StateSlot height={240} tone="dark" state={load.status === "loading" ? { kind: "loading" } : { kind: "error", message: load.status === "error" ? load.message : "Couldn't load." }} />
        ) : hidden ? (
          <Text style={styles.quiet}>Private</Text>
        ) : (
          <>
            <Text style={styles.pageTitle}>{PAGES[page]}</Text>
            <View style={styles.flex} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
              {width > 0 && (
                <RNScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
                  <ScrollView style={{ width }} contentContainerStyle={styles.content}><RoundsTab profile={profile} /></ScrollView>
                  <ScrollView style={{ width }} contentContainerStyle={styles.content}><StatsTab profile={{ ...profile, isOwner: false }} /></ScrollView>
                </RNScrollView>
              )}
            </View>
            {/* Page dots at the bottom (owner 2026-12-02: black). */}
            <View style={styles.dots} accessibilityLabel={`${PAGES[page]}, page ${page + 1} of ${PAGES.length}`}>
              {PAGES.map((p, i) => <View key={p} style={[styles.dot, i === page && styles.dotOn]} />)}
            </View>
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  pageTitle: { paddingHorizontal: gutter, paddingBottom: 8, fontFamily: fonts.capsSemibold, fontSize: 13, letterSpacing: 1, color: colors.avatarGold },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, paddingVertical: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.3)" },
  dotOn: { backgroundColor: "#000" },
  flex: { flex: 1 },
  content: { paddingBottom: 40, gap: 12 },
  quiet: { marginTop: 40, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
