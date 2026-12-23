import { useCallback, useState } from "react";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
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
    </View>
  );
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
        <View style={styles.footer}>
          <Text style={styles.when}>{postedAgo(post.publishedAt, now)}</Text>
          {post.sponsored && <Text style={styles.sponsored}>Sponsored Post</Text>}
        </View>
      </View>
    </LiftedBox>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 20, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, marginHorizontal: gutter },
  quiet: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk, marginHorizontal: gutter },
  post: { overflow: "hidden" },
  picture: { width: "100%", aspectRatio: 1, backgroundColor: colors.boardBottom },
  words: { padding: 16, gap: 8, backgroundColor: colors.cream },
  postTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 23, color: colors.fairway800 },
  postBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.fairway500 },
  button: { minHeight: 42, marginTop: 4, borderRadius: radius.control, borderWidth: 1, borderColor: colors.fairway800, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  buttonText: { fontFamily: fonts.bold, fontSize: 14, color: colors.fairway800 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sponsored: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: colors.inkMuted, textTransform: "uppercase" },
  when: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.fairway500, opacity: 0.7, textTransform: "uppercase" },
});
