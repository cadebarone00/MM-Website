import { useTripColors } from "~/lib/tripModContext.ts";
import { useCallback, useState } from "react";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { applyPreferenceChange, type PreferenceChange, type Preferences } from "@/lib/profile/preferences";
import { notificationsOn } from "@/lib/notifications/catalog";
import { GolfSettings } from "./GolfSettings.tsx";
import { clearSeen, TOUR_SEEN_KEY } from "@/lib/platform/tripTour";
import { Button } from "~/components/Button.tsx";
import { TripAreaHeader } from "~/components/trips/TripAreaHeader.tsx";
import { ChangePassword, Devices } from "~/components/settings/AccountParts.tsx";
import { PhoneNotifications } from "~/components/settings/PhoneNotifications.tsx";
import { PhoneAccess } from "~/components/settings/PhoneAccess.tsx";
import { SettingsError, SettingsNote, SettingsRow, SettingsSection, SettingsText, SettingsToggle } from "~/components/settings/SettingsParts.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { apiGet, apiJson, shareUrl } from "~/lib/api.ts";
import { useAuth } from "~/lib/auth.tsx";
import { answeredOffer, type OrganizerOffer } from "~/lib/settingsUi.ts";
import { turnOffPush } from "~/lib/push.ts";
import { forgetIslandTokens } from "~/lib/myLiveActivity.ts";
import { supabase } from "~/lib/supabase.ts";
import { loadSeenStore, seenStore } from "~/lib/tripDraft.ts";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type SettingsData = { signedIn: boolean; email: string | null; preferences: Preferences | null; contentAdmin: boolean; offers: OrganizerOffer[] };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: SettingsData };

/** Sign out: this phone stops getting that person's notifications first. */
const signOut = async () => { await turnOffPush(); await forgetIslandTokens(); await supabase.auth.signOut(); };
const openSite = (path: string) => { void Linking.openURL(shareUrl(path)); };

/**
 * Settings (website SettingsView; project_specs.md "Expo app Step 3", part 3d): Account, Notifications, Golf
 * preferences, Organizer, Tutorials, Help & legal, Sign out. Claude's call: Appearance (dark mode) waits for the look pass.
 */
export type SettingsArea = "all" | "app" | "golf" | "account" | "notifications" | "resources" | "help";
export default function Settings({ onBack, area = "all", onLeave }: { onBack?: () => void; area?: SettingsArea; onLeave?: () => void } = {}) {
  const tripColors = useTripColors();
  useLightStatusBar();
  const { session } = useAuth();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);
  const [offers, setOffers] = useState<OrganizerOffer[]>([]);
  const [offerBusy, setOfferBusy] = useState<string | null>(null);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logOutError, setLogOutError] = useState<string | null>(null);
  async function logOut() {
    setLoggingOut(true); setLogOutError(null);
    try {
      await turnOffPush(); await forgetIslandTokens();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onLeave?.(); // close the menu this page slid in from
    } catch { setLogOutError("Couldn't log out. Please try again."); }
    finally { setLoggingOut(false); }
  }

  const fetchSettings = useCallback(async () => {
    const r = await apiGet<SettingsData>("/api/app/profile?view=settings");
    if (!r.ok) { setLoad({ status: "error", message: r.error }); return; }
    setLoad({ status: "ok", data: r.data });
    setPrefs(r.data.preferences);
    setOffers(r.data.offers ?? []);
  }, []);
  useFocusEffect(useCallback(() => { void fetchSettings(); }, [fetchSettings]));
  const refresh = async () => { setRefreshing(true); await fetchSettings(); setRefreshing(false); };

  /** One change saves straight away; a failed save puts the old value back. */
  async function change(next: PreferenceChange) {
    if (!prefs) return;
    const before = prefs;
    setPrefs(applyPreferenceChange(prefs, next)); setPrefError(null);
    const r = await apiJson("/api/account/preferences", { method: "PUT", body: next });
    if (!r.ok) { setPrefs(before); setPrefError(r.error || "That didn't save. Try again."); }
  }

  async function answer(tripId: string, accept: boolean) {
    setOfferBusy(tripId); setOfferError(null);
    const r = await apiJson(`/api/golf-trips/${tripId}/organizer-handoff`, { method: "PATCH", body: { accept } });
    setOfferBusy(null);
    if (r.ok) setOffers((list) => list.map((o) => o.tripId === tripId ? answeredOffer(o, accept) : o));
    else setOfferError(r.error || "That didn't save. Try again.");
  }

  async function replayTour() {
    const account = session?.user.id ?? "";
    await loadSeenStore([TOUR_SEEN_KEY]);
    clearSeen(TOUR_SEEN_KEY, account, seenStore);
    if (onLeave) { onLeave(); setTimeout(() => router.push("/trips/new"), 400); }
    else router.push("/trips/new");
  }

  const title = { all: "Settings", app: "App Settings", golf: "Golf Settings", account: "Account & Security", notifications: "Notifications", resources: "Resources", help: "Help" }[area];
  // Same header as Trip Settings (owner 2026-12-10): chevron back, big title on the left.
  const header = <TripAreaHeader title={title} backLabel="Back" onBack={onBack ?? (() => router.back())} />;
  if (load.status !== "ok") {
    return (
      <SafeAreaView style={[styles.page, { backgroundColor: tripColors.page }]} edges={["top"]}>
        {header}
        <View style={styles.gutter}>
          <StateSlot height={240} tone="dark" state={load.status === "loading" ? { kind: "loading" }
            : { kind: "error", message: load.message, onRetry: () => { setLoad({ status: "loading" }); void fetchSettings(); } }} />
          <Button label="Sign out" variant="secondaryOnDark" onPress={() => { void signOut(); }} />
        </View>
      </SafeAreaView>
    );
  }
  const { data } = load;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: tripColors.page }]} edges={["top"]}>
      {header}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.goldBright} />}>
        {(area === "all" || area === "account") && <SettingsSection title="Account">
          <SettingsRow label="Email" detail={data.email ?? "—"} />
          <ChangePassword />
          <Devices />
          <SettingsRow label="Blocked golfers" onPress={() => { if (onLeave) { onLeave(); setTimeout(() => router.push("/settings/blocked"), 400); } else router.push("/settings/blocked"); }} />
        </SettingsSection>}


        {/* App Settings = this phone (owner 2026-12-21): notifications, Live Activities and every kind of access in one place. */}
        {(area === "all" || area === "app" || area === "notifications") && <SettingsSection title="Notifications">
          <PhoneNotifications />
          {/* One On / Off switch, phone only (owner 2026-12-13, was All / Important / Big moments / None; no notification
              emails). Not picked yet = On. Off = nothing at all. */}
          {!prefs ? <SettingsNote>Notification settings are coming soon.</SettingsNote>
            : <SettingsToggle label="Notifications" note={notificationsOn(prefs.notificationLevel) ? "You get every Balata notification." : "You won't get any Balata notifications."}
                value={notificationsOn(prefs.notificationLevel)} onChange={(on) => void change({ notificationLevel: on ? "all" : "none" })} />}
        </SettingsSection>}

        {(area === "all" || area === "app") && <SettingsSection title="This Phone">
          <PhoneAccess />
        </SettingsSection>}

        {/* Golf preferences moved to ☰ → Golf Settings (2026-11-28), with the round presets. */}
        {(area === "all" || area === "golf") && <GolfSettings prefs={prefs} error={prefError} change={(next) => void change(next)} />}

        {/* Organizer offers live with Golf Settings (owner 2026-12-21: App Settings is about the phone). */}
        {(area === "all" || area === "golf") && <SettingsSection title="Organizer">
          <SettingsNote>When you organize a tournament or trip, your organizer tools live here.</SettingsNote>
          {offers.length === 0 ? <SettingsRow label="Organizer offers" detail="No offers right now" last={!data.contentAdmin} /> : offers.map((offer) => (
            <View key={offer.tripId} style={styles.offer}>
              <SettingsText>{`${offer.fromName} asked you to take over ${offer.tripName} if they delete their account.`}</SettingsText>
              {offer.accepted && <SettingsNote>You accepted. You&apos;ll become the organizer if they delete their account.</SettingsNote>}
              {offer.declined && <SettingsNote>You declined.</SettingsNote>}
              {!offer.accepted && <Button label="Accept" onPress={() => void answer(offer.tripId, true)} disabled={offerBusy === offer.tripId} />}
              {!offer.declined && <Button label="Decline" variant="secondaryOnDark" onPress={() => void answer(offer.tripId, false)} disabled={offerBusy === offer.tripId} />}
            </View>
          ))}
          {offerError && <SettingsError>{offerError}</SettingsError>}
          {data.contentAdmin && <SettingsRow label="Content team" detail="On the website" last onPress={() => openSite("/settings/content-team")} />}
        </SettingsSection>}

        {(area === "all" || area === "resources") && <SettingsSection title="Tutorials">
          <SettingsRow label="Golf Trips" detail="Guided tour" last onPress={() => void replayTour()} />
        </SettingsSection>}

        {(area === "all" || area === "help") && <SettingsSection title="Help & legal">
          <SettingsRow label="Contact us" onPress={() => openSite("/contact")} />
          <SettingsRow label="Terms of Service" onPress={() => openSite("/terms")} />
          <SettingsRow label="Privacy Policy" onPress={() => openSite("/privacy")} />
          <SettingsRow label="Community Guidelines" onPress={() => openSite("/guidelines")} />
          <SettingsRow label="App version" detail={Constants.expoConfig?.version ?? "—"} last />
        </SettingsSection>}

        {(area === "all" || area === "account") && <View style={styles.accountActions}>
          {!!logOutError && <Text accessibilityRole="alert" style={styles.logOutError}>{logOutError}</Text>}
          <Button label="Log out" variant="secondaryOnDark" loading={loggingOut} onPress={() => void logOut()} />
          <Button label="Delete account" variant="danger" onPress={() => { if (onLeave) { onLeave(); setTimeout(() => router.push("/settings/delete-account"), 400); } else router.push("/settings/delete-account"); }} />
        </View>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  gutter: { paddingHorizontal: gutter },
  logOutError: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon },
  accountActions: { marginTop: "auto", gap: 12, paddingTop: 24 },
  content: { flexGrow: 1, gap: 14, padding: gutter, paddingBottom: 64 },
  notification: { gap: 2, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  offer: { gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
});
