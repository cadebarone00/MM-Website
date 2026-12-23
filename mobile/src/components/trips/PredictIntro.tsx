import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import * as Haptics from "expo-haptics";
import { ROUND_BONUS, STARTING_COINS } from "@/lib/platform/predictBook";
import { colors, fonts, withAlpha, radius } from "~/lib/theme.ts";
import { BallMarker } from "~/components/BallMarker.tsx";
import { useAuth } from "~/lib/auth.tsx";

/**
 * Predict's first-time pop-up (owner 2026-12-17): what the coins are and how it works. Shown once per player per trip
 * (3 trips with Predict = 3 times ever), remembered on the phone. It replaces the "Play only Balata Coins, no cash
 * value" line that sat under the wallet.
 */
const seenKey = (userId: string, tripId: string) => `predict-intro-seen:${userId}:${tripId}`;
/** The wallet's coin colour (TripPredict TAN). */
const COIN = "#c9a86e"; // colors.avatarGold (brass)
const ROWS: { icon: SymbolViewProps["name"] | "coin"; text: string }[] = [
  { icon: "coin", text: `${STARTING_COINS.toLocaleString()} Balata Coins to start` },
  { icon: "plus.circle.fill", text: `+${ROUND_BONUS} every round` },
  { icon: "dollarsign.circle", text: "Play only. Not real money" },
  { icon: "flag.fill", text: "Bet on teams, players and matches" },
  { icon: "chart.line.uptrend.xyaxis", text: "Odds move with every score and bet" },
  { icon: "arrow.left.arrow.right.circle", text: "Sell a bet after 10 minutes" },
  { icon: "trophy.fill", text: "Most profit tops the leaderboard" },
];

export function PredictIntro({ tripId, enabled }: { tripId: string; enabled: boolean }) {
  const userId = useAuth().session?.user.id ?? null;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled || !userId) return;
    let alive = true;
    const key = seenKey(userId, tripId);
    AsyncStorage.getItem(key).then((seen) => {
      if (!alive || seen) return;
      // Saved as seen the moment it shows, so leaving Predict and coming back never shows it again.
      void AsyncStorage.setItem(key, "1").catch(() => {});
      setOpen(true);
    }).catch(() => {});
    return () => { alive = false; };
  }, [enabled, userId, tripId]);
  const close = () => {
    setOpen(false);
    void Haptics.selectionAsync().catch(() => {});
  };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.kicker}>BALATA</Text>
          <Text style={styles.title} accessibilityRole="header">Welcome to Predict</Text>
          <View style={styles.list}>
            {ROWS.map((row) => (
              <View key={row.text} style={styles.row}>
                {/* The wallet's Balata coin (owner 2026-12-17). */}
                {row.icon === "coin" ? <BallMarker size={20} color={COIN} /> : <SymbolView name={row.icon} size={20} tintColor={colors.goldBright} />}
                <Text style={styles.text}>{row.text}</Text>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
            <Text style={styles.buttonText}>Let's Go</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: withAlpha(colors.black, 0.6), alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 380, backgroundColor: colors.page, borderRadius: radius.predict, borderWidth: 1, borderColor: "rgba(212,175,55,0.45)", padding: 22, gap: 14 },
  kicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2, color: colors.goldBright, textAlign: "center" },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.cream, textAlign: "center" },
  list: { gap: 12, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  button: { marginTop: 6, backgroundColor: colors.goldBright, borderRadius: radius.pill, paddingVertical: 14, alignItems: "center" },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.page },
});
