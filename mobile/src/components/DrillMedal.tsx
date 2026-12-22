import { Image, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { colors } from "~/lib/theme.ts";

export function Medal({ medal, width }: { medal: string; width: number }) {
  const index = ["Bronze", "Silver", "Gold", "Balata 100"].indexOf(medal);
  if (index < 0) return <View accessibilityRole="image" accessibilityLabel="No medal earned" style={{ width, height: width * 4 / 3, alignItems: "center", justifyContent: "center" }}><SymbolView name="medal" size={width * 0.65} tintColor={colors.searchMuted} /></View>;
  return <View accessibilityRole="image" accessibilityLabel={medal + " medal"} style={{ width, height: width * 4 / 3, overflow: "hidden" }}><Image source={require("../../assets/drills/medals.png")} resizeMode="stretch" style={{ position: "absolute", width: width * 4, height: width * 4 / 3, left: -index * width }} /></View>;
}

