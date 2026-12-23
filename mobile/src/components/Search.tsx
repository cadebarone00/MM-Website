import { BackButton } from "~/components/BackButton.tsx";
import { useState, type ReactNode } from "react";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { Avatar } from "./Avatar.tsx";
import { GlassBacking, glassGoldTint, useGlass } from "~/components/Glass.tsx";
import { colors, fonts, minTap, radius } from "~/lib/theme.ts";

/**
 * The standard search look (website rule 2026-11-22: every search looks like Friends search). Solid maroon page, a bar
 * with Back · search box · Cancel, then plain 64px rows. Use SearchBar + SearchRow + SearchNote / SearchProblem.
 */
export function SearchBar({ value, onChange, onBack, onCancel, placeholder = "Search", autoFocus = false, maxLength = 60 }: {
  value: string; onChange: (text: string) => void; onBack?: () => void; onCancel?: () => void; placeholder?: string; autoFocus?: boolean; maxLength?: number;
}) {
  const glass = useGlass();
  return (
    <View style={styles.bar}>
      {onBack && (
        <BackButton onPress={onBack} titleGap={0} />
      )}
      <View style={[styles.field, glass && styles.glassField]}>
        {glass && <GlassBacking radius={radius.control} />}
        <SymbolView name="magnifyingglass" size={16} tintColor={colors.searchMuted} />
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.searchFaint}
          autoFocus={autoFocus}
          maxLength={maxLength}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.input}
          accessibilityLabel={placeholder}
        />
      </View>
      {onCancel && (
        <Pressable accessibilityRole="button" onPress={onCancel} style={[styles.cancel, glass && styles.glassCancel]}>
          {glass && <GlassBacking radius={22} tint={glassGoldTint} />}
          <Text style={[styles.cancelText, glass && styles.goldCancelText]}>Cancel</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * Add Guest (owner 2026-12-17): a glass bar like the search bar, beside "Search friends" when adding players to a round.
 * Type the guest's name and tap Add on the keyboard: they join the round and you keep their score.
 */
export function GuestBar({ onAdd }: { onAdd: (name: string) => void }) {
  const glass = useGlass();
  const [name, setName] = useState("");
  const add = () => { const n = name.trim().replace(/\s+/g, " "); if (n) { onAdd(n); setName(""); } };
  return (
    <View style={styles.bar}>
      <View style={[styles.field, glass && styles.glassField]}>
        {glass && <GlassBacking radius={radius.control} />}
        <SymbolView name="person.badge.plus" size={16} tintColor={colors.searchMuted} />
        <TextInput value={name} onChangeText={setName} placeholder="Add Guest" placeholderTextColor={colors.searchFaint} maxLength={40}
          autoCorrect={false} autoCapitalize="words" returnKeyType="done" enterKeyHint="done" onSubmitEditing={add} style={styles.input}
          accessibilityLabel="Add a guest. Type their name, then tap done" />
      </View>
    </View>
  );
}

/** One result row: avatar (a person) or a round icon (a course, a place), two lines, and a chevron or a custom end. */
export function SearchRow({ title, subtitle, goldSubtitle = false, person, icon, onPress, end, compact = false }: {
  title: string; subtitle?: string; /** People rows: the @username under the name in gold (owner 2026-12-01). */ goldSubtitle?: boolean; person?: { name: string; photoUrl?: string | null }; icon?: SymbolViewProps["name"]; onPress?: () => void; end?: ReactNode; compact?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, pressed && styles.pressed]}>
      {person ? <Avatar name={person.name} photoUrl={person.photoUrl} size={compact ? 36 : 48} />
        : <View style={styles.icon}><SymbolView name={icon ?? "flag"} size={20} tintColor={colors.avatarGold} /></View>}
      <View style={[styles.names, compact && styles.compactNames]}>
        <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, goldSubtitle && styles.subtitleGold, compact && styles.compactSubtitle]} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {end ?? (onPress ? <SymbolView name="chevron.right" size={14} tintColor={colors.searchFaint} /> : null)}
    </Pressable>
  );
}

/** A quiet line under the results ("No golfers match", "Type at least 2 letters"). */
export function SearchNote({ children }: { children: string }) {
  return <Text style={styles.note}>{children}</Text>;
}

/** A red box when the search itself failed. */
export function SearchProblem({ children }: { children: string }) {
  return <Text style={styles.problem} accessibilityRole="alert">{children}</Text>;
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 10 },
  back: { width: 40, height: minTap, marginLeft: -8, alignItems: "center", justifyContent: "center" },
  field: { flex: 1, minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderRadius: radius.control, overflow: "hidden", backgroundColor: colors.searchField },
  glassField: { backgroundColor: "transparent" },
  input: { flex: 1, minHeight: 40, fontFamily: fonts.regular, fontSize: 16, color: colors.searchInk },
  cancel: { minHeight: minTap, justifyContent: "center", paddingHorizontal: 2 },
  glassCancel: { paddingHorizontal: 14, borderRadius: 22, overflow: "hidden" },
  cancelText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.searchInk },
  goldCancelText: { color: colors.goldBright },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12 },
  rowCompact: { minHeight: 56, gap: 10 },
  compactNames: { minHeight: 36, justifyContent: "center", transform: [{ translateY: 3 }] },
  compactTitle: { fontSize: 13, lineHeight: 15, includeFontPadding: false },
  compactSubtitle: { fontSize: 12, lineHeight: 13, includeFontPadding: false },
  pressed: { opacity: 0.7 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.searchField, alignItems: "center", justifyContent: "center" },
  names: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.searchInk },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted },
  subtitleGold: { fontFamily: fonts.semibold, color: colors.avatarGold },
  note: { marginTop: 18, textAlign: "center", fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.searchMuted },
  problem: { marginVertical: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, overflow: "hidden", backgroundColor: colors.problem, color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
});
