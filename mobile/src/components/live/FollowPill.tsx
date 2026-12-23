import { useEffect, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Text } from "~/components/Text.tsx";
import { showToast } from "~/components/Toast.tsx";
import { apiRaw } from "~/lib/api.ts";
import { colors, fonts, radius } from "~/lib/theme.ts";

/**
 * Follow / Following on a trip (owner 2026-12-16, project_specs.md "Balata Live — Follow"). Hidden on my own trip or before
 * it's switched on. Signed out or a failed follow shows a toast (owner 2026-12-22). Used on the Balata Live list and the
 * watch screen's top bar.
 */
type FollowState = { following: boolean; member: boolean; signedIn: boolean };
export function FollowPill({ code }: { code: string }) {
  const [state, setState] = useState<FollowState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void apiRaw<{ ok: boolean } & FollowState>(`/api/watch/${code}/follow`).then(r => {
      if (!active) return;
      if (r.status === 200 && r.body?.ok) setState({ following: r.body.following, member: r.body.member, signedIn: r.body.signedIn !== false });
      // Not logged in on this phone: the pill still shows, and tapping it says to log in.
      else if (r.status === 401) setState({ following: false, member: false, signedIn: false });
    });
    return () => { active = false; };
  }, [code]);
  if (!state || state.member) return null;
  const toggle = async () => {
    if (!state.signedIn) { showToast("Log in to follow."); return; }
    setBusy(true);
    const r = await apiRaw<{ ok: boolean } & FollowState>(`/api/watch/${code}/follow`, { method: state.following ? "DELETE" : "POST" });
    setBusy(false);
    if (r.status === 200 && r.body?.ok) setState({ following: r.body.following, member: r.body.member, signedIn: true });
    else if (r.status === 401) { setState({ ...state, signedIn: false }); showToast("Log in to follow."); }
    else showToast(state.following ? "Couldn't unfollow. Try again." : "Couldn't follow. Try again.");
  };
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: state.following, busy }} disabled={busy} onPress={() => void toggle()}
    hitSlop={4} style={({ pressed }) => [styles.follow, state.following && styles.following, pressed && { opacity: 0.75 }]}>
    <Text style={[styles.followText, state.following && styles.followingText]}>{state.following ? "Following" : "Follow"}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  follow: { minHeight: 36, paddingHorizontal: 16, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.goldBright },
  following: { backgroundColor: colors.goldBright },
  followText: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldBright },
  followingText: { color: colors.page },
});
