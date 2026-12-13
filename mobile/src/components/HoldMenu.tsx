import { requireOptionalNativeModule } from "expo";
import type { SFSymbol } from "expo-symbols";
import { cloneElement, useRef, useState, type ComponentRef } from "react";
import { Platform, View } from "react-native";
import { PretendHoldMenu, usePretendApple } from "~/components/PretendApple.tsx";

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
  const pretend = usePretendApple();
  if (!ui && pretend && actions.length) return <PretendHold actions={actions}>{children}</PretendHold>;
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

/** Trip simulator only ("Pretend Apple pieces"): a drawn copy of the menu on builds without the real one. */
function PretendHold({ actions, children }: { actions: HoldAction[]; children: React.ReactElement }) {
  const box = useRef<ComponentRef<typeof View>>(null);
  const [frame, setFrame] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const open = () => box.current?.measureInWindow((x, y, width, height) => setFrame({ x, y, width, height }));
  return (
    <View ref={box} collapsable={false}>
      {cloneElement(children as React.ReactElement<{ onLongPress?: () => void; delayLongPress?: number }>, { onLongPress: open, delayLongPress: 350 })}
      {frame && <PretendHoldMenu frame={frame} actions={actions} preview={children} onClose={() => setFrame(null)} />}
    </View>
  );
}
