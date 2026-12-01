import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import type { SocialPlatform } from "@/lib/profile/profileSocials";

/** Each social app's little logo (Font Awesome brand icons; Website = a globe). */
const ICONS: Record<SocialPlatform, string> = {
  instagram: "instagram", facebook: "facebook", youtube: "youtube", tiktok: "tiktok", linkedin: "linkedin",
  x: "x-twitter", threads: "threads", snapchat: "snapchat", strava: "strava", website: "globe",
};

export function SocialIcon({ platform, size = 18, color }: { platform: SocialPlatform; size?: number; color: string }) {
  return platform === "website"
    ? <FontAwesome6 name={ICONS[platform]} size={size} color={color} solid />
    : <FontAwesome6 name={ICONS[platform]} size={size} color={color} brand />;
}
