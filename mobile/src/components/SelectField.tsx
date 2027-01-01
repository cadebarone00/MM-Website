import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useState } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";

import { useTripColors } from "~/lib/tripModContext.ts";

export type SelectOption<T extends string> = { value: T; label: string; detail?: string };

/**
 * A pick-one field: shows the chosen option, tapping opens the native iOS page sheet with the list (check on the pick).
 * tone="dark" = the setup pages' boxed field on maroon.
 * tripField (owner 2026-12-31) = the look of Trip Settings' Name / Edition / Location rows: a gold label, the value in
 * big cream letters on a thin line, and the gold pencil at the right. Tapping anywhere on the row opens the list.
 */
export function SelectField<T extends string>({ label, value, options, onChange, placeholder = "Choose", tone = "light", row = false, tripField = false }: {
  label: string; value: T | null; options: SelectOption<T>[]; onChange: (value: T) => void; placeholder?: string; tone?: "light" | "dark"; row?: boolean; tripField?: boolean;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const dark = tone === "dark";
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);
  return (
    <>
      {tripField ? <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}. Edit`} onPress={() => setOpen(true)}>
        <Text style={styles.tripFieldLabel}>{label}</Text>
        <View style={styles.tripFieldRow}>
          <View style={styles.tripFieldValueBox}><Text style={[styles.tripFieldValue, !chosen && styles.tripFieldEmpty]} numberOfLines={1}>{chosen?.label ?? placeholder}</Text></View>
          <View style={styles.tripFieldButton}><SymbolView name="square.and.pencil" size={19} weight="medium" tintColor={colors.goldBright} /></View>
        </View>
      </Pressable> : <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}`} onPress={() => setOpen(true)} style={[styles.field, dark && styles.darkField, row && styles.plainRow]}>
        <Text style={[styles.label, dark && styles.darkLabel, row && styles.rowLabel]}>{label}</Text>
        <View style={[styles.valueRow, row && styles.rowValue]}>
          <Text style={[styles.value, dark && styles.darkValue, row && styles.plainValue, !chosen && styles.placeholder]} numberOfLines={1}>{chosen?.label ?? placeholder}</Text>
          <SymbolView name="chevron.up.chevron.down" size={13} tintColor={dark ? colors.wizardMuted : colors.inkMuted} />
        </View>
      </Pressable>}
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.sheet} edges={["bottom"]}>
          <View style={styles.sheetTop}>
            <Text style={styles.sheetTitle}>{label}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {options.map((option) => (
              <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: option.value === value }}
                onPress={() => { onChange(option.value); setOpen(false); }} style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                <View style={styles.optionText}>
                  <Text style={styles.optionLabel}>{option.label}</Text>
                  {option.detail ? <Text style={styles.optionDetail}>{option.detail}</Text> : null}
                </View>
                {option.value === value && <SymbolView name="checkmark" size={16} tintColor={colors.goldBright} weight="semibold" />}
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  // The same numbers as Trip Settings' Name / Edition / Location rows (TripSetupEditors.tsx tripField…).
  tripFieldLabel: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: colors.goldBright },
  // 2 = the section's 6pt gap under the label, less the rows' 4pt tuck: the same distance Name and Location have.
  tripFieldRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 },
  tripFieldValueBox: { flex: 1, minWidth: 0, minHeight: 34, justifyContent: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  tripFieldValue: { fontFamily: fonts.semibold, fontSize: 19, color: colors.cream },
  tripFieldEmpty: { color: colors.wizardMuted },
  tripFieldButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  field: { minHeight: 56, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: 14, paddingVertical: 8, justifyContent: "center" },
  plainRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderRadius: 0, backgroundColor: "transparent", paddingHorizontal: 0 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  rowValue: { flex: 1, justifyContent: "flex-end", marginLeft: 12 },
  darkField: { borderColor: colors.wizardLine, backgroundColor: colors.wizardFill },
  label: { fontFamily: fonts.regular, fontSize: 13, color: colors.inkMuted },
  darkLabel: { fontSize: 12, color: colors.wizardMuted },
  darkValue: { color: colors.cream },
  valueRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  plainValue: { flex: 0, fontFamily: fonts.regular, fontSize: 16, color: colors.wizardMuted },
  value: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  placeholder: { color: colors.tabInactive, fontFamily: fonts.regular },
  sheet: { flex: 1, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: gutter, paddingBottom: 8 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.onMaroon },
  list: { paddingHorizontal: gutter, paddingBottom: gutter },
  option: { minHeight: minTap + 8, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.searchLine },
  pressed: { opacity: 0.7 },
  optionText: { flex: 1 },
  optionLabel: { fontFamily: fonts.semibold, fontSize: 17, color: colors.onMaroon },
  optionDetail: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
