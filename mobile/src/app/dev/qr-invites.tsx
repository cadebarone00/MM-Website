import { useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { InvitableEvent } from "@/lib/platform/qrLinks";
import { qrWebUrl } from "@/lib/platform/qrLinks";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { cardFrame, cardStyles } from "~/components/qr/cardFrame.ts";
import { JoinCard, type JoinSource } from "~/components/qr/JoinCard.tsx";
import { MyFriendQr, type FriendQrSource } from "~/components/qr/MyFriendQr.tsx";
import { gutter } from "~/lib/theme.ts";

/** Dev only (Building blocks → QR Invites, spec 2026-12-08): the Join card and my friend QR on made-up data. */
const EVENTS: InvitableEvent[] = [
  { kind: "round", id: "r1", name: "Pinehurst No. 2", canInvite: true, reason: null },
  { kind: "trip", id: "t1", name: "Bandon Dunes 2027", canInvite: true, reason: null },
  { kind: "trip", id: "t2", name: "Scottsdale Boys Trip", canInvite: false, reason: "Only the organizer can invite" },
  { kind: "tourney", id: "c1", name: "Member-Guest", canInvite: false, reason: "Scoring has started" },
  { kind: "league", id: "l1", name: "Tuesday Night League", canInvite: true, reason: null },
];

export default function QrInvitesSample() {
  const { height } = useWindowDimensions();
  const [view, setView] = useState<"join" | "empty" | "mine">("join");
  const join = useMemo<JoinSource>(() => ({
    events: async () => ({ ok: true, value: view === "empty" ? [] : EVENTS }),
    link: async (kind, id) => ({ ok: true, value: { url: qrWebUrl(kind, kind === "trip" ? "AB12CD-samplekeysamplekeysample" : "ABCDEF"), name: EVENTS.find((e) => e.id === id)?.name ?? "" } }),
  }), [view]);
  const mine = useMemo<FriendQrSource>(() => async () => ({ ok: true, url: qrWebUrl("friend", "sample-token"), expiresAt: new Date(Date.now() + 300_000).toISOString(), name: "Cade Barone" }), []);
  return (
    <SimulatorShell ownsSafeArea title="QR Invites" controls={(
      <SimRow label="Show" items={[["join", "Join"], ["empty", "Join (empty)"], ["mine", "My friend QR"]]} value={view} onChange={setView} />
    )}>
      <FairwayBackground>
        <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title={view === "mine" ? "Add Friends" : "Join"} back tone="dark" /></SafeAreaView>
        <View key={view} style={[cardStyles.card, cardFrame(height)]}>
          {view === "mine" ? <MyFriendQr source={mine} /> : <JoinCard source={join} />}
        </View>
      </FairwayBackground>
    </SimulatorShell>
  );
}

const styles = StyleSheet.create({ header: { paddingHorizontal: gutter } });
