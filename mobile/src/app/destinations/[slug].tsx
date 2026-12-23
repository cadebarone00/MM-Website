import { useEffect, useState } from "react";
import { Image, type ImageSource } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { destinationPageFromJson, type DestinationPage } from "@/lib/platform/destinations";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { apiJson } from "~/lib/api.ts";
import { SAMPLE_DESTINATION_PHOTO, SAMPLE_DESTINATIONS } from "~/lib/sampleDestinations.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter, withAlpha } from "~/lib/theme.ts";

const balataMark = require("../../../assets/brand/balata.png");

type Look = { status: "loading" } | { status: "ready"; page: DestinationPage | null; photo: ImageSource | null } | { status: "error"; message: string };

/**
 * A golf destination (Join page "Check it out"; spec "Destination snapshots on the Join page", owner 2026-12-17): the big
 * photo, our Balata mark + the full photo credit UNDER it (tap = where the photo came from), the place, and Balata's
 * honest Top 10 (tap a course we know = its course page). ?sample=1 = the simulator's pretend place.
 */
export default function DestinationScreen() {
  useLightStatusBar();
  const { slug, sample } = useLocalSearchParams<{ slug: string; sample?: string }>();
  const pretend = sample === "1" ? SAMPLE_DESTINATIONS[slug ?? ""] ?? null : null;
  const [look, setLook] = useState<Look>(pretend ? { status: "ready", page: pretend, photo: SAMPLE_DESTINATION_PHOTO } : { status: "loading" });

  useEffect(() => {
    if (pretend || !slug) return;
    let live = true;
    apiJson<{ destination?: unknown }>(`/api/app/destinations/${encodeURIComponent(slug)}`).then((r) => {
      if (!live) return;
      if (!r.ok) { setLook({ status: "error", message: r.error }); return; }
      const page = destinationPageFromJson(r.body.destination);
      setLook({ status: "ready", page, photo: page?.photoUrl ? { uri: page.photoUrl } : null });
    });
    return () => { live = false; };
  }, [slug, pretend]);

  const page = look.status === "ready" ? look.page : null;
  const photo = look.status === "ready" ? look.photo : null;
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.top}><PageHeader title="" back onBack={() => router.canGoBack() ? router.back() : router.navigate("/golf-trips")} tone="dark" /></View>
      {look.status === "loading" ? <View style={styles.center}><ActivityIndicator color={colors.goldBright} /></View>
        : !page ? (
          <View style={styles.center}>
            <Text style={styles.title}>{look.status === "error" ? "Something went wrong" : "We couldn't find this place"}</Text>
            {look.status === "error" ? <Text style={styles.muted}>{look.message}</Text> : null}
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.photo}>
              {photo
                ? <Image source={photo} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel={`Golf in ${page.name}`} transition={200} />
                : <View style={styles.noPhoto}><SymbolView name="flag.fill" size={28} tintColor={colors.wizardMuted} /></View>}
            </View>
            {/* Under the photo: our mark + the full credit (owner 2026-12-17). Tap = the photo's source page. */}
            <Pressable accessibilityRole={page.sourceUrl ? "link" : "text"} disabled={!page.sourceUrl}
              onPress={() => { if (page.sourceUrl) Linking.openURL(page.sourceUrl).catch(() => {}); }} style={styles.creditRow}>
              <Image source={balataMark} contentFit="contain" style={styles.mark} accessibilityLabel="Balata Pick" />
              <Text style={styles.credit} numberOfLines={2}>{page.credit}</Text>
            </Pressable>
            <View style={styles.body}>
              <Text style={styles.place} accessibilityRole="header">{page.name}</Text>
              <Text style={styles.subtitle}>{`Top ${page.list.length} golf courses in ${page.short}`}</Text>
              {pretend ? <Text style={styles.muted}>Sample: not our real list.</Text> : null}
              <View style={styles.list}>
                {page.list.map((row) => {
                  const ref = row.courseRef;
                  return (
                    <Pressable key={row.rank} accessibilityRole={ref ? "button" : "text"} disabled={!ref}
                      onPress={() => { if (ref) router.push({ pathname: "/courses/[ref]", params: { ref, name: row.name } }); }}
                      style={({ pressed }) => pressed && styles.pressed}>
                      <LiftedBox outline="none" contentStyle={styles.row}>
                        <View style={styles.rank}><Text style={styles.rankText}>{row.rank}</Text></View>
                        <View style={styles.flex}>
                          <Text style={styles.course} numberOfLines={1}>{courseDisplayName(row.name) || row.name}</Text>
                          {row.blurb ? <Text style={styles.muted} numberOfLines={2}>{row.blurb}</Text> : null}
                        </View>
                        {ref ? <SymbolView name="chevron.right" size={12} tintColor={colors.wizardMuted} /> : null}
                      </LiftedBox>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.footnote}>Balata&apos;s own ranking. Money never changes it.</Text>
            </View>
          </ScrollView>
        )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  top: { paddingHorizontal: gutter },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: gutter },
  content: { paddingBottom: 48 },
  photo: { height: 240, backgroundColor: withAlpha(colors.black, 0.25), overflow: "hidden" },
  noPhoto: { flex: 1, alignItems: "center", justifyContent: "center" },
  creditRow: { minHeight: 30, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: gutter, paddingVertical: 6, backgroundColor: withAlpha(colors.black, 0.22) },
  mark: { width: 52, height: 17, tintColor: colors.cream },
  credit: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted },
  body: { paddingHorizontal: gutter, paddingTop: 16, gap: 4 },
  place: { fontFamily: fonts.bold, fontSize: 28, color: colors.cream },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream, textAlign: "center" },
  subtitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.wizardMuted },
  list: { gap: 8, marginTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  rank: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  rankText: { fontFamily: fonts.bold, fontSize: 14, color: colors.page },
  flex: { flex: 1, minWidth: 0 },
  course: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  footnote: { marginTop: 16, fontFamily: fonts.regular, fontSize: 12, color: colors.wizardMuted, textAlign: "center" },
  pressed: { opacity: 0.85 },
});
