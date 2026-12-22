import { NativeTabs } from "expo-router/native-tabs";
import { badgeText, useTabBadges } from "~/lib/tabBadges.tsx";
import { colors } from "~/lib/theme.ts";
import { AnnouncementGate } from "~/components/AnnouncementGate.tsx";
import { WhatsNewGate } from "~/components/WhatsNewGate.tsx";
import { NotificationNudge } from "~/components/NotificationNudge.tsx";
import { TestimonialAskGate } from "~/components/testimonials/TestimonialAskGate.tsx";

/**
 * Apple's real iOS tab bar (owner picked B, 2026-11-24): Play · Golf Trips · Profile · Tourneys · Leagues, maroon when
 * selected. Play shows a red badge while round invites are waiting.
 */
export default function TabsLayout() {
  const { play } = useTabBadges();
  const playBadge = badgeText(play);
  return (
    <>
    <NativeTabs tintColor={colors.maroon700}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: "flag", selected: "flag.fill" }} md="flag" />
        <NativeTabs.Trigger.Label>Play</NativeTabs.Trigger.Label>
        {playBadge && <NativeTabs.Trigger.Badge>{playBadge}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="golf-trips">
        <NativeTabs.Trigger.Icon sf="airplane" md="flight" />
        <NativeTabs.Trigger.Label>Golf Trips</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tourneys">
        <NativeTabs.Trigger.Icon sf={{ default: "trophy", selected: "trophy.fill" }} md="emoji_events" />
        <NativeTabs.Trigger.Label>Tourneys</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="leagues">
        <NativeTabs.Trigger.Icon sf={{ default: "person.3", selected: "person.3.fill" }} md="groups" />
        <NativeTabs.Trigger.Label>Leagues</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
    {/* "You're missing the action": asks to turn notifications on when they're off (owner request 2026-11-28). */}
    {/* Scheduled announcements first (holidays, sales, new features), then the notifications ask; one at a time. */}
    {/* After an update: this version's release notes, once (owner 2026-12-21; src/lib/whatsNew.ts). */}
    <WhatsNewGate active />
    <AnnouncementGate active />
    <NotificationNudge active />
    {/* After a milestone, the "Share a Review!" slide-up, once (project_specs.md "Testimonial collector"). */}
    <TestimonialAskGate active />
    </>
  );
}
