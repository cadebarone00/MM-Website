import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { useState } from "react";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { courseShortName } from "@/lib/platform/courseShortName";

/** Keep the full name when it fits; use the shared short-name rules in tighter spaces. */
export function FitSelectionCourse({ name: fullName, style }: { name: string; style: StyleProp<TextStyle> }) {
  const name = courseDisplayName(fullName);
  const [tooLong, setTooLong] = useState(false);
  return <View style={styles.wrap}>
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} accessibilityLabel={name}>{tooLong ? courseShortName(name) || name : name}</Text>
    <Text style={[style, styles.measure]} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onTextLayout={(event) => setTooLong(event.nativeEvent.lines.length > 1)}>{name}</Text>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { width: "100%" },
  measure: { position: "absolute", left: 0, right: 0, opacity: 0 },
});
