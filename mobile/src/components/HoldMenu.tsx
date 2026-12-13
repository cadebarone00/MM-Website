import { requireOptionalNativeModule } from "expo";
import type { SFSymbol } from "expo-symbols";
import { Platform } from "react-native";

/**
 * Press-and-hold menus (spec "Golf Trip Home, Apple look", Phase 3): Apple's own context menu (the page blurs, the row lifts,
 * the menu pops up), drawn by SwiftUI through Expo UI. Builds made before @expo/ui was added don't have it, so then (and on
 * Android) the row is shown as-is with no menu, never a crash.
 */
const ui = Platform.OS === "ios" && requireOptionalNativeModule("ExpoUI") !== null
  ? require("@expo/ui/swift-ui") as typeof import("@expo/ui/swift-ui")
  : null;

/** True when this build can show Apple's press-and-hold menus. */
export const holdMenusBuilt = ui !== null;

export type HoldAction = { label: string; icon: SFSymbol; onPress: () => void; destructive?: boolean };

export function HoldMenu({ actions, children }: { actions: HoldAction[]; children: React.ReactElement }) {
  if (!ui || !actions.length) return children;
  const { Host, ContextMenu, Button, RNHostView } = ui;
  return (
    <Host matchContents={{ vertical: true }}>
      <ContextMenu>
        <ContextMenu.Items>
          {actions.map((action) => <Button key={action.label} label={action.label} systemImage={action.icon} role={action.destructive ? "destructive" : undefined} onPress={action.onPress} />)}
        </ContextMenu.Items>
        <ContextMenu.Trigger>
          <RNHostView matchContents={{ vertical: true }}>{children}</RNHostView>
        </ContextMenu.Trigger>
      </ContextMenu>
    </Host>
  );
}
