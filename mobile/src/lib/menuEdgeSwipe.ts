import { useRef } from "react";
import { PanResponder } from "react-native";

/** Recognize only a deliberate rightward gesture starting at the left screen edge. */
export function useMenuEdgeSwipe(onOpen: () => void, enabled = true) {
  const openRef = useRef(onOpen);
  const enabledRef = useRef(enabled);
  openRef.current = onOpen;
  enabledRef.current = enabled;
  return useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => enabledRef.current && g.x0 <= 24 && g.dx > 18 && g.dx > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => { if (enabledRef.current && (g.dx > 60 || (g.dx > 30 && g.vx > 0.5))) openRef.current(); },
    onPanResponderTerminationRequest: () => true,
  })).current.panHandlers;
}
