import { useState } from "react";
import { router } from "expo-router";
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { tripJoinValueFromText } from "@/lib/platform/golfTripJoinLinks";
import { JOIN_CODE_HINT, shownJoinCode, typedJoinCode } from "~/lib/play.ts";
import { colors, fonts, minTap, radius } from "~/lib/theme.ts";
import { GoldBox } from "~/components/trips/GoldBox.tsx";

const TITLE = { round: "Join A Round", trip: "Join A Trip", league: "Join A League" } as const;
const SCREEN = { round: "/rounds/join", trip: "/trips/join", league: "/leagues/join" } as const;

/**
 * The "Join a Round" / "Join a League" card (website JoinCodeCard): a 6-character code, any case, dash optional → that
 * kind's Join screen. "Join a Trip" takes the pasted Trip link instead (trips have no code; spec "Invites cleanup" 2026-12-06).
 */
export function JoinCodeCard({ kind = "round", onJoin, style, compact = false, flat = false }: { kind?: "round" | "trip" | "league"; onJoin?: () => void; style?: StyleProp<ViewStyle>; compact?: boolean;
  /** Already inside a lifted box (Play's Invites section): no box of its own. */
  flat?: boolean }) {
  const Box = flat ? View : GoldBox;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const trip = kind === "trip";

  function join() {
    if (trip) {
      // A past trip's 6-character claim code (owner 2026-12-14) → Claim Trip; anything else is the Trip link.
      const claim = code.trim().replace(/-/g, "").toUpperCase();
      if (/^[A-Z2-9]{6}$/.test(claim)) { onJoin?.(); router.push({ pathname: "/trips/claim", params: { code: claim } }); setCode(""); return; }
      const link = tripJoinValueFromText(code);
      if (!link) { setError("Paste the whole trip link, or the 6-character trip code."); return; }
      onJoin?.();
      router.push({ pathname: SCREEN.trip, params: { code: link } });
      setCode("");
      return;
    }
    if (code.length !== 6) { setError(JOIN_CODE_HINT); return; }
    onJoin?.();
    router.push({ pathname: SCREEN[kind], params: { code } });
    setCode("");
  }

  return (
    <Box style={[styles.card, style]}>
      <Text style={styles.title}>{TITLE[kind]}</Text>
      {!compact && <Text style={styles.hint}>{trip ? "Paste the trip link or enter the trip code you were sent." : "Enter the code you were sent."}</Text>}
      <View style={styles.row}>
        <TextInput
          value={trip ? code : shownJoinCode(code)}
          onChangeText={(text) => { setCode(trip ? text : typedJoinCode(text)); setError(null); }}
          placeholder={trip ? "Trip link or code" : "Join Code"}
          placeholderTextColor={colors.searchFaint}
          autoCapitalize={trip ? "none" : "characters"}
          autoCorrect={false}
          autoComplete="off"
          maxLength={trip ? 300 : 7}
          returnKeyType="go"
          onSubmitEditing={join}
          accessibilityLabel={trip ? "Trip link" : "Join code"}
          style={[styles.input, trip && styles.linkInput]}
        />
        <Pressable accessibilityRole="button" disabled={!code} onPress={join} style={[styles.button, !code && styles.disabled]}>
          <Text style={styles.buttonText}>Join</Text>
        </Pressable>
      </View>
      {/* Fixed-height line for the error so the card doesn't grow. */}
      {(!compact || error) && <Text style={styles.error} accessibilityLiveRegion="polite">{error ?? " "}</Text>}
    </Box>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  row: { flexDirection: "row", gap: 8, marginTop: 6 },
  input: { flex: 1, minHeight: minTap + 4, paddingHorizontal: 14, borderRadius: radius.control, backgroundColor: colors.searchField, color: colors.cream, fontFamily: fonts.semibold, fontSize: 18, letterSpacing: 2 },
  linkInput: { fontSize: 15, letterSpacing: 0 },
  button: { minHeight: minTap + 4, paddingHorizontal: 22, borderRadius: radius.control, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.page },
  error: { height: 20, fontFamily: fonts.regular, fontSize: 13, color: colors.errorOnMaroon },
});
