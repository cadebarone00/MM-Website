import { ActionSheetIOS, Alert, Platform } from "react-native";
import { colors } from "./theme.ts";

export type SheetChoice = { label: string; onPress: () => void; destructive?: boolean };

/**
 * Apple's action sheet (native iOS step 2, owner 2026-12-16): the menu that slides up from the bottom with Cancel,
 * destructive choices in red. Android shows its own system pop-up with the same choices.
 */
export function showActionSheet({ title, message, choices, onCancel }: { title?: string; message?: string; choices: SheetChoice[]; onCancel?: () => void }): void {
  if (!choices.length) return;
  if (Platform.OS === "ios") {
    const destructive = choices.map((c, i) => (c.destructive ? i : -1)).filter((i) => i >= 0);
    ActionSheetIOS.showActionSheetWithOptions({
      title, message, options: [...choices.map((c) => c.label), "Cancel"], cancelButtonIndex: choices.length,
      destructiveButtonIndex: destructive.length ? destructive : undefined, userInterfaceStyle: "dark", tintColor: colors.goldBright,
    }, (index) => { if (index === choices.length) onCancel?.(); else choices[index]?.onPress(); });
    return;
  }
  Alert.alert(title ?? "", message, [...choices.map((c) => ({ text: c.label, style: c.destructive ? "destructive" as const : "default" as const, onPress: c.onPress })),
    { text: "Cancel", style: "cancel" as const, onPress: onCancel }], { cancelable: true, onDismiss: onCancel });
}
