import { StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FairwayBackground } from "~/components/FairwayBackground.tsx";
import { PageHeader } from "~/components/PageHeader.tsx";
import { cardFrame, cardStyles } from "~/components/qr/cardFrame.ts";
import { MyFriendQr } from "~/components/qr/MyFriendQr.tsx";
import { useLightStatusBar } from "~/lib/statusBar.ts";
import { gutter } from "~/lib/theme.ts";

/** Friends → Add Friends (spec "QR Invites" 2026-12-08): my friend QR in the same card as Friends, over the fairway. */
export default function MyFriendQrPage() {
  useLightStatusBar();
  const { height } = useWindowDimensions();
  return (
    <FairwayBackground>
      <SafeAreaView edges={["top"]} style={styles.header}><PageHeader title="Add Friends" back tone="dark" /></SafeAreaView>
      <View style={[cardStyles.card, cardFrame(height)]}><MyFriendQr /></View>
    </FairwayBackground>
  );
}

const styles = StyleSheet.create({ header: { paddingHorizontal: gutter } });
