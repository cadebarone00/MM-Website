import { StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { STANDARD_STABLEFORD } from "@/lib/platform/roundSetupForm";
import { PillToggle } from "~/components/PillToggle.tsx";
import { colors, fonts, radius } from "~/lib/theme.ts";

const ROWS = ["Eagle Or Better", "Birdie", "Par", "Bogey", "Double Or Worse"];

/**
 * Stableford → Bet → Change Points (owner 2026-12-01): off = standard points; on = a row per score with its points,
 * starting from the standard ones.
 */
export function StablefordPoints({ on, onToggle, values, onValues }: { on: boolean; onToggle: (on: boolean) => void; values: string[] | undefined; onValues: (values: string[]) => void }) {
  const shown = values?.length === 5 ? values : STANDARD_STABLEFORD;
  return (
    <>
      <PillToggle tone="dark" label="Change Points" value={on} onChange={(next) => { onToggle(next); if (next && values?.length !== 5) onValues([...STANDARD_STABLEFORD]); }} />
      {on && (
        <View style={styles.box}>
          {ROWS.map((label, i) => (
            <View key={label} style={[styles.row, i === ROWS.length - 1 && styles.last]}>
              <Text style={styles.label}>{label}</Text>
              <TextInput value={shown[i]} keyboardType="numbers-and-punctuation" maxLength={3} selectTextOnFocus accessibilityLabel={`${label} points`}
                onChangeText={(text) => onValues(shown.map((v, j) => (j === i ? text.replace(/[^0-9-]/g, "") : v)))} style={styles.input} />
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.control, backgroundColor: colors.wizardFill, paddingHorizontal: 14 },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  last: { borderBottomWidth: 0 },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  input: { width: 56, height: 36, textAlign: "center", fontFamily: fonts.bold, fontSize: 17, color: colors.cream, borderWidth: 1, borderColor: colors.wizardLine, borderRadius: radius.chip },
});
