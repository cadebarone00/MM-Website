import { useCallback, useEffect, useState } from "react";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { postedAgo, type AppFeedPost } from "@/lib/feed/feedPosts";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { apiJson } from "~/lib/api.ts";
import { pushRoute } from "~/lib/pushRoutes.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/**
 * Play home's Feed (project_specs.md "Play home: Invites + On The Range side by side, and the Feed"): posts we write on
 * the website's /admin → Feed posts, newest first. The "Feed" title sits on the page (no box around the section); each
 * post is its own no-outline lifted box. Reloads whenever Play is shown.
 */
export function Feed() {
  const [posts, setPosts] = useState<AppFeedPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => {
    let live = true;
    const refresh = () => void apiJson<{ posts?: AppFeedPost[] }>("/api/app/feed").then((reply) => {
      if (!live) return;
      setFailed(!reply.ok);
      if (reply.ok) setPosts(Array.isArray(reply.body.posts) ? reply.body.posts : []);
    });
    refresh();
    const timer = setInterval(refresh, 60_000);
    return () => { live = false; clearInterval(timer); };
  }, []));

  return (
    <View style={styles.section}>
      <Text style={styles.title} accessibilityRole="header">Feed</Text>
      {posts === null && !failed ? <Text style={styles.quiet}>Loading…</Text>
        : failed && !posts?.length ? <Text style={styles.quiet}>Couldn&apos;t load the feed.</Text>
        : !posts?.length ? null
        : posts.map((post) => <FeedPostCard key={post.id} post={post} />)}
      <NewYearPost />
    </View>
  );
}

/** Countdown to New Year's Day at midnight in the viewer's time zone. */
function NewYearPost() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.floor((new Date(2027, 0, 1).getTime() - now) / 1000));
  const units = [[Math.floor(remaining / 86400), "DAYS"], [Math.floor(remaining / 3600) % 24, "HOURS"], [Math.floor(remaining / 60) % 60, "MIN"], [remaining % 60, "SEC"]] as const;
  return <LiftedBox outline="none" corner={0} contentStyle={styles.launchCard}>
    <View style={styles.launchHero}>
      <Text style={styles.launchEyebrow}>A NEW YEAR. A NEW GAME.</Text>
      <Text style={styles.launchYear}>2027</Text>
      <Text style={styles.launchHeadline}>IS OUR YEAR.</Text>
      <View style={styles.launchRule} />
      <Text style={styles.launchSubhead}>THE COUNTDOWN TO BALATA</Text>
      {remaining > 0 ? <View style={styles.countdown} accessible accessibilityLabel={`Countdown to New Year's Day: ${units.map(([value, label]) => `${value} ${label.toLowerCase()}`).join(", ")}`}>
        {units.map(([value, label]) => <View key={label} style={styles.countUnit}><Text style={styles.countNumber}>{String(value).padStart(2, "0")}</Text><Text style={styles.countLabel}>{label}</Text></View>)}
      </View> : <Text style={styles.newYear}>HAPPY NEW YEAR</Text>}
    </View>
    <View style={styles.launchWords}>
      <Text style={styles.launchTag}>COMING SOON  ·  JANUARY 2027</Text>
      <Text style={styles.postTitle}>Your New Year’s resolution: download Balata.</Text>
      <Text style={styles.postBody}>More rounds. More competition. More memories with your people. We’re aiming to launch on New Year’s Day—and we can’t wait to make 2027 our year together.</Text>
      <Text style={styles.launchNote}>Launch date is tentative.</Text>
    </View>
  </LiftedBox>;
}

/** One post: optional picture, title, text, optional button, and when it was posted. Also in Building blocks. */
export function FeedPostCard({ post, now = Date.now() }: { post: AppFeedPost; now?: number }) {
  const open = () => {
    if (!post.button) return;
    if (post.button.action === "link") void Linking.openURL(post.button.target);
    else router.push(pushRoute(post.button.target));
  };
  return (
    <LiftedBox outline="none" corner={0} contentStyle={styles.post}>
      {post.imageUrl && <Image source={{ uri: post.imageUrl }} style={styles.picture} contentFit="contain" transition={150} accessibilityIgnoresInvertColors />}
      <View style={styles.words}>
        <Text style={styles.postTitle}>{post.title}</Text>
        {!!post.body && <Text style={styles.postBody}>{post.body}</Text>}
        {post.button && <Pressable accessibilityRole={post.button.action === "link" ? "link" : "button"} onPress={open} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
          <Text style={styles.buttonText}>{post.button.label}</Text>
        </Pressable>}
        <Text style={styles.when}>{postedAgo(post.publishedAt, now)}</Text>
      </View>
    </LiftedBox>
  );
}

const styles = StyleSheet.create({
  launchCard: { overflow: "hidden" },
  launchHero: { alignItems: "center", paddingHorizontal: 16, paddingTop: 28, paddingBottom: 24, backgroundColor: "#3b0c17" },
  launchEyebrow: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 2, color: colors.avatarGold },
  launchYear: { fontFamily: fonts.bold, fontSize: 72, lineHeight: 85, color: colors.cream },
  launchHeadline: { fontFamily: fonts.capsBold, fontSize: 19, letterSpacing: 4, color: colors.avatarGold },
  launchRule: { width: 40, height: 1, backgroundColor: colors.avatarGold, marginVertical: 18 },
  launchSubhead: { fontFamily: fonts.capsSemibold, fontSize: 10, letterSpacing: 1.4, color: colors.cream },
  countdown: { flexDirection: "row", alignSelf: "stretch", justifyContent: "space-evenly", marginTop: 16 },
  countUnit: { alignItems: "center", minWidth: 45 },
  countNumber: { fontFamily: fonts.bold, fontSize: 27, color: colors.cream },
  countLabel: { fontFamily: fonts.capsSemibold, fontSize: 9, letterSpacing: 1, color: colors.avatarGold },
  newYear: { fontFamily: fonts.capsBold, fontSize: 18, color: colors.avatarGold, marginTop: 16 },
  launchWords: { padding: 16, gap: 9 },
  launchTag: { fontFamily: fonts.capsSemibold, fontSize: 10, letterSpacing: 1, color: colors.avatarGold },
  launchNote: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.6)" },
  section: { marginTop: 20, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, marginHorizontal: gutter },
  quiet: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, marginHorizontal: gutter },
  post: { overflow: "hidden" },
  picture: { width: "100%", aspectRatio: 1, backgroundColor: "#25070d" },
  words: { padding: 16, gap: 8 },
  postTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 23, color: colors.cream },
  postBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: "rgba(251,248,241,0.82)" },
  button: { minHeight: 42, marginTop: 4, borderRadius: radius.control, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  buttonText: { fontFamily: fonts.capsBold, fontSize: 14, color: colors.avatarGold },
  when: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.4, color: "rgba(251,248,241,0.5)", textTransform: "uppercase" },
});
