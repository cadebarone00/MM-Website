import type { ReactNode } from "react";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { colors, fonts, minTap } from "~/lib/theme.ts";

/** Settings building blocks (maroon page): a titled group, a tappable row, a password box and small notes. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title.toUpperCase()}</Text>
      <View>{children}</View>
    </View>
  );
}

export function SettingsRow({ label, detail, onPress, danger }: { label: string; detail?: string; onPress?: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable accessibilityRole={onPress ? "button" : "text"} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [styles.row, styles.rowLine, pressed && styles.pressed]}>
      <Text style={[styles.rowLabel, danger && styles.danger, !onPress && styles.off]}>{label}</Text>
      <View style={styles.rowEnd}>
        {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
        {onPress && <SymbolView name="chevron.right" size={13} tintColor={colors.wizardMuted} />}
      </View>
    </Pressable>
  );
}

export function PasswordBox({ label, value, onChange, disabled, newPassword, caps }: {
  label: string; value: string; onChange: (v: string) => void; disabled?: boolean; newPassword?: boolean; caps?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} editable={!disabled} secureTextEntry={!caps} autoCapitalize={caps ? "characters" : "none"} autoCorrect={false}
        textContentType={caps ? "none" : newPassword ? "newPassword" : "password"} style={styles.input} placeholderTextColor={colors.wizardMuted} />
    </View>
  );
}

/** An on/off row in the Trip Settings look (owner 2026-12-10): label, small grey note under it, the iPhone switch in gold. */
export function SettingsToggle({ label, note, value, onChange, disabled = false }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={[styles.toggle, disabled && styles.dim]}>
      <View style={styles.toggleText}><Text style={styles.toggleLabel}>{label}</Text>{note ? <Text style={styles.toggleNote}>{note}</Text> : null}</View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: colors.goldBright }} accessibilityLabel={label} />
    </View>
  );
}

export const SettingsNote = ({ children }: { children: ReactNode }) => <Text style={styles.note}>{children}</Text>;
export const SettingsError = ({ children }: { children: ReactNode }) => <Text accessibilityRole="alert" style={styles.error}>{children}</Text>;
export const SettingsText = ({ children }: { children: ReactNode }) => <Text style={styles.text}>{children}</Text>;

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.4, color: colors.gold },
  row: { minHeight: minTap, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  pressed: { opacity: 0.7 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowEnd: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  detail: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.wizardMuted },
  danger: { color: colors.errorOnMaroon },
  off: { color: colors.cream },
  field: { gap: 4, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.wizardLine },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.wizardMuted },
  input: { minHeight: 36, paddingHorizontal: 0, fontFamily: fonts.regular, fontSize: 16, color: colors.cream },
  toggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: minTap, paddingVertical: 4 },
  toggleText: { flex: 1 },
  toggleLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  toggleNote: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.boardInk },
  dim: { opacity: 0.45 },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.wizardMuted },
  error: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.errorOnMaroon },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.cream },
});
